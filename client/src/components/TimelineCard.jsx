import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Film,
  Tv,
  GripVertical,
  Lock,
  Sparkles,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  XCircle,
  Move
} from 'lucide-react';

function PosterArtwork({ card }) {
  const accent = card.accent_color || '#a855f7';
  if (card.poster_url) {
    return (
      <img
        src={card.poster_url}
        alt={card.title}
        className="h-full w-full object-cover"
        loading="lazy"
      />
    );
  }

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-2"
      style={{
        background: `radial-gradient(circle at 30% 25%, ${accent}55, rgba(10,12,24,0.95) 75%)`
      }}
    >
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage: `linear-gradient(135deg, ${accent}44 25%, transparent 25%, transparent 50%, ${accent}44 50%, ${accent}44 75%, transparent 75%, transparent)`,
          backgroundSize: '14px 14px'
        }}
      />
      <div
        className="relative z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/50 shadow-lg"
        style={{ boxShadow: `0 0 18px ${accent}77` }}
      >
        {card.category === 'Series' ? (
          <Tv className="h-4 w-4 text-sky-200" />
        ) : (
          <Film className="h-4 w-4 text-purple-200" />
        )}
      </div>
      <span className="font-display relative z-10 mt-1.5 text-[9px] font-bold tracking-widest text-white/80 uppercase">
        {card.code_tag || 'MCU'}
      </span>
    </div>
  );
}

export function StaticTimelineCard({
  card,
  index,
  total,
  revealedReleaseDate = null,
  status = null, // 'correct' | 'incorrect' | null
  pointsEarned = null,
  expectedLabel = null
}) {
  const accent = card.accent_color || '#a855f7';
  const borderClass =
    status === 'correct'
      ? 'border-emerald-400/60 shadow-[0_0_25px_rgba(16,185,129,0.28)]'
      : status === 'incorrect'
        ? 'border-red-500/60 shadow-[0_0_25px_rgba(239,68,68,0.25)]'
        : 'border-white/15';

  return (
    <div className={`metallic-card relative overflow-hidden rounded-2xl border p-3.5 transition ${borderClass}`}>
      <div
        className="pointer-events-none absolute top-0 left-0 h-1 w-full"
        style={{ background: `linear-gradient(90deg, ${accent}, #38bdf8)` }}
      />
      <div className="flex items-center gap-3.5">
        <div className="flex flex-col items-center">
          <span className="font-display text-xs font-extrabold text-purple-300">
            #{String(index + 1).padStart(2, '0')}
          </span>
          {index === 0 && (
            <span className="font-hud text-[9px] font-bold tracking-wider text-sky-400 uppercase">OLDEST</span>
          )}
          {total && index === total - 1 && (
            <span className="font-hud text-[9px] font-bold tracking-wider text-red-400 uppercase">NEWEST</span>
          )}
        </div>

        <div className="h-16 w-12 shrink-0 overflow-hidden rounded-xl border border-white/15">
          <PosterArtwork card={card} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`font-hud inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
                card.category === 'Series'
                  ? 'border border-sky-400/30 bg-sky-500/20 text-sky-300'
                  : 'border border-purple-400/30 bg-purple-500/20 text-purple-300'
              }`}
            >
              {card.category === 'Series' ? <Tv className="h-2.5 w-2.5" /> : <Film className="h-2.5 w-2.5" />}
              {card.category}
            </span>
            <span className="font-hud rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
              {card.saga}
            </span>
            {card.is_tiebreaker && (
              <span className="font-hud inline-flex items-center gap-0.5 rounded-md border border-pink-400/40 bg-pink-500/15 px-1.5 py-0.5 text-[10px] font-bold text-pink-300">
                <Sparkles className="h-2.5 w-2.5" /> TIE-BREAKER
              </span>
            )}
          </div>

          <h4 className="mt-1 truncate text-sm font-bold text-white sm:text-base">{card.title}</h4>

          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            {revealedReleaseDate ? (
              <span className="font-hud font-semibold text-sky-300">
                Released: {revealedReleaseDate}
              </span>
            ) : (
              <span className="font-hud inline-flex items-center gap-1 text-slate-400">
                <Lock className="h-3 w-3 text-amber-400" /> Release Year Sealed
              </span>
            )}
            {expectedLabel && <span className="text-xs text-red-300">{expectedLabel}</span>}
          </div>
        </div>

        {status && (
          <div className="flex flex-col items-end gap-1">
            {status === 'correct' ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            ) : (
              <XCircle className="h-5 w-5 text-red-400" />
            )}
            {pointsEarned !== null && (
              <span
                className={`font-display text-xs font-bold ${
                  pointsEarned > 0 ? 'text-emerald-300' : 'text-red-400'
                }`}
              >
                +{pointsEarned}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function DragOverlayCard({ card, layout = 'vertical' }) {
  if (!card) return null;
  const accent = card.accent_color || '#a855f7';

  return (
    <div
      className={`metallic-card relative cursor-grabbing select-none overflow-hidden rounded-2xl border-2 border-sky-400 shadow-[0_20px_60px_rgba(56,189,248,0.55)] ring-4 ring-purple-500/35 ${
        layout === 'horizontal' ? 'w-64 p-4 rotate-2 scale-105' : 'w-full max-w-4xl p-4 -rotate-1 scale-[1.03]'
      }`}
    >
      <div
        className="pointer-events-none absolute top-0 left-0 h-1.5 w-full"
        style={{ background: `linear-gradient(90deg, ${accent}, #38bdf8, #ef4444)` }}
      />
      <div className={layout === 'horizontal' ? 'flex flex-col gap-3' : 'flex items-center gap-4'}>
        <div className="flex items-center gap-1.5 rounded-xl border border-sky-400/60 bg-sky-500/20 px-2.5 py-2 text-sky-200">
          <Move className="h-4 w-4" />
          <span className="font-hud text-[11px] font-bold tracking-wider uppercase">DRAGGING</span>
        </div>

        <div
          className={`shrink-0 overflow-hidden rounded-xl border border-white/25 ${
            layout === 'horizontal' ? 'h-24 w-full' : 'h-16 w-12'
          }`}
        >
          <PosterArtwork card={card} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="font-hud text-[11px] font-bold tracking-wider text-sky-300 uppercase">
            {card.category} &bull; {card.saga}
          </div>
          <h3 className="truncate text-base font-extrabold text-white">{card.title}</h3>
        </div>
      </div>
    </div>
  );
}

export default function SortableTimelineCard({
  card,
  index,
  total,
  disabled = false,
  layout = 'vertical',
  onMoveStep,
  onLockedClick
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: card.id, disabled });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  };

  const accent = card.accent_color || '#a855f7';

  // When dragging, leave a glowing dashed drop-zone slot in place
  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className={`flex items-center justify-center rounded-2xl border-2 border-dashed border-sky-400/75 bg-sky-500/10 shadow-[inset_0_0_24px_rgba(56,189,248,0.25)] ${
          layout === 'horizontal' ? 'h-56 w-64 shrink-0 p-4' : 'h-24 w-full p-4'
        }`}
      >
        <span className="font-display text-xs font-bold tracking-widest text-sky-300 uppercase">
          DROP INTO SLOT #{String(index + 1).padStart(2, '0')}
        </span>
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={() => {
        if (disabled) onLockedClick?.();
      }}
      className={`metallic-card group relative select-none overflow-hidden rounded-2xl border transition-all duration-200 ${
        disabled
          ? 'border-white/10 opacity-90'
          : 'border-white/20 hover:-translate-y-0.5 hover:border-purple-400/70'
      } ${layout === 'horizontal' ? 'w-64 shrink-0 p-4' : 'w-full p-3.5 sm:p-4'}`}
    >
      {/* Top energy bar */}
      <div
        className="pointer-events-none absolute top-0 left-0 h-1 w-full opacity-90"
        style={{ background: `linear-gradient(90deg, ${accent}, #38bdf8, #ef4444)` }}
      />

      <div className={layout === 'horizontal' ? 'flex flex-col gap-3' : 'flex items-center gap-3 sm:gap-4'}>
        {/* Dedicated Drag Handle + Slot Number */}
        <div className={layout === 'horizontal' ? 'flex items-center justify-between' : 'flex items-center gap-2'}>
          <div
            {...(!disabled ? attributes : {})}
            {...(!disabled ? listeners : {})}
            aria-label={`Drag ${card.title}`}
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2.5 transition ${
              disabled
                ? 'cursor-not-allowed border-white/10 bg-white/5 text-slate-400 opacity-60'
                : 'cursor-grab touch-none border-purple-400/35 bg-purple-500/15 text-purple-200 hover:border-sky-400 hover:bg-sky-500/20 hover:text-white active:cursor-grabbing'
            }`}
          >
            <GripVertical className="h-4 w-4" />
            <div className="text-left leading-none">
              <div className="font-hud text-[9px] font-bold tracking-widest text-slate-300 uppercase">SLOT</div>
              <div className="font-display text-xs font-extrabold text-white">
                {String(index + 1).padStart(2, '0')}
              </div>
            </div>
          </div>

          {layout === 'horizontal' && (
            <div className="flex items-center gap-1">
              {index === 0 && (
                <span className="font-hud rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                  OLDEST
                </span>
              )}
              {index === total - 1 && (
                <span className="font-hud rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold text-red-300">
                  NEWEST
                </span>
              )}
            </div>
          )}
        </div>

        {/* Poster + Metadata (entire card body is also draggable!) */}
        <div
          {...(!disabled ? attributes : {})}
          {...(!disabled ? listeners : {})}
          className={`flex min-w-0 flex-1 items-center gap-3 ${
            disabled ? '' : 'cursor-grab touch-none active:cursor-grabbing'
          } ${layout === 'horizontal' ? 'flex-col items-start' : ''}`}
        >
          <div
            className={`shrink-0 overflow-hidden rounded-xl border border-white/15 shadow-inner ${
              layout === 'horizontal' ? 'h-28 w-full' : 'h-16 w-12 sm:h-18 sm:w-14'
            }`}
          >
            <PosterArtwork card={card} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`font-hud inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${
                  card.category === 'Series'
                    ? 'border border-sky-400/35 bg-sky-500/20 text-sky-300'
                    : 'border border-purple-400/35 bg-purple-500/20 text-purple-300'
                }`}
              >
                {card.category === 'Series' ? <Tv className="h-2.5 w-2.5" /> : <Film className="h-2.5 w-2.5" />}
                {card.category}
              </span>

              <span className="font-hud rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                {card.saga}
              </span>

              {card.is_tiebreaker && (
                <span className="font-hud inline-flex items-center gap-0.5 rounded-md border border-pink-400/40 bg-pink-500/15 px-1.5 py-0.5 text-[10px] font-bold text-pink-300">
                  <Sparkles className="h-2.5 w-2.5" /> +10 TIE-BREAKER
                </span>
              )}

              {!disabled && (
                <span className="font-hud ml-auto hidden items-center gap-1 rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300/80 opacity-0 transition group-hover:opacity-100 sm:inline-flex">
                  <Move className="h-2.5 w-2.5" /> Drag to move
                </span>
              )}
            </div>

            <h3 className="mt-1 line-clamp-2 text-sm font-bold text-white group-hover:text-purple-100 sm:text-base">
              {card.title}
            </h3>

            <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
              <span className="font-hud inline-flex items-center gap-1 text-[11px] font-semibold tracking-wider text-amber-300/90 uppercase">
                <Lock className="h-3 w-3" /> Release Date Hidden
              </span>
              {layout === 'vertical' && index === 0 && (
                <span className="font-hud rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                  OLDEST SLOT
                </span>
              )}
              {layout === 'vertical' && index === total - 1 && (
                <span className="font-hud rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-bold text-red-300">
                  NEWEST SLOT
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Accessible nudge buttons for fast mobile/keyboard swaps */}
        {!disabled && onMoveStep && (
          <div className={layout === 'horizontal' ? 'flex justify-between gap-2 pt-1' : 'flex flex-col gap-1'}>
            <button
              type="button"
              disabled={index === 0}
              onClick={() => onMoveStep(index, index - 1)}
              title="Move Earlier"
              className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:border-sky-400/50 hover:text-white disabled:opacity-25"
            >
              <ArrowUp className={`h-3.5 w-3.5 ${layout === 'horizontal' ? '-rotate-90' : ''}`} />
            </button>
            <button
              type="button"
              disabled={index === total - 1}
              onClick={() => onMoveStep(index, index + 1)}
              title="Move Later"
              className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:border-purple-400/50 hover:text-white disabled:opacity-25"
            >
              <ArrowDown className={`h-3.5 w-3.5 ${layout === 'horizontal' ? '-rotate-90' : ''}`} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
