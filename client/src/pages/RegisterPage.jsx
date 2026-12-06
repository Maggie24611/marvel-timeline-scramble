import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User, Building2, Hash, KeyRound, ShieldCheck, ArrowRight, AlertTriangle } from 'lucide-react';
import { apiRequest, formatModeLabel } from '../lib/api.js';

export default function RegisterPage({ config, participant, onRegistered }) {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('');
  const [participantCode, setParticipantCode] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [welcomeAgent, setWelcomeAgent] = useState(null);

  if (participant && !welcomeAgent) {
    return (
      <div className="relative z-10 mx-auto max-w-lg px-4 py-16">
        <div className="glass-panel rounded-3xl p-8 text-center">
          <ShieldCheck className="mx-auto h-12 w-12 text-emerald-400" />
          <h2 className="font-display mt-4 text-2xl font-extrabold text-white">
            AGENT ALREADY ENROLLED
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Welcome back, <strong className="text-sky-300">{participant.full_name}</strong> ({participant.participant_code}).
            Your individual timeline session is ready.
          </p>
          <button
            onClick={() => navigate('/play')}
            className="font-display mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-sky-600 px-6 py-3 text-xs font-bold tracking-widest text-white uppercase shadow-[0_0_24px_rgba(168,85,247,0.45)]"
          >
            Enter Timeline Arena <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 2) {
      setError('Please enter your Full Name (minimum 2 characters).');
      return;
    }
    if (participantCode.trim().length < 2) {
      setError('Please enter your Unique Participant ID or Roll Number.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest('/api/participants/register', {
        method: 'POST',
        body: {
          full_name: fullName.trim(),
          department: department.trim(),
          participant_code: participantCode.trim(),
          access_code: accessCode.trim()
        }
      });

      setWelcomeAgent(data.participant);
      onRegistered(data);
      setTimeout(() => {
        navigate('/play');
      }, 1300);
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative z-10 mx-auto max-w-xl px-4 py-10 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-10"
      >
        <div className="pointer-events-none absolute -top-20 right-0 h-48 w-48 rounded-full bg-purple-600/20 blur-3xl" />

        {welcomeAgent ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            className="py-8 text-center"
          >
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/50 bg-emerald-500/15 shadow-[0_0_30px_rgba(16,185,129,0.4)]">
              <ShieldCheck className="h-8 w-8 text-emerald-300" />
            </div>
            <div className="font-hud mt-4 text-xs font-bold tracking-[0.25em] text-emerald-300 uppercase">
              Identity Verified
            </div>
            <h2 className="font-display mt-2 text-2xl font-extrabold text-white">
              WELCOME, {welcomeAgent.full_name.toUpperCase()}
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Your multiverse timeline fragments are materializing. Entering the arena...
            </p>
          </motion.div>
        ) : (
          <>
            <div className="mb-6">
              <div className="font-hud text-xs font-bold tracking-[0.25em] text-sky-300 uppercase">
                TVA Agent Registration
              </div>
              <h1 className="font-display mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                ENTER THE MULTIVERSE
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                Each participant competes individually. Duplicate Participant IDs are blocked to keep the hackathon fair.
              </p>
              {config && (
                <div className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-xl border border-purple-400/30 bg-purple-500/10 px-3 py-1.5 text-xs text-purple-200">
                  <span className="font-semibold">{formatModeLabel(config.game_mode)}</span>
                  <span>&bull;</span>
                  <span className="capitalize">{config.difficulty}</span>
                  <span>&bull;</span>
                  <span>{config.card_count} Cards</span>
                </div>
              )}
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-500/50 bg-red-500/15 p-3.5 text-xs text-red-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="font-hud mb-1.5 block text-xs font-bold tracking-wider text-slate-300 uppercase">
                  Full Name <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-purple-400" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Peter Parker"
                    className="w-full rounded-xl border border-white/15 bg-black/40 py-3 pr-4 pl-10 text-sm text-white placeholder-slate-500 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-500/30"
                  />
                </div>
              </div>

              <div>
                <label className="font-hud mb-1.5 block text-xs font-bold tracking-wider text-slate-300 uppercase">
                  College / Department <span className="text-slate-500">(Optional)</span>
                </label>
                <div className="relative">
                  <Building2 className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-sky-400" />
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g., CSE / AI & Data Science"
                    className="w-full rounded-xl border border-white/15 bg-black/40 py-3 pr-4 pl-10 text-sm text-white placeholder-slate-500 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-500/30"
                  />
                </div>
              </div>

              <div>
                <label className="font-hud mb-1.5 block text-xs font-bold tracking-wider text-slate-300 uppercase">
                  Unique Participant ID / Roll Code <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <Hash className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-red-400" />
                  <input
                    type="text"
                    required
                    value={participantCode}
                    onChange={(e) => setParticipantCode(e.target.value)}
                    placeholder="e.g., HACK-2026-042"
                    className="w-full rounded-xl border border-white/15 bg-black/40 py-3 pr-4 pl-10 text-sm text-white uppercase placeholder-slate-500 outline-none transition focus:border-red-400 focus:ring-2 focus:ring-red-500/30"
                  />
                </div>
              </div>

              {config?.require_access_code && (
                <div>
                  <label className="font-hud mb-1.5 block text-xs font-bold tracking-wider text-amber-300 uppercase">
                    Event Registration Code <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-amber-400" />
                    <input
                      type="text"
                      required
                      value={accessCode}
                      onChange={(e) => setAccessCode(e.target.value)}
                      placeholder="Enter code announced by host"
                      className="w-full rounded-xl border border-amber-400/30 bg-black/40 py-3 pr-4 pl-10 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-400"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || config?.event_status === 'ended'}
                className="font-display mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-sky-600 py-3.5 text-sm font-extrabold tracking-widest text-white uppercase shadow-[0_0_28px_rgba(168,85,247,0.45)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? 'SYNCHRONIZING TIMELINE...' : 'JOIN TIMELINE CHALLENGE'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </>
        )}
      </motion.div>
    </div>
  );
}
