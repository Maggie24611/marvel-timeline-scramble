import { AnimatePresence, motion } from 'framer-motion';
import { X, Clock, Award, Sparkles, AlertTriangle, GripVertical, Zap } from 'lucide-react';

export default function HowToPlayModal({ open, onClose }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ type: 'spring', damping: 24, stiffness: 280 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6 sm:p-8"
          >
            <button
              onClick={onClose}
              aria-label="Close How to Play"
              className="absolute top-4 right-4 rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:border-purple-400/50 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-6">
              <div className="font-hud text-xs font-bold tracking-[0.25em] text-purple-400 uppercase">
                TVA Temporal Mission Briefing
              </div>
              <h2 className="font-display mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                HOW TO REBUILD THE MULTIVERSE
              </h2>
            </div>

            <div className="space-y-5 text-sm text-slate-200">
              {/* Critical Release Order Rule */}
              <div className="rounded-xl border border-red-500/40 bg-gradient-to-r from-red-500/15 to-purple-500/10 p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
                  <div>
                    <h3 className="font-display text-sm font-bold text-red-200 uppercase">
                      Critical Rule: Original Release Order
                    </h3>
                    <p className="mt-1 leading-relaxed text-slate-200">
                      Arrange all Marvel movies and Disney+ series strictly by their{' '}
                      <strong className="text-white">original theatrical or streaming release date</strong> (from{' '}
                      <span className="text-sky-300">Oldest Release</span> to{' '}
                      <span className="text-purple-300">Newest Release</span>) —{' '}
                      <strong className="text-red-300">NOT</strong> in-universe chronological story order!
                      <span className="mt-1 block text-xs text-slate-300">
                        Example: <em>Captain America: The First Avenger</em> released in 2011 (after <em>Thor</em>),
                        even though its story takes place in WWII.
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Gameplay Steps */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="mb-2 flex items-center gap-2 font-semibold text-sky-300">
                    <GripVertical className="h-4 w-4" />
                    1. Drag &amp; Drop Cards
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    Drag cards into slots on desktop or touch devices, or use the quick arrow buttons to swap positions
                    with precision.
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="mb-2 flex items-center gap-2 font-semibold text-purple-300">
                    <Clock className="h-4 w-4" />
                    2. Beat the Temporal Clock
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    Default challenge duration is 10 minutes. Finish a 100% accurate timeline within 3 minutes to
                    unlock the Speed Bonus!
                  </p>
                </div>
              </div>

              {/* Scoring Table */}
              <div className="rounded-xl border border-purple-500/25 bg-[#0b0a18]/80 p-4">
                <div className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-white">
                  <Award className="h-4 w-4 text-amber-400" />
                  SCORING SYSTEM
                </div>
                <div className="divide-y divide-white/10 text-xs sm:text-sm">
                  <div className="flex items-center justify-between py-2">
                    <span>Each title in the correct position</span>
                    <span className="font-display font-bold text-sky-300">+10 pts</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span>Entire timeline arranged 100% correctly</span>
                    <span className="font-display font-bold text-purple-300">+30 bonus</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="flex items-center gap-1.5">
                      <Zap className="h-3.5 w-3.5 text-amber-400" />
                      100% correct submitted within 3 minutes
                    </span>
                    <span className="font-display font-bold text-amber-300">+15 bonus</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-pink-400" />
                      Tie-breaker title placed in correct slot
                    </span>
                    <span className="font-display font-bold text-pink-300">+10 / title</span>
                  </div>
                  <div className="flex items-center justify-between py-2 text-slate-400">
                    <span>Incorrect placement</span>
                    <span className="font-display font-bold">0 pts</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={onClose}
                  className="font-display rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-sky-600 px-6 py-2.5 text-xs font-bold tracking-wider text-white uppercase shadow-[0_0_24px_rgba(168,85,247,0.45)] transition hover:brightness-110"
                >
                  Got It — Ready For Launch
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
