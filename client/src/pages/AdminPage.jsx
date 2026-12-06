import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  Play,
  Pause,
  Square,
  Shuffle,
  Sliders,
  Film,
  Users,
  Trophy,
  Download,
  RotateCcw,
  Plus,
  Trash2,
  Edit3,
  Eye,
  LogOut,
  MonitorPlay,
  Sparkles,
  Check,
  X
} from 'lucide-react';
import { apiRequest, formatDuration, formatModeLabel, getApiUrl, STORAGE_KEYS } from '../lib/api.js';

function toLocalDatetimeInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminPage({ onConfigChanged }) {
  const navigate = useNavigate();
  const [adminToken, setAdminToken] = useState(() => localStorage.getItem(STORAGE_KEYS.ADMIN_TOKEN) || '');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [tab, setTab] = useState('game');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');

  const [overview, setOverview] = useState(null);
  const [configDraft, setConfigDraft] = useState(null);

  // Content management state
  const [searchQuery, setSearchQuery] = useState('');
  const [sagaFilter, setSagaFilter] = useState('all');
  const [editingTitle, setEditingTitle] = useState(null);
  const [newTitle, setNewTitle] = useState({
    title: '',
    category: 'Movie',
    saga: 'Infinity Saga',
    phase: 'Phase 1',
    release_date: '2025-07-25',
    poster_url: '',
    accent_color: '#a855f7',
    code_tag: 'MCU',
    difficulty_tier: 'medium',
    is_tiebreaker: false,
    is_active: true
  });

  // Participant timeline inspection modal
  const [inspectedTimeline, setInspectedTimeline] = useState(null);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  }

  async function loadOverview(tokenOverride) {
    const tk = tokenOverride || adminToken;
    if (!tk) return;
    setLoading(true);
    try {
      const data = await apiRequest('/api/admin/overview', { adminToken: tk });
      setOverview(data);
      setConfigDraft(data.config);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        localStorage.removeItem(STORAGE_KEYS.ADMIN_TOKEN);
        setAdminToken('');
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (adminToken) loadOverview(adminToken);
  }, [adminToken]);

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await apiRequest('/api/admin/login', {
        method: 'POST',
        body: { password }
      });
      localStorage.setItem(STORAGE_KEYS.ADMIN_TOKEN, res.token);
      setAdminToken(res.token);
      setPassword('');
    } catch (err) {
      setAuthError(err.message || 'Invalid admin password');
    }
  }

  function handleLogout() {
    localStorage.removeItem(STORAGE_KEYS.ADMIN_TOKEN);
    setAdminToken('');
    setOverview(null);
  }

  async function saveConfig(patch) {
    try {
      const res = await apiRequest('/api/admin/config', {
        method: 'PATCH',
        adminToken,
        body: patch
      });
      setConfigDraft(res.config);
      setOverview((prev) => (prev ? { ...prev, config: res.config } : prev));
      onConfigChanged?.(res.config);
      showToast('Multiverse settings updated');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleShuffleRound() {
    try {
      const res = await apiRequest('/api/admin/shuffle-round', {
        method: 'POST',
        adminToken
      });
      setConfigDraft(res.config);
      showToast('Shuffled card collection for waiting agents');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleCreateTitle(e) {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/titles', {
        method: 'POST',
        adminToken,
        body: newTitle
      });
      setNewTitle({
        title: '',
        category: 'Movie',
        saga: 'Infinity Saga',
        phase: 'Phase 4',
        release_date: '2025-07-25',
        poster_url: '',
        accent_color: '#a855f7',
        code_tag: 'MCU',
        difficulty_tier: 'medium',
        is_tiebreaker: false,
        is_active: true
      });
      await loadOverview();
      showToast('Added new Marvel title to database');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleUpdateTitle(e) {
    e.preventDefault();
    if (!editingTitle) return;
    try {
      await apiRequest(`/api/admin/titles/${editingTitle.id}`, {
        method: 'PATCH',
        adminToken,
        body: editingTitle
      });
      setEditingTitle(null);
      await loadOverview();
      showToast('Updated Marvel title');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleToggleTitleField(titleObj, field) {
    try {
      await apiRequest(`/api/admin/titles/${titleObj.id}`, {
        method: 'PATCH',
        adminToken,
        body: { [field]: !titleObj[field] }
      });
      await loadOverview();
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleDeleteTitle(id) {
    if (!window.confirm('Delete this Marvel title permanently?')) return;
    try {
      await apiRequest(`/api/admin/titles/${id}`, {
        method: 'DELETE',
        adminToken
      });
      await loadOverview();
      showToast('Title deleted');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleInspectTimeline(participantId) {
    try {
      const res = await apiRequest(`/api/admin/participants/${participantId}/timeline`, {
        adminToken
      });
      setInspectedTimeline(res.details);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleResetParticipant(participantId, name) {
    if (!window.confirm(`Reset attempt for ${name}? Their current score will be cleared.`)) return;
    try {
      await apiRequest(`/api/admin/participants/${participantId}/reset`, {
        method: 'POST',
        adminToken
      });
      await loadOverview();
      showToast(`Reset attempt for ${name}`);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleResetLeaderboard() {
    if (!window.confirm('Reset ALL leaderboard attempts and scores for a new event?')) return;
    try {
      await apiRequest('/api/admin/leaderboard/reset', {
        method: 'POST',
        adminToken
      });
      await loadOverview();
      showToast('Leaderboard cleared for new event');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleExportCsv() {
    try {
      const res = await fetch(getApiUrl('/api/admin/export-csv'), {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'marvel-timeline-scramble-results.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Exported CSV results');
    } catch (err) {
      showToast(err.message);
    }
  }

  const filteredTitles = useMemo(() => {
    const list = overview?.titles || [];
    return list.filter((t) => {
      const matchesSaga = sagaFilter === 'all' || t.saga === sagaFilter;
      const matchesQuery =
        !searchQuery ||
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.release_date.includes(searchQuery);
      return matchesSaga && matchesQuery;
    });
  }, [overview?.titles, sagaFilter, searchQuery]);

  if (!adminToken) {
    return (
      <div className="relative z-10 mx-auto max-w-md px-4 py-20">
        <div className="glass-panel rounded-3xl p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-400/40 bg-red-500/15">
            <ShieldAlert className="h-7 w-7 text-red-400" />
          </div>
          <h1 className="font-display mt-4 text-center text-2xl font-extrabold text-white">
            TVA ADMIN CLEARANCE
          </h1>
          <p className="mt-1 text-center text-xs text-slate-400">
            Protected control room for hackathon organizers only.
          </p>

          {authError && (
            <div className="mt-4 rounded-xl border border-red-500/50 bg-red-500/15 p-3 text-xs text-red-200">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter Admin Password"
              className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-purple-400"
            />
            <button
              type="submit"
              className="font-display w-full rounded-xl bg-gradient-to-r from-red-600 via-purple-600 to-indigo-600 py-3 text-xs font-extrabold tracking-widest text-white uppercase shadow-[0_0_24px_rgba(239,68,68,0.35)]"
            >
              UNLOCK TVA DASHBOARD
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 pt-6 pb-24 sm:px-6">
      {toast && (
        <div className="fixed right-5 bottom-5 z-50 rounded-xl border border-emerald-400/50 bg-[#0b1718]/95 px-4 py-3 text-xs font-semibold text-emerald-200 shadow-xl backdrop-blur-md">
          {toast}
        </div>
      )}

      {/* Admin Top Header */}
      <div className="glass-panel mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 sm:p-6">
        <div>
          <div className="font-hud text-xs font-bold tracking-[0.22em] text-red-400 uppercase">
            Time Variance Authority Control
          </div>
          <h1 className="font-display text-2xl font-black text-white sm:text-3xl">
            MULTIVERSE ADMIN DASHBOARD
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => loadOverview()}
            className="font-hud rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold tracking-wider text-slate-200 uppercase hover:text-white"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
          <button
            onClick={() => navigate('/leaderboard?projector=1')}
            className="font-hud inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3.5 py-2 text-xs font-bold tracking-wider text-sky-200 uppercase hover:bg-sky-500/25"
          >
            <MonitorPlay className="h-4 w-4" /> Projector View
          </button>
          <button
            onClick={handleLogout}
            className="font-hud inline-flex items-center gap-1.5 rounded-xl border border-red-400/40 bg-red-500/15 px-3.5 py-2 text-xs font-bold tracking-wider text-red-200 uppercase hover:bg-red-500/25"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {[
          { id: 'game', label: 'Game Management', icon: Sliders },
          { id: 'content', label: `MCU Catalog (${overview?.titles?.length || 0})`, icon: Film },
          { id: 'participants', label: `Participants (${overview?.participants?.length || 0})`, icon: Users },
          { id: 'results', label: 'Results & Export', icon: Trophy }
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`font-hud inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold tracking-wider uppercase transition ${
                active
                  ? 'border-purple-400/60 bg-purple-600/30 text-white shadow-[0_0_20px_rgba(168,85,247,0.3)]'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: GAME MANAGEMENT */}
      {tab === 'game' && configDraft && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="glass-panel space-y-6 rounded-3xl p-6 lg:col-span-2">
            <div>
              <h2 className="font-display text-lg font-extrabold text-white">EVENT STATE &amp; COUNTDOWN</h2>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {[
                  { val: 'lobby', label: 'Lobby (Pre-Start)', icon: Pause, cls: 'border-amber-400/50 bg-amber-500/20 text-amber-200' },
                  { val: 'active', label: 'Start / Active', icon: Play, cls: 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200' },
                  { val: 'paused', label: 'Pause Event', icon: Pause, cls: 'border-orange-400/50 bg-orange-500/20 text-orange-200' },
                  { val: 'ended', label: 'End Event', icon: Square, cls: 'border-red-400/50 bg-red-500/20 text-red-200' }
                ].map((btn) => {
                  const Icon = btn.icon;
                  const selected = configDraft.event_status === btn.val;
                  return (
                    <button
                      key={btn.val}
                      onClick={() => saveConfig({ event_status: btn.val })}
                      className={`font-hud inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold uppercase transition ${
                        selected ? `${btn.cls} ring-2 ring-white/40` : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {btn.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="font-hud mb-1 block text-xs font-bold text-slate-300 uppercase">
                  Game Mode
                </label>
                <select
                  value={configDraft.game_mode}
                  onChange={(e) => setConfigDraft({ ...configDraft, game_mode: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-purple-400"
                >
                  <option value="infinity_saga">Mode 1 — Infinity Saga</option>
                  <option value="multiverse_saga">Mode 2 — Multiverse Saga</option>
                  <option value="complete_mcu">Mode 3 — Complete MCU Timeline</option>
                  <option value="mystery_challenge">Mode 4 — Mystery Challenge</option>
                  <option value="custom">Custom Selected Titles</option>
                </select>
              </div>

              <div>
                <label className="font-hud mb-1 block text-xs font-bold text-slate-300 uppercase">
                  Difficulty Level
                </label>
                <select
                  value={configDraft.difficulty}
                  onChange={(e) => setConfigDraft({ ...configDraft, difficulty: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-purple-400"
                >
                  <option value="easy">Easy (Iconic &amp; Spaced Releases)</option>
                  <option value="medium">Medium (Balanced Saga Mix)</option>
                  <option value="hard">Hard (Same-Year Traps &amp; Series)</option>
                </select>
              </div>

              <div>
                <label className="font-hud mb-1 block text-xs font-bold text-slate-300 uppercase">
                  Number of Cards ({configDraft.card_count})
                </label>
                <input
                  type="range"
                  min={4}
                  max={24}
                  value={configDraft.card_count}
                  onChange={(e) => setConfigDraft({ ...configDraft, card_count: Number(e.target.value) })}
                  className="w-full accent-purple-500"
                />
              </div>

              <div>
                <label className="font-hud mb-1 block text-xs font-bold text-slate-300 uppercase">
                  Timer Duration (Seconds — {Math.round(configDraft.timer_seconds / 60)} min)
                </label>
                <input
                  type="number"
                  min={60}
                  max={3600}
                  step={30}
                  value={configDraft.timer_seconds}
                  onChange={(e) => setConfigDraft({ ...configDraft, timer_seconds: Number(e.target.value) })}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label className="font-hud mb-1 block text-xs font-bold text-slate-300 uppercase">
                  Landing Countdown Target (Optional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="datetime-local"
                    value={toLocalDatetimeInput(configDraft.countdown_target)}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        countdown_target: e.target.value ? new Date(e.target.value).toISOString() : null
                      })
                    }
                    className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setConfigDraft({ ...configDraft, countdown_target: null })}
                    className="rounded-xl border border-white/15 bg-white/5 px-3 text-xs text-slate-300 hover:text-white"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="flex flex-col justify-end gap-2">
                <label className="flex items-center gap-2.5 text-sm text-slate-200">
                  <input
                    type="checkbox"
                    checked={Boolean(configDraft.speed_bonus_enabled)}
                    onChange={(e) => setConfigDraft({ ...configDraft, speed_bonus_enabled: e.target.checked })}
                    className="h-4 w-4 accent-amber-400"
                  />
                  Enable Speed Bonus (+15 pts under 3 min)
                </label>
                <label className="flex items-center gap-2.5 text-sm text-slate-200">
                  <input
                    type="checkbox"
                    checked={Boolean(configDraft.require_access_code)}
                    onChange={(e) => setConfigDraft({ ...configDraft, require_access_code: e.target.checked })}
                    className="h-4 w-4 accent-purple-500"
                  />
                  Require Registration Code
                </label>
              </div>
            </div>

            {configDraft.require_access_code && (
              <div>
                <label className="font-hud mb-1 block text-xs font-bold text-amber-300 uppercase">
                  Event Access Code
                </label>
                <input
                  type="text"
                  value={configDraft.access_code || ''}
                  onChange={(e) => setConfigDraft({ ...configDraft, access_code: e.target.value })}
                  placeholder="e.g., MULTIVERSE2026"
                  className="w-full rounded-xl border border-amber-400/35 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => saveConfig(configDraft)}
                className="font-display rounded-xl bg-gradient-to-r from-purple-600 to-sky-600 px-6 py-3 text-xs font-extrabold tracking-widest text-white uppercase shadow-[0_0_24px_rgba(168,85,247,0.4)]"
              >
                Save Game Configuration
              </button>

              <button
                type="button"
                onClick={handleShuffleRound}
                className="font-display inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-5 py-3 text-xs font-bold tracking-wider text-sky-200 uppercase hover:bg-sky-500/25"
              >
                <Shuffle className="h-4 w-4" /> Shuffle Card Collection
              </button>
            </div>
          </div>

          {/* Custom Round Title Selector */}
          <div className="glass-panel flex max-h-[640px] flex-col rounded-3xl p-6">
            <h3 className="font-display text-sm font-extrabold text-white uppercase">
              Custom Round Card Picker
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Checked titles ({configDraft.selected_title_ids?.length || 0}) are used when Mode is set to{' '}
              <strong className="text-purple-300">Custom</strong> or <strong className="text-sky-300">Complete MCU</strong>.
            </p>

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setConfigDraft({ ...configDraft, selected_title_ids: [] })}
                className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 hover:text-white"
              >
                Clear Selection
              </button>
            </div>

            <div className="mt-3 flex-1 space-y-1.5 overflow-y-auto pr-1">
              {(overview?.titles || []).map((t) => {
                const selected = (configDraft.selected_title_ids || []).includes(t.id);
                return (
                  <label
                    key={t.id}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition ${
                      selected
                        ? 'border-purple-400/50 bg-purple-500/20 text-white'
                        : 'border-white/10 bg-white/[0.02] text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => {
                          const cur = configDraft.selected_title_ids || [];
                          const next = selected ? cur.filter((id) => id !== t.id) : [...cur, t.id];
                          setConfigDraft({ ...configDraft, selected_title_ids: next });
                        }}
                        className="accent-purple-500"
                      />
                      <span className="truncate font-medium">{t.title}</span>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-sky-300">{t.release_date}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CONTENT MANAGEMENT */}
      {tab === 'content' && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Add New Title Form */}
          <form onSubmit={handleCreateTitle} className="glass-panel h-fit space-y-3 rounded-3xl p-6">
            <h2 className="font-display flex items-center gap-2 text-base font-extrabold text-white">
              <Plus className="h-4 w-4 text-purple-400" /> ADD MARVEL TITLE
            </h2>

            <input
              type="text"
              required
              placeholder="Title (e.g., Fantastic Four: First Steps)"
              value={newTitle.title}
              onChange={(e) => setNewTitle({ ...newTitle, title: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={newTitle.category}
                onChange={(e) => setNewTitle({ ...newTitle, category: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
              >
                <option value="Movie">Movie</option>
                <option value="Series">Series</option>
              </select>
              <select
                value={newTitle.saga}
                onChange={(e) => setNewTitle({ ...newTitle, saga: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
              >
                <option value="Infinity Saga">Infinity Saga</option>
                <option value="Multiverse Saga">Multiverse Saga</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] text-slate-400 uppercase">Release Date</label>
                <input
                  type="date"
                  required
                  value={newTitle.release_date}
                  onChange={(e) => setNewTitle({ ...newTitle, release_date: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 uppercase">Phase</label>
                <input
                  type="text"
                  value={newTitle.phase}
                  onChange={(e) => setNewTitle({ ...newTitle, phase: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <input
              type="url"
              placeholder="Poster Image URL (optional)"
              value={newTitle.poster_url}
              onChange={(e) => setNewTitle({ ...newTitle, poster_url: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-xs text-white outline-none"
            />

            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Tag (MK-I)"
                value={newTitle.code_tag}
                onChange={(e) => setNewTitle({ ...newTitle, code_tag: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/50 px-2.5 py-2 text-xs text-white"
              />
              <select
                value={newTitle.difficulty_tier}
                onChange={(e) => setNewTitle({ ...newTitle, difficulty_tier: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/50 px-2 py-2 text-xs text-white"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
              <input
                type="color"
                value={newTitle.accent_color}
                onChange={(e) => setNewTitle({ ...newTitle, accent_color: e.target.value })}
                className="h-9 w-full cursor-pointer rounded-xl border border-white/15 bg-black/50 p-1"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-pink-200">
              <input
                type="checkbox"
                checked={newTitle.is_tiebreaker}
                onChange={(e) => setNewTitle({ ...newTitle, is_tiebreaker: e.target.checked })}
                className="accent-pink-500"
              />
              Mark as Tie-Breaker Bonus Title (+10 pts)
            </label>

            <button
              type="submit"
              className="font-display w-full rounded-xl bg-gradient-to-r from-purple-600 to-sky-600 py-2.5 text-xs font-extrabold tracking-widest text-white uppercase"
            >
              Add to Multiverse Catalog
            </button>
          </form>

          {/* Catalog Table */}
          <div className="glass-panel rounded-3xl p-6 lg:col-span-2">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                placeholder="Search title or release date..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full max-w-xs rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-xs text-white outline-none"
              />
              <div className="flex gap-1.5">
                {['all', 'Infinity Saga', 'Multiverse Saga'].map((s) => (
                  <button
                    key={s}
                    onClick={() => setSagaFilter(s)}
                    className={`font-hud rounded-lg px-3 py-1.5 text-xs font-bold uppercase ${
                      sagaFilter === s ? 'bg-purple-600 text-white' : 'bg-white/5 text-slate-300'
                    }`}
                  >
                    {s === 'all' ? 'All' : s}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-[560px] space-y-2 overflow-y-auto pr-1">
              {filteredTitles.map((t) => (
                <div
                  key={t.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 text-xs ${
                    t.is_active ? 'border-white/10 bg-white/[0.03]' : 'border-red-500/20 bg-red-500/5 opacity-60'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono font-bold text-sky-300">{t.release_date}</span>
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px]">{t.category}</span>
                      <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[10px] text-purple-200">
                        {t.saga}
                      </span>
                      {t.is_tiebreaker && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-pink-500/20 px-1.5 py-0.5 text-[10px] font-bold text-pink-300">
                          <Sparkles className="h-2.5 w-2.5" /> TIE-BREAKER
                        </span>
                      )}
                    </div>
                    <div className="mt-1 truncate text-sm font-bold text-white">{t.title}</div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleToggleTitleField(t, 'is_tiebreaker')}
                      title="Toggle Tie-Breaker"
                      className={`rounded-lg border px-2 py-1 text-[10px] font-bold ${
                        t.is_tiebreaker
                          ? 'border-pink-400/50 bg-pink-500/20 text-pink-200'
                          : 'border-white/10 bg-white/5 text-slate-400'
                      }`}
                    >
                      TB
                    </button>
                    <button
                      onClick={() => handleToggleTitleField(t, 'is_active')}
                      title="Toggle Active in Pool"
                      className={`rounded-lg border px-2 py-1 text-[10px] font-bold ${
                        t.is_active
                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                          : 'border-white/10 bg-white/5 text-slate-400'
                      }`}
                    >
                      {t.is_active ? 'ON' : 'OFF'}
                    </button>
                    <button
                      onClick={() => setEditingTitle({ ...t })}
                      className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:text-white"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteTitle(t.id)}
                      className="rounded-lg border border-red-400/20 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/25"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PARTICIPANTS MANAGEMENT */}
      {tab === 'participants' && (
        <div className="glass-panel overflow-hidden rounded-3xl">
          <div className="border-b border-white/10 px-6 py-4">
            <h2 className="font-display text-base font-extrabold text-white">
              REGISTERED &amp; ACTIVE PARTICIPANTS
            </h2>
          </div>

          <div className="divide-y divide-white/10">
            {(overview?.participants || []).length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">No participants registered yet.</div>
            ) : (
              overview.participants.map((p) => {
                const a = p.attempt;
                return (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 text-sm"
                  >
                    <div>
                      <div className="font-bold text-white">
                        {p.full_name}{' '}
                        <span className="font-mono text-xs text-sky-300">({p.participant_code})</span>
                      </div>
                      <div className="text-xs text-slate-400">
                        {p.department || 'No Department'} &bull; Joined {new Date(p.registered_at).toLocaleTimeString()}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {a ? (
                        <>
                          <span
                            className={`font-hud rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase ${
                              a.status === 'submitted' || a.status === 'expired'
                                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                                : a.status === 'in_progress'
                                  ? 'border-sky-400/40 bg-sky-500/15 text-sky-300'
                                  : 'border-amber-400/40 bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {a.status}
                          </span>
                          {(a.status === 'submitted' || a.status === 'expired') && (
                            <span className="font-display text-sm font-bold text-amber-300">
                              {a.score} pts ({a.correct_count}/{a.total_count} • {formatDuration(a.completion_seconds)})
                            </span>
                          )}
                          {(a.status === 'submitted' || a.status === 'expired') && (
                            <button
                              onClick={() => handleInspectTimeline(p.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
                            >
                              <Eye className="h-3.5 w-3.5" /> Inspect
                            </button>
                          )}
                          <button
                            onClick={() => handleResetParticipant(p.id, p.full_name)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-400/35 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/25"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Reset Attempt
                          </button>
                        </>
                      ) : (
                        <span className="text-xs text-slate-500">No attempt</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 4: RESULTS MANAGEMENT */}
      {tab === 'results' && (
        <div className="space-y-6">
          <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
            <div>
              <h2 className="font-display text-lg font-extrabold text-white">
                RESULTS &amp; EVENT RESET CONTROLS
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                Export official standings for hackathon awards, project live rankings, or reset for the next batch.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleExportCsv}
                className="font-display inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-600 px-5 py-3 text-xs font-bold tracking-wider text-white uppercase"
              >
                <Download className="h-4 w-4" /> Export Results CSV
              </button>
              <button
                onClick={() => navigate('/leaderboard?projector=1')}
                className="font-display inline-flex items-center gap-2 rounded-xl border border-purple-400/40 bg-purple-500/20 px-5 py-3 text-xs font-bold tracking-wider text-purple-200 uppercase"
              >
                <MonitorPlay className="h-4 w-4" /> Display on Projector
              </button>
              <button
                onClick={handleResetLeaderboard}
                className="font-display inline-flex items-center gap-2 rounded-xl border border-red-500/50 bg-red-500/15 px-5 py-3 text-xs font-bold tracking-wider text-red-200 uppercase hover:bg-red-500/25"
              >
                <RotateCcw className="h-4 w-4" /> Reset Leaderboard
              </button>
            </div>
          </div>

          <div className="glass-panel overflow-hidden rounded-3xl">
            <div className="divide-y divide-white/10">
              {(overview?.leaderboard?.entries || []).map((e) => (
                <div key={e.attempt_id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="font-display font-bold text-amber-300">#{e.rank}</span>
                    <div>
                      <div className="font-bold text-white">{e.full_name}</div>
                      <div className="text-xs text-slate-400">
                        {e.participant_code} &bull; {formatModeLabel(e.game_mode)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-5 text-xs sm:text-sm">
                    <span className="text-emerald-300">
                      {e.correct_count}/{e.total_count} ({e.accuracy}%)
                    </span>
                    <span className="font-mono text-sky-300">{formatDuration(e.completion_seconds)}</span>
                    <span className="font-display text-base font-black text-amber-300">{e.score} pts</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Edit Title Modal */}
      {editingTitle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <form onSubmit={handleUpdateTitle} className="glass-panel w-full max-w-lg space-y-3 rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-white">EDIT MARVEL TITLE</h3>
              <button type="button" onClick={() => setEditingTitle(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <input
              type="text"
              required
              value={editingTitle.title}
              onChange={(e) => setEditingTitle({ ...editingTitle, title: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={editingTitle.category}
                onChange={(e) => setEditingTitle({ ...editingTitle, category: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
              >
                <option value="Movie">Movie</option>
                <option value="Series">Series</option>
              </select>
              <select
                value={editingTitle.saga}
                onChange={(e) => setEditingTitle({ ...editingTitle, saga: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
              >
                <option value="Infinity Saga">Infinity Saga</option>
                <option value="Multiverse Saga">Multiverse Saga</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                required
                value={editingTitle.release_date}
                onChange={(e) => setEditingTitle({ ...editingTitle, release_date: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={editingTitle.phase}
                onChange={(e) => setEditingTitle({ ...editingTitle, phase: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
              />
            </div>
            <input
              type="url"
              placeholder="Poster Image URL"
              value={editingTitle.poster_url || ''}
              onChange={(e) => setEditingTitle({ ...editingTitle, poster_url: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-xs text-white"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTitle(null)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="font-display rounded-xl bg-purple-600 px-5 py-2 text-xs font-bold text-white uppercase"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inspect Participant Timeline Modal */}
      {inspectedTimeline && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setInspectedTimeline(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  {inspectedTimeline.participant?.full_name} — Timeline Inspection
                </h3>
                <p className="text-xs text-slate-300">
                  Score: {inspectedTimeline.attempt.score} pts &bull; Correct:{' '}
                  {inspectedTimeline.attempt.correct_count}/{inspectedTimeline.attempt.total_count}
                </p>
              </div>
              <button onClick={() => setInspectedTimeline(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2">
              {inspectedTimeline.placements.map((slot) => (
                <div
                  key={slot.position}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-xs ${
                    slot.isCorrect
                      ? 'border-emerald-400/40 bg-emerald-500/10'
                      : 'border-red-400/40 bg-red-500/10'
                  }`}
                >
                  <div>
                    <span className="font-display font-bold text-slate-300">#{slot.position}</span>{' '}
                    <strong className="text-white">{slot.submittedTitle?.title}</strong>{' '}
                    <span className="text-slate-400">({slot.submittedTitle?.release_date})</span>
                    {!slot.isCorrect && (
                      <div className="mt-0.5 text-red-300">
                        Expected: {slot.expectedTitle?.title} ({slot.expectedTitle?.release_date})
                      </div>
                    )}
                  </div>
                  {slot.isCorrect ? (
                    <Check className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <X className="h-4 w-4 text-red-400" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
