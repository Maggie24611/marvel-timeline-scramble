import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trophy,
  Crown,
  Medal,
  Maximize2,
  Minimize2,
  Radio,
  Users,
  CheckCircle2,
  Clock,
  Sparkles,
  ShieldAlert
} from 'lucide-react';
import { apiRequest, formatDuration, formatModeLabel, STORAGE_KEYS } from '../lib/api.js';

export default function LeaderboardPage({ liveLeaderboard, connected, participant }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [adminToken] = useState(() => localStorage.getItem(STORAGE_KEYS.ADMIN_TOKEN) || '');
  const [data, setData] = useState(liveLeaderboard || { entries: [], stats: {} });
  const [unauthorized, setUnauthorized] = useState(!adminToken);
  const dataSnapRef = useRef('');
  const isProjector = searchParams.get('projector') === '1';

  useEffect(() => {
    if (liveLeaderboard && adminToken) {
      const nextSnap = JSON.stringify(liveLeaderboard);
      if (nextSnap !== dataSnapRef.current) {
        dataSnapRef.current = nextSnap;
        setData(liveLeaderboard);
      }
    }
  }, [liveLeaderboard, adminToken]);

  useEffect(() => {
    if (!adminToken) {
      setUnauthorized(true);
      return;
    }
    const fetchLeaderboard = () => {
      if (document.hidden) return;
      apiRequest('/api/leaderboard', { adminToken })
        .then((res) => {
          const nextSnap = JSON.stringify(res);
          if (nextSnap !== dataSnapRef.current) {
            dataSnapRef.current = nextSnap;
            setData(res);
          }
          setUnauthorized(false);
        })
        .catch((err) => {
          if (err?.status === 401 || err?.status === 403) {
            setUnauthorized(true);
          }
        });
    };
    fetchLeaderboard();
    if (connected) return;
    const timer = setInterval(fetchLeaderboard, 10000);
    return () => clearInterval(timer);
  }, [adminToken, connected]);

  if (unauthorized) {
    return (
      <div className="relative z-10 mx-auto max-w-md px-4 py-20">
        <div className="glass-panel rounded-3xl p-8 text-center">
          <ShieldAlert className="mx-auto h-12 w-12 text-red-400" />
          <h1 className="font-display mt-4 text-xl font-extrabold text-white">
            ORGANIZER ACCESS ONLY
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            The live leaderboard is restricted to event organizers. Final winners will be announced after the round.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="font-hud rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-bold tracking-wider text-slate-200 uppercase"
            >
              Return Home
            </button>
            <button
              onClick={() => navigate('/admin')}
              className="font-display rounded-xl bg-gradient-to-r from-purple-600 to-red-600 px-5 py-2.5 text-xs font-bold tracking-wider text-white uppercase"
            >
              TVA Admin Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  async function toggleProjector() {
    if (!isProjector) {
      setSearchParams({ projector: '1' });
      try {
        await document.documentElement.requestFullscreen?.();
      } catch {
        // ignore if blocked
      }
    } else {
      setSearchParams({});
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen?.();
        }
      } catch {
        // ignore
      }
    }
  }

  const entries = data.entries || [];
  const stats = data.stats || {};
  const topThree = entries.slice(0, 3);
  const myEntry = participant ? entries.find((e) => e.participant_id === participant.id) : null;

  // Arrange podium visually as: #2 (Left), #1 (Center), #3 (Right)
  const podiumOrder = [topThree[1], topThree[0], topThree[2]].filter(Boolean);

  return (
    <div
      className={`relative z-10 mx-auto px-4 pb-20 sm:px-6 ${
        isProjector ? 'max-w-[1440px] pt-6' : 'max-w-7xl pt-8'
      }`}
    >
      {/* Header Bar */}
      <div className="glass-panel mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 sm:p-7">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`font-hud inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tracking-widest uppercase ${
                connected
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-400/40 bg-amber-500/15 text-amber-300'
              }`}
            >
              <Radio className={`h-3.5 w-3.5 ${connected ? 'animate-pulse' : ''}`} />
              {connected ? 'LIVE AUTO-UPDATING' : 'SYNCING'}
            </span>

            {stats.game_mode && (
              <span className="font-hud rounded-full border border-purple-400/35 bg-purple-500/15 px-3 py-1 text-xs font-bold text-purple-200 uppercase">
                {formatModeLabel(stats.game_mode)}
              </span>
            )}
          </div>

          <h1
            className={`font-display mt-2 bg-gradient-to-r from-amber-200 via-white to-sky-300 bg-clip-text font-black text-transparent ${
              isProjector ? 'text-3xl sm:text-5xl' : 'text-2xl sm:text-4xl'
            }`}
          >
            MULTIVERSE LEADERBOARD
          </h1>
          <p className="mt-1 text-xs text-slate-300 sm:text-sm">
            Tie-breakers: 1. Higher Total Score &bull; 2. More Correct Titles &bull; 3. Faster Completion Time
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-black/40 px-4 py-2.5 text-xs">
            <div>
              <div className="text-slate-400">Registered</div>
              <div className="font-display text-base font-bold text-white">{stats.totalParticipants ?? 0}</div>
            </div>
            <div className="h-7 w-px bg-white/10" />
            <div>
              <div className="text-slate-400">Active</div>
              <div className="font-display text-base font-bold text-sky-300">{stats.activeCount ?? 0}</div>
            </div>
            <div className="h-7 w-px bg-white/10" />
            <div>
              <div className="text-slate-400">Submitted</div>
              <div className="font-display text-base font-bold text-emerald-300">{stats.submittedCount ?? 0}</div>
            </div>
          </div>

          <button
            onClick={toggleProjector}
            className="font-display inline-flex items-center gap-2 rounded-xl border border-purple-400/40 bg-purple-500/15 px-4 py-3 text-xs font-bold tracking-wider text-purple-200 uppercase transition hover:bg-purple-500/25 hover:text-white"
          >
            {isProjector ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            {isProjector ? 'Exit Projector' : 'Projector Mode'}
          </button>
        </div>
      </div>

      {/* Current Participant Rank Banner */}
      {myEntry && !isProjector && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-sky-400/45 bg-gradient-to-r from-sky-500/15 via-purple-500/15 to-indigo-500/15 px-5 py-4"
        >
          <div className="flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-sky-300" />
            <div>
              <div className="font-hud text-xs font-bold tracking-wider text-sky-300 uppercase">
                Your Current Standing
              </div>
              <div className="text-sm font-bold text-white">
                {myEntry.full_name} &bull; Rank #{myEntry.rank}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-5 text-sm">
            <span>
              Score: <strong className="font-display text-amber-300">{myEntry.score}</strong>
            </span>
            <span>
              Correct:{' '}
              <strong className="font-display text-emerald-300">
                {myEntry.correct_count}/{myEntry.total_count}
              </strong>
            </span>
            <span>
              Time: <strong className="font-display text-sky-300">{formatDuration(myEntry.completion_seconds)}</strong>
            </span>
          </div>
        </motion.div>
      )}

      {/* Top 3 Podium */}
      {topThree.length > 0 ? (
        <div className="mb-8 grid items-end gap-4 md:grid-cols-3">
          {podiumOrder.map((entry) => {
            const isFirst = entry.rank === 1;
            const isSecond = entry.rank === 2;
            const style = isFirst
              ? {
                  border: 'border-amber-400/70 shadow-[0_0_50px_rgba(251,191,36,0.32)]',
                  bg: 'from-amber-500/20 via-[#151128]/90 to-amber-900/20',
                  badge: 'bg-amber-400 text-black',
                  height: 'md:min-h-[250px]',
                  icon: Crown,
                  iconColor: 'text-amber-300',
                  label: '1ST PLACE • MULTIVERSE CHAMPION'
                }
              : isSecond
                ? {
                    border: 'border-slate-300/55 shadow-[0_0_35px_rgba(203,213,225,0.2)]',
                    bg: 'from-slate-300/15 via-[#131226]/90 to-slate-800/20',
                    badge: 'bg-slate-200 text-slate-900',
                    height: 'md:min-h-[215px]',
                    icon: Medal,
                    iconColor: 'text-slate-200',
                    label: '2ND PLACE • SILVER'
                  }
                : {
                    border: 'border-orange-500/55 shadow-[0_0_30px_rgba(249,115,22,0.2)]',
                    bg: 'from-orange-500/15 via-[#131226]/90 to-orange-950/20',
                    badge: 'bg-orange-400 text-black',
                    height: 'md:min-h-[195px]',
                    icon: Medal,
                    iconColor: 'text-orange-300',
                    label: '3RD PLACE • BRONZE'
                  };

            const Icon = style.icon;

            return (
              <motion.div
                key={entry.attempt_id}
                layout
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                className={`relative flex flex-col justify-between overflow-hidden rounded-3xl border bg-gradient-to-b p-6 ${style.border} ${style.bg} ${style.height} ${
                  isFirst ? 'md:order-2' : isSecond ? 'md:order-1' : 'md:order-3'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className={`font-display rounded-full px-3 py-1 text-xs font-black ${style.badge}`}>
                      #{entry.rank}
                    </span>
                    <Icon className={`h-7 w-7 ${style.iconColor}`} />
                  </div>

                  <div className="font-hud mt-3 text-[11px] font-bold tracking-[0.18em] text-slate-300 uppercase">
                    {style.label}
                  </div>
                  <h2 className={`font-display mt-1 truncate font-extrabold text-white ${isProjector ? 'text-2xl' : 'text-xl'}`}>
                    {entry.full_name}
                  </h2>
                  {entry.department && (
                    <div className="truncate text-xs text-slate-300">{entry.department}</div>
                  )}
                </div>

                <div className="mt-5 flex items-end justify-between border-t border-white/10 pt-4">
                  <div>
                    <div className="text-[11px] text-slate-400 uppercase">Score</div>
                    <div className="font-display text-3xl font-black text-white">{entry.score}</div>
                  </div>
                  <div className="text-right text-xs">
                    <div className="font-semibold text-emerald-300">
                      {entry.correct_count}/{entry.total_count} Correct
                    </div>
                    <div className="mt-0.5 font-mono text-sky-300">
                      {formatDuration(entry.completion_seconds)}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="glass-panel mb-8 rounded-3xl p-12 text-center">
          <Trophy className="mx-auto h-12 w-12 text-purple-400/60" />
          <h2 className="font-display mt-3 text-xl font-bold text-white">
            AWAITING FIRST TIMELINE RECONSTRUCTION
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Participants will appear live on the podium as soon as they lock in their timelines.
          </p>
        </div>
      )}

      {/* Full Ranked List */}
      {entries.length > 0 && (
        <div className="glass-panel overflow-hidden rounded-3xl">
          <div className="border-b border-white/10 px-6 py-4">
            <div className="font-display flex items-center gap-2 text-sm font-bold text-white uppercase">
              <Users className="h-4 w-4 text-purple-400" />
              All Ranked Agents ({entries.length})
            </div>
          </div>

          <div className="divide-y divide-white/10">
            <AnimatePresence>
              {entries.map((entry) => {
                const isMe = participant && entry.participant_id === participant.id;
                return (
                  <motion.div
                    key={entry.attempt_id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className={`grid grid-cols-12 items-center gap-3 px-4 py-3.5 transition sm:px-6 ${
                      isMe
                        ? 'bg-sky-500/15 ring-1 ring-inset ring-sky-400/50'
                        : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="col-span-2 sm:col-span-1">
                      <span
                        className={`font-display inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs font-black ${
                          entry.rank === 1
                            ? 'bg-amber-400/20 text-amber-300 border border-amber-400/50'
                            : entry.rank === 2
                              ? 'bg-slate-300/20 text-slate-200 border border-slate-300/40'
                              : entry.rank === 3
                                ? 'bg-orange-400/20 text-orange-300 border border-orange-400/40'
                                : 'bg-white/5 text-slate-300 border border-white/10'
                        }`}
                      >
                        #{entry.rank}
                      </span>
                    </div>

                    <div className="col-span-5 min-w-0 sm:col-span-5">
                      <div className="flex items-center gap-2">
                        <span className={`truncate font-bold text-white ${isProjector ? 'text-lg' : 'text-sm sm:text-base'}`}>
                          {entry.full_name}
                        </span>
                        {isMe && (
                          <span className="font-hud rounded bg-sky-500/25 px-1.5 py-0.5 text-[10px] font-bold text-sky-200 uppercase">
                            YOU
                          </span>
                        )}
                      </div>
                      <div className="truncate text-xs text-slate-400">
                        {entry.participant_code}
                        {entry.department ? ` • ${entry.department}` : ''}
                      </div>
                    </div>

                    <div className="col-span-2 text-center">
                      <div className="flex items-center justify-center gap-1 text-xs text-emerald-300">
                        <CheckCircle2 className="hidden h-3.5 w-3.5 sm:inline" />
                        <span className="font-display font-bold">
                          {entry.correct_count}/{entry.total_count}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400">{entry.accuracy}%</div>
                    </div>

                    <div className="col-span-3 text-right sm:col-span-2">
                      <div className="inline-flex items-center gap-1 font-mono text-xs text-sky-300 sm:text-sm">
                        <Clock className="hidden h-3.5 w-3.5 sm:inline" />
                        {formatDuration(entry.completion_seconds)}
                      </div>
                    </div>

                    <div className="col-span-12 text-right sm:col-span-2">
                      <span className={`font-display font-black text-amber-300 ${isProjector ? 'text-2xl' : 'text-lg'}`}>
                        {entry.score}
                      </span>
                      <span className="ml-1 text-[10px] text-slate-400 uppercase">pts</span>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
