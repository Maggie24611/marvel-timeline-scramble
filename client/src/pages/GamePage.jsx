import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  horizontalListSortingStrategy
} from '@dnd-kit/sortable';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Shuffle,
  Play,
  Send,
  Clock,
  AlertTriangle,
  LayoutList,
  Columns3,
  CheckCircle2,
  Sparkles,
  ShieldAlert,
  Lock
} from 'lucide-react';
import { apiRequest, formatDuration, formatModeLabel, STORAGE_KEYS } from '../lib/api.js';
import SortableTimelineCard, { DragOverlayCard } from '../components/TimelineCard.jsx';

export default function GamePage({
  token,
  participant,
  attempt,
  cards: initialCards,
  config,
  onAttemptUpdate,
  onSubmitted
}) {
  const navigate = useNavigate();
  const [cards, setCards] = useState(initialCards || []);
  const [layout, setLayout] = useState('vertical');
  const [secondsLeft, setSecondsLeft] = useState(attempt?.duration_seconds || 600);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [portalTransition, setPortalTransition] = useState(false);
  const [movedCardId, setMovedCardId] = useState(null);
  const [activeDragId, setActiveDragId] = useState(null);
  const [interacted, setInteracted] = useState(false);
  const [lockedHint, setLockedHint] = useState(false);
  const autoSubmitTriggered = useRef(false);

  useEffect(() => {
    setCards(initialCards || []);
  }, [initialCards]);

  // Redirect if not registered or if already submitted
  useEffect(() => {
    if (!token || !participant) {
      navigate('/register');
      return;
    }
    if (attempt?.status === 'submitted' || attempt?.status === 'expired') {
      navigate('/results');
    }
  }, [token, participant, attempt?.status, navigate]);

  // Real-time countdown synchronized with server started_at
  useEffect(() => {
    if (!attempt) return;
    if (attempt.status === 'ready') {
      setSecondsLeft(attempt.duration_seconds);
      return;
    }
    if (attempt.status !== 'in_progress' || !attempt.started_at) return;

    const tick = () => {
      const elapsed = Math.floor((Date.now() - new Date(attempt.started_at).getTime()) / 1000);
      const left = Math.max(0, attempt.duration_seconds - elapsed);
      setSecondsLeft(left);

      if (left <= 0 && !autoSubmitTriggered.current) {
        autoSubmitTriggered.current = true;
        handleFinalSubmit(true);
      }
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [attempt?.status, attempt?.started_at, attempt?.duration_seconds]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const cardIds = useMemo(() => cards.map((c) => c.id), [cards]);

  function persistDraft(nextCards) {
    const order = nextCards.map((c) => c.id);
    try {
      localStorage.setItem(STORAGE_KEYS.DRAFT_ORDER, JSON.stringify({ attemptId: attempt?.id, order }));
    } catch {
      // ignore storage errors
    }
    apiRequest('/api/game/draft', {
      method: 'PATCH',
      token,
      body: { order }
    }).catch(() => {});
  }

  function handleDragStart(event) {
    setActiveDragId(event.active.id);
  }

  function handleDragEnd(event) {
    setActiveDragId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = cards.findIndex((c) => c.id === active.id);
    const newIndex = cards.findIndex((c) => c.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(cards, oldIndex, newIndex);
    setCards(reordered);
    setInteracted(true);
    setMovedCardId(active.id);
    setTimeout(() => setMovedCardId(null), 600);
    persistDraft(reordered);
  }

  function handleDragCancel() {
    setActiveDragId(null);
  }

  const activeDragCard = useMemo(
    () => cards.find((c) => c.id === activeDragId) || null,
    [cards, activeDragId]
  );

  function handleMoveStep(fromIndex, toIndex) {
    if (toIndex < 0 || toIndex >= cards.length) return;
    const movedId = cards[fromIndex].id;
    const reordered = arrayMove(cards, fromIndex, toIndex);
    setCards(reordered);
    setInteracted(true);
    setMovedCardId(movedId);
    setTimeout(() => setMovedCardId(null), 600);
    persistDraft(reordered);
  }

  async function handleShuffleAgain() {
    if (attempt?.status !== 'ready') return;
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest('/api/game/shuffle', { method: 'POST', token });
      setCards(res.cards);
      onAttemptUpdate(res.attempt, res.cards);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleStartChallenge() {
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest('/api/game/start', { method: 'POST', token });
      onAttemptUpdate(res.attempt, res.cards);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleFinalSubmit(isTimeout = false) {
    setConfirmOpen(false);
    setBusy(true);
    setError('');
    setPortalTransition(true);
    try {
      const order = cards.map((c) => c.id);
      const res = await apiRequest('/api/game/submit', {
        method: 'POST',
        token,
        body: { order, isTimeout }
      });
      setTimeout(() => {
        onSubmitted(res.results);
        navigate('/results');
      }, 1100);
    } catch (err) {
      setPortalTransition(false);
      setError(err.message);
      setBusy(false);
    }
  }

  if (!attempt || !participant) return null;

  const isReady = attempt.status === 'ready';
  const isInProgress = attempt.status === 'in_progress';
  const isWarning = isInProgress && secondsLeft <= 60;
  const isCritical = isInProgress && secondsLeft <= 15;
  const elapsedSeconds = isInProgress ? Math.max(0, attempt.duration_seconds - secondsLeft) : 0;
  const speedEligible =
    config?.speed_bonus_enabled && elapsedSeconds <= (config?.speed_bonus_threshold_seconds || 180);
  const progressPct = isInProgress
    ? Math.max(0, Math.min(100, Math.round((secondsLeft / attempt.duration_seconds) * 100)))
    : 100;

  return (
    <div className="relative z-10 mx-auto max-w-6xl px-4 pt-6 pb-24 sm:px-6">
      {/* Dimensional Portal Submit Overlay */}
      <AnimatePresence>
        {portalTransition && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#05040d]/95 backdrop-blur-xl"
          >
            <motion.div
              animate={{ rotate: 360, scale: [0.85, 1.15, 0.95] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
              className="h-44 w-44 rounded-full border-4 border-dashed border-purple-400 shadow-[0_0_80px_rgba(168,85,247,0.8)]"
            />
            <div className="font-display mt-8 text-xl font-extrabold tracking-[0.25em] text-white uppercase">
              SEALING MULTIVERSE TIMELINE...
            </div>
            <p className="mt-2 text-sm text-sky-300">Validating release order &amp; computing TVA score</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Event Paused / Lobby Banner */}
      {config?.event_status !== 'active' && (
        <div className="mb-5 flex items-center gap-3 rounded-2xl border border-amber-400/50 bg-amber-500/15 p-4 text-sm text-amber-100">
          <ShieldAlert className="h-5 w-5 shrink-0 text-amber-300" />
          <div>
            <strong>Event Status: {config?.event_status?.toUpperCase()}</strong> —{' '}
            {config?.event_status === 'lobby'
              ? 'Waiting for the hackathon host to start the event.'
              : config?.event_status === 'paused'
                ? 'The event is temporarily paused by the admin.'
                : 'The event has ended.'}
          </div>
        </div>
      )}

      {/* Top Sticky Telemetry HUD */}
      <div className="glass-panel sticky top-16 z-30 mb-6 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-hud text-xs font-bold tracking-[0.2em] text-purple-300 uppercase">
              Agent: {participant.full_name} ({participant.participant_code})
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <h1 className="font-display text-lg font-extrabold text-white sm:text-xl">
                {formatModeLabel(attempt.game_mode)}
              </h1>
              <span className="font-hud rounded-md border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-xs font-bold text-sky-200 uppercase">
                {attempt.difficulty}
              </span>
              <span className="font-hud rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-xs font-semibold text-slate-300">
                {cards.length} Cards
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Timer Pill */}
            <motion.div
              animate={
                isCritical
                  ? { scale: [1, 1.07, 1] }
                  : isWarning
                    ? { scale: [1, 1.03, 1] }
                    : undefined
              }
              transition={{ duration: 0.7, repeat: Infinity }}
              className={`flex items-center gap-2.5 rounded-xl border px-4 py-2 ${
                isCritical
                  ? 'border-red-500 bg-red-500/25 text-red-100 shadow-[0_0_28px_rgba(239,68,68,0.65)]'
                  : isWarning
                    ? 'border-amber-400 bg-amber-500/20 text-amber-100 shadow-[0_0_20px_rgba(245,158,11,0.4)]'
                    : 'border-sky-400/40 bg-sky-500/15 text-sky-100'
              }`}
            >
              <Clock className={`h-5 w-5 ${isWarning ? 'animate-pulse text-red-300' : 'text-sky-300'}`} />
              <div>
                <div className="font-hud text-[10px] font-bold tracking-widest uppercase opacity-80">
                  {isReady ? 'Time Limit' : 'Time Remaining'}
                </div>
                <div className="font-display text-xl font-black tracking-wider">
                  {formatDuration(secondsLeft)}
                </div>
              </div>
            </motion.div>

            {/* Layout Toggle (Desktop) */}
            <div className="hidden items-center rounded-xl border border-white/10 bg-black/40 p-1 md:flex">
              <button
                type="button"
                onClick={() => setLayout('vertical')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  layout === 'vertical' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <LayoutList className="h-3.5 w-3.5" /> Vertical
              </button>
              <button
                type="button"
                onClick={() => setLayout('horizontal')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  layout === 'horizontal' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Columns3 className="h-3.5 w-3.5" /> Horizontal
              </button>
            </div>
          </div>
        </div>

        {/* Status & Progress Bar */}
        <div className="mt-4">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-hud flex items-center gap-2 font-bold tracking-wider uppercase">
              <span
                className={`h-2 w-2 rounded-full ${
                  isReady ? 'bg-amber-400' : interacted ? 'bg-emerald-400' : 'bg-sky-400 animate-pulse'
                }`}
              />
              Status:{' '}
              {isReady
                ? 'Awaiting Launch — Shuffle if desired, then Begin'
                : interacted
                  ? `${cards.length} / ${cards.length} Cards Arranged — Ready to Submit`
                  : `Active Reconstruction — Arrange ${cards.length} Cards`}
            </span>

            {isInProgress && config?.speed_bonus_enabled && (
              <span
                className={`font-hud font-bold uppercase ${
                  speedEligible ? 'text-amber-300' : 'text-slate-500'
                }`}
              >
                {speedEligible ? 'Speed Bonus Window Active (+15 pts)' : 'Speed Bonus Window Elapsed'}
              </span>
            )}
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <motion.div
              className={`h-full rounded-full ${
                isWarning
                  ? 'bg-gradient-to-r from-red-500 to-amber-400'
                  : 'bg-gradient-to-r from-purple-500 via-sky-400 to-emerald-400'
              }`}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>
        </div>
      </div>

      {/* Original Release Order Rule Reminder */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-purple-400/30 bg-gradient-to-r from-purple-900/30 via-[#110e24]/80 to-red-900/25 px-5 py-3.5 text-xs sm:text-sm">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />
          <span>
            Order strictly from <strong className="text-sky-300">Oldest Release</strong> (Slot 01) to{' '}
            <strong className="text-red-300">Newest Release</strong> (Slot {String(cards.length).padStart(2, '0')}) by{' '}
            <strong className="text-white">original theatrical / Disney+ release date</strong> — NOT in-universe story
            order.
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          {isReady && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={handleShuffleAgain}
                className="font-display inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-4 py-2.5 text-xs font-bold tracking-wider text-sky-200 uppercase transition hover:bg-sky-500/25 disabled:opacity-50"
              >
                <Shuffle className="h-4 w-4" />
                Shuffle Again
              </button>

              <button
                type="button"
                disabled={busy || config?.event_status !== 'active'}
                onClick={handleStartChallenge}
                className="font-display inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-600 px-6 py-2.5 text-xs font-extrabold tracking-widest text-white uppercase shadow-[0_0_26px_rgba(16,185,129,0.45)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play className="h-4 w-4" />
                Begin Reconstruction
              </button>
            </>
          )}

          {isInProgress && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmOpen(true)}
              className="font-display inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-red-600 px-6 py-2.5 text-xs font-extrabold tracking-widest text-white uppercase shadow-[0_0_28px_rgba(168,85,247,0.5)] transition hover:brightness-110 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Submit Timeline
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-500/50 bg-red-500/15 p-3.5 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Pre-start notice */}
      {isReady && (
        <div
          className={`mb-5 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs transition ${
            lockedHint
              ? 'border-amber-400 bg-amber-500/20 text-amber-100 shadow-[0_0_24px_rgba(245,158,11,0.35)]'
              : 'border-sky-400/30 bg-sky-500/10 text-sky-200'
          }`}
        >
          <Lock className="h-4 w-4 shrink-0 text-sky-400" />
          <span>
            Click <strong>Begin Reconstruction</strong> to start your timer and unlock drag-and-drop! You may click{' '}
            <strong>Shuffle Again</strong> right now before your timer starts.
          </span>
        </div>
      )}

      {/* Drag & Drop Timeline Arena */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <SortableContext
          items={cardIds}
          strategy={layout === 'horizontal' ? horizontalListSortingStrategy : verticalListSortingStrategy}
        >
          {layout === 'horizontal' ? (
            <div className="relative flex items-stretch gap-5 overflow-x-auto rounded-3xl border border-white/10 bg-black/30 p-6">
              <div className="pointer-events-none absolute top-1/2 right-8 left-8 h-1 -translate-y-1/2 bg-gradient-to-r from-sky-500/40 via-purple-500/50 to-red-500/40" />
              {cards.map((card, index) => (
                <div key={card.id} className="relative z-10 flex items-center">
                  <SortableTimelineCard
                    card={card}
                    index={index}
                    total={cards.length}
                    disabled={!isInProgress}
                    layout="horizontal"
                    onMoveStep={handleMoveStep}
                    onLockedClick={() => {
                      setLockedHint(true);
                      setTimeout(() => setLockedHint(false), 1800);
                    }}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="relative pl-6 sm:pl-10">
              {/* Animated vertical timeline spine */}
              <div className="pointer-events-none absolute top-4 bottom-4 left-2.5 w-1 rounded-full bg-gradient-to-b from-sky-400 via-purple-500 to-red-500 shadow-[0_0_16px_rgba(168,85,247,0.5)] sm:left-4" />

              <div className="space-y-3.5">
                {cards.map((card, index) => (
                  <div key={card.id} className="relative">
                    {/* Timeline node dot */}
                    <div
                      className={`absolute top-1/2 -left-5 h-3.5 w-3.5 -translate-y-1/2 rounded-full border-2 border-white transition-all sm:-left-7.5 ${
                        movedCardId === card.id
                          ? 'scale-150 bg-sky-400 shadow-[0_0_16px_rgba(56,189,248,0.9)]'
                          : 'bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.7)]'
                      }`}
                    />
                    <SortableTimelineCard
                      card={card}
                      index={index}
                      total={cards.length}
                      disabled={!isInProgress}
                      layout="vertical"
                      onMoveStep={handleMoveStep}
                      onLockedClick={() => {
                        setLockedHint(true);
                        setTimeout(() => setLockedHint(false), 1800);
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </SortableContext>

        <DragOverlay dropAnimation={{ duration: 220, easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)' }}>
          {activeDragCard ? <DragOverlayCard card={activeDragCard} layout={layout} /> : null}
        </DragOverlay>
      </DndContext>

      {/* Bottom Submit Bar during gameplay */}
      {isInProgress && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-purple-500/25 bg-[#0c0a1d]/90 p-5">
          <div className="flex items-center gap-2.5 text-xs text-slate-300 sm:text-sm">
            <Sparkles className="h-4 w-4 text-purple-400" />
            <span>
              Once submitted, your timeline is permanently locked and your official score is broadcast to the live
              leaderboard.
            </span>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmOpen(true)}
            className="font-display inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-red-600 px-7 py-3 text-xs font-extrabold tracking-widest text-white uppercase shadow-[0_0_28px_rgba(168,85,247,0.5)] transition hover:brightness-110"
          >
            <CheckCircle2 className="h-4 w-4" />
            Finalize &amp; Submit Timeline
          </button>
        </div>
      )}

      {/* Confirmation Modal */}
      <AnimatePresence>
        {confirmOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="glass-panel max-w-md rounded-2xl p-6 text-center"
            >
              <Sparkles className="mx-auto h-10 w-10 text-purple-400" />
              <h3 className="font-display mt-3 text-xl font-extrabold text-white">
                LOCK IN YOUR TIMELINE?
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                You cannot rearrange cards or submit a second attempt after locking in your multiverse order.
              </p>
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="font-hud rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-bold tracking-wider text-slate-300 uppercase hover:text-white"
                >
                  Keep Editing
                </button>
                <button
                  type="button"
                  onClick={() => handleFinalSubmit(false)}
                  className="font-display rounded-xl bg-gradient-to-r from-purple-600 to-red-600 px-6 py-2.5 text-xs font-extrabold tracking-widest text-white uppercase shadow-[0_0_24px_rgba(168,85,247,0.5)]"
                >
                  Lock &amp; Submit
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
