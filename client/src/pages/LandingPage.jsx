import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Sparkles,
  HelpCircle,
  ArrowRight,
  Clock,
  Layers,
  Zap,
  Film,
  Tv,
  AlertCircle
} from 'lucide-react';
import { apiRequest, formatModeLabel } from '../lib/api.js';
import HowToPlayModal from '../components/HowToPlayModal.jsx';

function useCountdown(targetIso) {
  const [remaining, setRemaining] = useState(null);

  useEffect(() => {
    if (!targetIso) {
      setRemaining(null);
      return;
    }
    const update = () => {
      const diff = Math.max(0, Math.floor((new Date(targetIso).getTime() - Date.now()) / 1000));
      setRemaining(diff);
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  if (remaining === null) return null;
  const days = Math.floor(remaining / 86400);
  const hours = Math.floor((remaining % 86400) / 3600);
  const mins = Math.floor((remaining % 3600) / 60);
  const secs = remaining % 60;
  return { remaining, days, hours, mins, secs };
}

export default function LandingPage({ config, participant }) {
  const navigate = useNavigate();
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [previewCards, setPreviewCards] = useState([]);
  const countdown = useCountdown(config?.countdown_target);

  useEffect(() => {
    apiRequest('/api/preview-cards')
      .then((res) => setPreviewCards(res.cards || []))
      .catch(() => {});
  }, []);

  const modes = [
    {
      name: 'Infinity Saga',
      desc: 'Iron Man through Spider-Man: Far From Home — Phases 1 to 3 theatrical classics.',
      accent: 'from-red-500/30 to-amber-500/20 border-red-400/35 text-red-200'
    },
    {
      name: 'Multiverse Saga',
      desc: 'WandaVision, Loki, No Way Home, Doctor Strange 2, Quantumania & Disney+ series.',
      accent: 'from-purple-500/30 to-sky-500/20 border-purple-400/35 text-purple-200'
    },
    {
      name: 'Complete MCU Timeline',
      desc: 'Full theatrical movies + Disney+ streaming series combined into one massive rift.',
      accent: 'from-sky-500/30 to-indigo-500/20 border-sky-400/35 text-sky-200'
    },
    {
      name: 'Mystery Challenge',
      desc: 'Randomized high-stakes mix of movies and series tuned by difficulty tier.',
      accent: 'from-pink-500/30 to-purple-500/20 border-pink-400/35 text-pink-200'
    }
  ];

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 pt-8 pb-20 sm:px-6 lg:pt-14">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-3xl border border-purple-500/25 bg-gradient-to-b from-[#130f28]/85 via-[#090a16]/90 to-[#140915]/85 p-6 shadow-[0_0_80px_rgba(124,58,237,0.2)] sm:p-12">
        {/* Glowing corner flares */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-purple-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 -bottom-24 h-72 w-72 rounded-full bg-red-600/20 blur-3xl" />

        <div className="relative z-10 flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="font-hud inline-flex items-center gap-2 rounded-full border border-purple-400/40 bg-purple-500/15 px-4 py-1.5 text-xs font-bold tracking-[0.25em] text-purple-200 uppercase shadow-[0_0_20px_rgba(168,85,247,0.25)]"
          >
            <Sparkles className="h-3.5 w-3.5 text-sky-300" />
            College Hackathon Live Multiverse Event
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="font-display mt-6 bg-gradient-to-r from-white via-purple-200 to-sky-300 bg-clip-text text-3xl font-black tracking-tight text-transparent sm:text-5xl lg:text-6xl"
          >
            {config?.event_title || 'MARVEL TIMELINE SCRAMBLE'}
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="font-display mt-2 text-lg font-bold tracking-[0.3em] text-red-400 uppercase sm:text-2xl"
          >
            REBUILD THE MULTIVERSE
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="mt-5 max-w-2xl text-base font-medium text-purple-100/90 italic sm:text-lg"
          >
            &ldquo;Time is broken. The multiverse is collapsing. Can you restore the timeline?&rdquo;
          </motion.p>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.38 }}
            className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300"
          >
            Compete individually to reconstruct the Marvel Cinematic Universe by arranging shuffled MCU movies and
            Disney+ series strictly in their <strong className="text-sky-300">original release order</strong> — from
            oldest premiere to newest release.
          </motion.p>

          {/* Event Countdown (Admin Configurable) */}
          {countdown && countdown.remaining > 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.42 }}
              className="mt-7 rounded-2xl border border-sky-400/30 bg-black/40 px-5 py-4 backdrop-blur-md"
            >
              <div className="font-hud mb-2 flex items-center justify-center gap-1.5 text-xs font-bold tracking-[0.22em] text-sky-300 uppercase">
                <Clock className="h-3.5 w-3.5" /> Event Portal Opens In
              </div>
              <div className="grid grid-cols-4 gap-3 sm:gap-5">
                {[
                  { label: 'DAYS', val: countdown.days },
                  { label: 'HRS', val: countdown.hours },
                  { label: 'MIN', val: countdown.mins },
                  { label: 'SEC', val: countdown.secs }
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="flex flex-col items-center rounded-xl border border-white/10 bg-white/5 px-3 py-2 sm:px-4"
                  >
                    <span className="font-display text-xl font-extrabold text-white sm:text-2xl">
                      {String(unit.val).padStart(2, '0')}
                    </span>
                    <span className="font-hud text-[10px] font-bold tracking-widest text-purple-300">
                      {unit.label}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.42 }}
              className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs"
            >
              <span className="font-hud inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1 font-bold tracking-wider text-emerald-300 uppercase">
                <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
                Active Mode: {formatModeLabel(config?.game_mode || 'infinity_saga')}
              </span>
              <span className="font-hud inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/10 px-3.5 py-1 font-bold tracking-wider text-sky-200 uppercase">
                <Layers className="h-3.5 w-3.5" />
                {config?.card_count || 8} Cards &bull; {Math.round((config?.timer_seconds || 600) / 60)} Min
              </span>
            </motion.div>
          )}

          {/* Primary CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-4"
          >
            <button
              onClick={() => navigate(participant ? '/play' : '/register')}
              className="font-display group relative inline-flex items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-red-600 px-8 py-4 text-sm font-extrabold tracking-widest text-white uppercase shadow-[0_0_38px_rgba(168,85,247,0.55)] transition hover:scale-[1.03] hover:brightness-110 active:scale-[0.99]"
            >
              <span>{participant ? 'RESUME TIMELINE MISSION' : 'ENTER THE MULTIVERSE'}</span>
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </button>

            <button
              onClick={() => setShowHowToPlay(true)}
              className="font-display inline-flex items-center gap-2 rounded-2xl border border-sky-400/40 bg-sky-500/10 px-6 py-4 text-sm font-bold tracking-wider text-sky-200 uppercase backdrop-blur-md transition hover:border-sky-300 hover:bg-sky-500/20 hover:text-white"
            >
              <HelpCircle className="h-5 w-5 text-sky-300" />
              HOW TO PLAY
            </button>
          </motion.div>
        </div>

        {/* Animated Showcase Timeline */}
        {previewCards.length > 0 && (
          <div className="relative z-10 mt-12">
            <div className="font-hud mb-4 flex items-center justify-between text-xs font-bold tracking-[0.22em] text-slate-400 uppercase">
              <span>Sample Multiverse Fragments</span>
              <span className="text-purple-300">Release Dates Sealed Until Submission</span>
            </div>

            <div className="relative flex items-center gap-4 overflow-x-auto pb-3">
              {/* Glowing connecting line behind cards */}
              <div className="pointer-events-none absolute top-1/2 right-4 left-4 h-0.5 -translate-y-1/2 bg-gradient-to-r from-purple-500/50 via-sky-400/60 to-red-500/50" />

              {previewCards.map((card, i) => (
                <motion.div
                  key={card.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.55 + i * 0.07 }}
                  whileHover={{ y: -6, scale: 1.03 }}
                  className="metallic-card relative z-10 w-52 shrink-0 rounded-2xl p-4"
                >
                  <div
                    className="mb-2 h-1 w-12 rounded-full"
                    style={{ backgroundColor: card.accent_color || '#a855f7' }}
                  />
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase">
                    <span className="font-hud inline-flex items-center gap-1 text-sky-300">
                      {card.category === 'Series' ? <Tv className="h-3 w-3" /> : <Film className="h-3 w-3" />}
                      {card.category}
                    </span>
                    <span className="font-display text-slate-400">#{i + 1}</span>
                  </div>
                  <div className="mt-2 truncate text-sm font-bold text-white">{card.title}</div>
                  <div className="font-hud mt-1 text-[11px] font-semibold text-purple-300/80">{card.saga}</div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Rules + Modes Grid */}
      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        <div className="glass-panel rounded-2xl p-6 lg:col-span-2">
          <div className="font-hud text-xs font-bold tracking-[0.2em] text-sky-300 uppercase">
            Configurable Challenge Sectors
          </div>
          <h2 className="font-display mt-1 text-xl font-extrabold text-white">GAME MODES</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {modes.map((m) => (
              <div key={m.name} className={`rounded-xl border bg-gradient-to-br p-4 ${m.accent}`}>
                <h3 className="font-display text-sm font-bold text-white">{m.name}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200/90">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel flex flex-col justify-between rounded-2xl p-6">
          <div>
            <div className="font-hud text-xs font-bold tracking-[0.2em] text-red-400 uppercase">
              Mission Protocol
            </div>
            <h2 className="font-display mt-1 text-xl font-extrabold text-white">RULES &amp; SCORING</h2>
            <div className="mt-4 space-y-3 text-xs text-slate-300">
              <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-red-100">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <span>
                  Sort by <strong>original theatrical / streaming release date</strong>, NOT in-universe chronology.
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span>Correct Position</span>
                <strong className="font-display text-sky-300">+10 pts</strong>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span>Full Timeline Bonus</span>
                <strong className="font-display text-purple-300">+30 pts</strong>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="flex items-center gap-1">
                  <Zap className="h-3.5 w-3.5 text-amber-400" /> Speed Bonus (&le;3 min)
                </span>
                <strong className="font-display text-amber-300">+15 pts</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Tie-Breaker Match</span>
                <strong className="font-display text-pink-300">+10 / title</strong>
              </div>
            </div>
          </div>

          <button
            onClick={() => setShowHowToPlay(true)}
            className="font-hud mt-5 w-full rounded-xl border border-purple-400/35 bg-purple-500/15 py-2.5 text-xs font-bold tracking-widest text-purple-200 uppercase transition hover:bg-purple-500/25"
          >
            Open Full Briefing
          </button>
        </div>
      </div>

      <HowToPlayModal open={showHowToPlay} onClose={() => setShowHowToPlay(false)} />
    </div>
  );
}
