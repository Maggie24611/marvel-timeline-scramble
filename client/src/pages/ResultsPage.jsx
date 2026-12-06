import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Eye,
  Home,
  Zap,
  Award
} from 'lucide-react';
import { apiRequest, formatDuration } from '../lib/api.js';
import { StaticTimelineCard } from '../components/TimelineCard.jsx';

function AnimatedCounter({ target }) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const end = Number(target || 0);
    if (end <= 0) {
      setValue(0);
      return;
    }
    const duration = 900;
    const start = performance.now();
    let raf = null;

    const frame = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(end * eased));
      if (t < 1) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return <span>{value}</span>;
}

export default function ResultsPage({ token, initialResults }) {
  const navigate = useNavigate();
  const [results, setResults] = useState(initialResults || null);
  const [showCorrectTimeline, setShowCorrectTimeline] = useState(true);
  const [loading, setLoading] = useState(!initialResults);

  useEffect(() => {
    if (!token) {
      navigate('/register');
      return;
    }
    apiRequest('/api/game/results', { token })
      .then((res) => {
        setResults(res.results);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
        navigate('/play');
      });
  }, [token, navigate]);

  useEffect(() => {
    if (!results) return;
    const acc = results.attempt?.accuracy || 0;
    if (acc >= 75) {
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#a855f7', '#38bdf8', '#ef4444', '#facc15']
      });
    }
  }, [results?.attempt?.id]);

  if (loading || !results) {
    return (
      <div className="relative z-10 mx-auto max-w-4xl px-4 py-20 text-center">
        <div className="font-display text-lg text-purple-300">RECONSTRUCTING RESULTS...</div>
      </div>
    );
  }

  const { attempt, participant, placements } = results;
  const incorrectCount = Math.max(0, attempt.total_count - attempt.correct_count);

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 pt-8 pb-24 sm:px-6">
      {/* Hero Score Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-10"
      >
        <div className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-purple-600/25 blur-3xl" />

        <div className="relative z-10 flex flex-col items-center justify-between gap-8 lg:flex-row">
          <div>
            <div className="font-hud inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1 text-xs font-bold tracking-[0.22em] text-emerald-300 uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              {attempt.accuracy === 100 ? 'Multiverse Restored!' : 'Timeline Analysis Complete'}
            </div>
            <h1 className="font-display mt-3 text-2xl font-black text-white sm:text-4xl">
              {participant?.full_name || 'Agent'}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              ID: <span className="font-semibold text-sky-300">{participant?.participant_code}</span>
              {participant?.department ? ` • ${participant.department}` : ''}
            </p>

            {/* Bonus Badges */}
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="font-hud rounded-lg border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-200">
                Position Points: +{attempt.base_points}
              </span>
              {attempt.full_bonus > 0 && (
                <span className="font-hud inline-flex items-center gap-1 rounded-lg border border-purple-400/40 bg-purple-500/20 px-3 py-1 text-xs font-bold text-purple-200">
                  <Award className="h-3.5 w-3.5 text-purple-300" /> Full Timeline Bonus: +{attempt.full_bonus}
                </span>
              )}
              {attempt.speed_bonus > 0 && (
                <span className="font-hud inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-200">
                  <Zap className="h-3.5 w-3.5 text-amber-300" /> Speed Bonus (&le;3m): +{attempt.speed_bonus}
                </span>
              )}
              {attempt.tiebreaker_points > 0 && (
                <span className="font-hud rounded-lg border border-pink-400/40 bg-pink-500/20 px-3 py-1 text-xs font-bold text-pink-200">
                  Tie-Breaker Bonus: +{attempt.tiebreaker_points}
                </span>
              )}
            </div>
          </div>

          {/* Score Ring / Box */}
          <div className="flex flex-col items-center rounded-3xl border border-purple-400/40 bg-gradient-to-br from-purple-900/40 via-black/60 to-sky-900/40 px-10 py-6 text-center shadow-[0_0_45px_rgba(168,85,247,0.35)]">
            <div className="font-hud text-xs font-bold tracking-[0.25em] text-purple-300 uppercase">
              FINAL SCORE
            </div>
            <div className="font-display mt-1 bg-gradient-to-r from-amber-300 via-white to-sky-300 bg-clip-text text-5xl font-black text-transparent sm:text-6xl">
              <AnimatedCounter target={attempt.score} />
            </div>
            <div className="font-hud mt-2 text-xs font-bold tracking-wider text-sky-300 uppercase">
              Submission Locked &amp; Recorded
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
            <div className="flex items-center gap-2 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4" /> Correct Titles
            </div>
            <div className="font-display mt-1 text-2xl font-extrabold text-white">
              {attempt.correct_count} / {attempt.total_count}
            </div>
          </div>

          <div className="rounded-2xl border border-red-400/30 bg-red-500/10 p-4">
            <div className="flex items-center gap-2 text-xs text-red-300">
              <XCircle className="h-4 w-4" /> Incorrect
            </div>
            <div className="font-display mt-1 text-2xl font-extrabold text-white">{incorrectCount}</div>
          </div>

          <div className="rounded-2xl border border-purple-400/30 bg-purple-500/10 p-4">
            <div className="flex items-center gap-2 text-xs text-purple-300">
              <Sparkles className="h-4 w-4" /> Accuracy
            </div>
            <div className="font-display mt-1 text-2xl font-extrabold text-white">{attempt.accuracy}%</div>
          </div>

          <div className="rounded-2xl border border-sky-400/30 bg-sky-500/10 p-4">
            <div className="flex items-center gap-2 text-xs text-sky-300">
              <Clock className="h-4 w-4" /> Completion Time
            </div>
            <div className="font-display mt-1 text-2xl font-extrabold text-white">
              {formatDuration(attempt.completion_seconds)}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-4 sm:justify-start">
          <button
            onClick={() => setShowCorrectTimeline((v) => !v)}
            className="font-display inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-6 py-3 text-xs font-bold tracking-wider text-sky-200 uppercase transition hover:bg-sky-500/25"
          >
            <Eye className="h-4 w-4" />
            {showCorrectTimeline ? 'HIDE TIMELINE COMPARISON' : 'VIEW CORRECT TIMELINE'}
          </button>

          <button
            onClick={() => navigate('/')}
            className="font-display inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-3 text-xs font-extrabold tracking-widest text-white uppercase shadow-[0_0_25px_rgba(168,85,247,0.45)] transition hover:brightness-110"
          >
            <Home className="h-4 w-4" />
            RETURN TO PORTAL
          </button>
        </div>
      </motion.div>

      {/* Revealed Timeline Comparison */}
      {showCorrectTimeline && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 grid gap-6 lg:grid-cols-2"
        >
          {/* Left: Participant's Submitted Order */}
          <div className="glass-panel rounded-3xl p-5 sm:p-6">
            <div className="mb-4">
              <div className="font-hud text-xs font-bold tracking-[0.2em] text-purple-300 uppercase">
                Your Arrangement
              </div>
              <h2 className="font-display text-lg font-extrabold text-white">SUBMITTED TIMELINE</h2>
            </div>

            <div className="space-y-3">
              {placements.map((slot, idx) => (
                <StaticTimelineCard
                  key={`sub-${slot.position}`}
                  card={slot.submittedTitle}
                  index={idx}
                  total={placements.length}
                  revealedReleaseDate={slot.submittedTitle?.release_date}
                  status={slot.isCorrect ? 'correct' : 'incorrect'}
                  pointsEarned={slot.pointsEarned}
                  expectedLabel={
                    slot.isCorrect ? null : `Correct here: ${slot.expectedTitle?.title}`
                  }
                />
              ))}
            </div>
          </div>

          {/* Right: Official Correct Timeline */}
          <div className="glass-panel rounded-3xl p-5 sm:p-6">
            <div className="mb-4">
              <div className="font-hud text-xs font-bold tracking-[0.2em] text-emerald-300 uppercase">
                Sacred Timeline Reference
              </div>
              <h2 className="font-display text-lg font-extrabold text-white">
                CORRECT RELEASE ORDER
              </h2>
            </div>

            <div className="space-y-3">
              {placements.map((slot, idx) => (
                <StaticTimelineCard
                  key={`cor-${slot.position}`}
                  card={slot.expectedTitle}
                  index={idx}
                  total={placements.length}
                  revealedReleaseDate={slot.expectedTitle?.release_date}
                  status="correct"
                />
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
