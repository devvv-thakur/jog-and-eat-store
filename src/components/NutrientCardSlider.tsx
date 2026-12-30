import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { Product } from '../data/products';
import { getProductMacros } from '../utils/nutrition';

interface LoggedMealLite {
  product: Product;
  servings: number;
}

interface NutrientCardSliderProps {
  products: Product[];
  targetCalories: number;
  loggedMeals: LoggedMealLite[];
  onLogMeal: (product: Product) => void;
  onSpotlight: (product: Product) => void;
  onAddToBag: (product: Product, quantity?: number) => void;
}

const DIETARY_DOT_CLASS: Record<Product['dietary'], string> = {
  Veg: 'bg-[#2F6E1E]',
  Egg: 'bg-[#C48219]',
  'Non-Veg': 'bg-[#A63A2A]',
};

/** Wrap signed offset into [-count/2, count/2] for seamless circular card sliding */
function getWrappedOffset(index: number, activeIndex: number, count: number): number {
  if (count <= 1) return 0;
  let diff = index - activeIndex;
  const half = count / 2;
  while (diff > half) diff -= count;
  while (diff < -half) diff += count;
  return diff;
}

export const NutrientCardSlider: React.FC<NutrientCardSliderProps> = ({
  products,
  targetCalories,
  loggedMeals,
  onLogMeal,
  onSpotlight,
  onAddToBag,
}) => {
  const count = products.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [viewportWidth, setViewportWidth] = useState<number>(
    typeof window !== 'undefined' ? window.innerWidth : 1200
  );

  const stageRef = useRef<HTMLDivElement>(null);
  const pointerStartX = useRef(0);
  const pointerMoved = useRef(0);
  const activePointerId = useRef<number | null>(null);
  const prefersReducedMotion = useRef(false);

  // Track reduced motion preference
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    prefersReducedMotion.current = mq.matches;
    if (mq.matches) setIsPlaying(false);
    const listener = (e: MediaQueryListEvent) => {
      prefersReducedMotion.current = e.matches;
      if (e.matches) setIsPlaying(false);
    };
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  // Measure stage width so card spacing scales smoothly across mobile, tablet, desktop
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => setViewportWidth(el.clientWidth || window.innerWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Reset active card when filter/search/sort changes
  useEffect(() => {
    setActiveIndex(0);
    setDragOffsetPx(0);
  }, [products]);

  const safeIndex = count > 0 ? ((activeIndex % count) + count) % count : 0;

  const stepBy = useCallback(
    (delta: number) => {
      if (count <= 1) return;
      setActiveIndex((prev) => (((prev + delta) % count) + count) % count);
    },
    [count]
  );

  // Gentle auto-slide loop when not hovering or dragging
  useEffect(() => {
    if (!isPlaying || isHovered || isDragging || count <= 1 || prefersReducedMotion.current) {
      return;
    }
    const id = window.setInterval(() => {
      stepBy(1);
    }, 3200);
    return () => window.clearInterval(id);
  }, [isPlaying, isHovered, isDragging, count, stepBy]);

  // Pointer drag / swipe handling with smooth real-time offset
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow interactive buttons inside cards to fire normally without starting a drag
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;

    activePointerId.current = e.pointerId;
    pointerStartX.current = e.clientX;
    pointerMoved.current = 0;
    setIsDragging(true);
    setDragOffsetPx(0);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || activePointerId.current !== e.pointerId) return;
    const dx = e.clientX - pointerStartX.current;
    pointerMoved.current = Math.abs(dx);
    setDragOffsetPx(dx);
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    const dx = dragOffsetPx;
    const moved = pointerMoved.current;

    setIsDragging(false);
    setDragOffsetPx(0);
    activePointerId.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (moved > 52) {
      stepBy(dx < 0 ? 1 : -1);
      return;
    }

    // Tap on a side peeking card slides it straight to center
    if (moved < 8) {
      const hit = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest('[data-slide-index]') as HTMLElement | null;
      if (hit?.dataset.slideIndex !== undefined) {
        const clickedIdx = Number(hit.dataset.slideIndex);
        if (!Number.isNaN(clickedIdx) && clickedIdx !== safeIndex) {
          setActiveIndex(clickedIdx);
        }
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepBy(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepBy(-1);
    }
  };

  if (count === 0) {
    return (
      <div className="mt-5 flex h-[280px] flex-col items-center justify-center rounded-[24px] border border-dashed border-[#182415]/15 bg-white/75 px-6 text-center">
        <p className="font-display text-lg font-bold text-[#182415]">No matching menu items</p>
        <p className="mt-1 text-xs text-[#182415]/60">
          Try clearing your search or choosing a different category or diet filter.
        </p>
      </div>
    );
  }

  // Responsive spacing geometry so larger cards show all details & buttons with crisp peeking sides
  const isCompact = viewportWidth < 640;
  const isTablet = viewportWidth >= 640 && viewportWidth < 1024;
  const cardWidth = isCompact ? Math.min(344, viewportWidth - 28) : isTablet ? 416 : 454;
  const stepSpacing = isCompact ? cardWidth * 0.92 : isTablet ? 332 : 386;
  const dragShiftRatio = Math.max(-1.15, Math.min(1.15, dragOffsetPx / stepSpacing));

  const activeProduct = products[safeIndex];
  const progressPct = count > 1 ? ((safeIndex + 1) / count) * 100 : 100;

  return (
    <div
      className="mt-4"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Unified Sliding Card Stage */}
      <div
        ref={stageRef}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Menu nutrient card slider"
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className={`relative mx-auto h-[476px] w-full overflow-hidden rounded-[26px] border border-[#182415]/8 bg-gradient-to-b from-[#EDF3EB]/80 via-[#F8FAF7] to-[#E6EFE2]/70 outline-none select-none focus-visible:ring-2 focus-visible:ring-[#2F6E1E]/45 sm:h-[468px] lg:h-[476px] ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{ touchAction: 'pan-y' }}
      >
        {/* Soft left & right edge fades so peeking deck vanishes seamlessly */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-30 w-8 bg-gradient-to-r from-[#F6F9F5] to-transparent sm:w-20" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-30 w-8 bg-gradient-to-l from-[#F6F9F5] to-transparent sm:w-20" />

        {/* Subtle circular halo behind active centered card */}
        <div className="pointer-events-none absolute top-1/2 left-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#2F6E1E]/10 bg-white/45 blur-[1px]" />

        {/* Sliding Card Deck */}
        {products.map((product, index) => {
          const baseOffset = getWrappedOffset(index, safeIndex, count);
          const effectiveOffset = baseOffset + dragShiftRatio;
          const absOff = Math.abs(effectiveOffset);

          // Render only nearby cards for silky 60fps performance
          if (absOff > 3.2) return null;

          const isActive = index === safeIndex && !isDragging;
          const m = getProductMacros(product);
          const pctOfDaily = Math.round((m.calories / Math.max(1, targetCalories)) * 100);
          const loggedEntry = loggedMeals.find((l) => l.product.id === product.id);

          // Layered card-deck depth curve
          const tx =
            effectiveOffset * stepSpacing -
            Math.sign(effectiveOffset) * Math.max(0, absOff - 1) * (isCompact ? 26 : 44);
          const scale = Math.max(0.76, 1 - absOff * 0.115);
          const opacity = Math.max(0, 1 - Math.max(0, absOff - 0.15) * 0.34);
          const rotateY = Math.max(-10, Math.min(10, -effectiveOffset * 4.5));
          const zIndex = 20 - Math.round(absOff * 5);

          return (
            <article
              key={product.id}
              data-slide-index={index}
              aria-hidden={Math.abs(baseOffset) > 0}
              className={`absolute top-1/2 left-1/2 flex h-[430px] flex-col overflow-hidden rounded-[24px] border bg-white sm:h-[422px] lg:h-[428px] ${
                Math.abs(baseOffset) === 0
                  ? 'border-[#2F6E1E]/30 shadow-[0_28px_56px_-22px_rgba(24,36,21,0.34)]'
                  : 'border-[#182415]/10 shadow-[0_14px_30px_-20px_rgba(24,36,21,0.2)]'
              }`}
              style={{
                width: `${cardWidth}px`,
                transform: `translate(-50%, -50%) translate3d(${tx}px, 0, 0) scale(${scale}) perspective(900px) rotateY(${rotateY}deg)`,
                opacity,
                zIndex,
                transition: isDragging
                  ? 'none'
                  : 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease, box-shadow 360ms ease',
                willChange: 'transform, opacity',
              }}
            >
              {/* Split-tone top header echoing the hero card */}
              <div className="relative flex items-center justify-between gap-4 border-b border-[#182415]/6 bg-gradient-to-r from-[#EEF4EC] via-[#F7FAF6] to-[#182415] px-5 py-4">
                <div className="min-w-0 flex-1 pr-1">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#2F6E1E]">
                    <span className="tabular-nums">{product.orderNumber}</span>
                    <span className="text-[#182415]/25">·</span>
                    <span className="inline-flex items-center gap-1 text-[#182415]/75">
                      <span
                        className={`h-2 w-2 rounded-full ${DIETARY_DOT_CLASS[product.dietary]}`}
                      />
                      {product.dietary}
                    </span>
                  </div>
                  <h3 className="mt-1 line-clamp-2 font-display text-[19px] font-bold leading-tight text-[#182415] sm:text-[21px]">
                    {product.name}
                  </h3>
                  <p className="mt-1 truncate text-[11.5px] font-medium text-[#182415]/62">
                    {product.category} · {product.serving}
                  </p>
                </div>
                <div className="h-[86px] w-[86px] shrink-0 overflow-hidden rounded-full border-2 border-white bg-white p-1 shadow-[0_12px_24px_-8px_rgba(0,0,0,0.45)] sm:h-[96px] sm:w-[96px]">
                  <img
                    src={product.image}
                    alt={product.name}
                    draggable={false}
                    className={`h-full w-full rounded-full object-contain transition-transform duration-500 ${
                      isActive ? 'scale-[1.03]' : 'scale-100'
                    }`}
                  />
                </div>
              </div>

              {/* Body */}
              <div className="flex flex-1 flex-col p-5">
                <p className="line-clamp-2 text-[13px] leading-relaxed text-[#182415]/74">
                  {product.description}
                </p>

                {/* 5-metric clean nutrient grid */}
                <div className="mt-4 grid grid-cols-5 gap-1.5 rounded-xl bg-[#F4F8F2] p-2.5 text-center">
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.06em] text-[#182415]/50">
                      Kcal
                    </p>
                    <p className="mt-0.5 font-display text-[13px] font-bold text-[#182415] tabular-nums">
                      {m.calories}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.06em] text-[#182415]/50">
                      Prot
                    </p>
                    <p className="mt-0.5 font-display text-[13px] font-bold text-[#2F6E1E] tabular-nums">
                      {m.protein}g
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.06em] text-[#182415]/50">
                      Carb
                    </p>
                    <p className="mt-0.5 font-display text-[13px] font-bold text-[#182415] tabular-nums">
                      {m.carbs}g
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.06em] text-[#182415]/50">
                      Fiber
                    </p>
                    <p className="mt-0.5 font-display text-[13px] font-bold text-[#182415] tabular-nums">
                      {m.fiber}g
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.06em] text-[#182415]/50">
                      Fat*
                    </p>
                    <p className="mt-0.5 font-display text-[13px] font-bold text-[#182415]/80 tabular-nums">
                      {m.estimatedFat}g
                    </p>
                  </div>
                </div>

                {/* Daily calorie share bar */}
                <div className="mt-2.5">
                  <div className="flex items-center justify-between text-[10.5px] font-medium text-[#182415]/60 tabular-nums">
                    <span>Daily calorie share</span>
                    <span className="font-bold text-[#2F6E1E]">{pctOfDaily}%</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#182415]/8">
                    <div
                      style={{ width: `${Math.min(100, pctOfDaily)}%` }}
                      className="h-full rounded-full bg-[#2F6E1E] transition-all duration-300"
                    />
                  </div>
                </div>

                {/* Highlights */}
                <div className="mt-2 flex flex-wrap gap-x-2 text-[10.5px] text-[#182415]/60">
                  {product.highlights.slice(0, 2).map((h) => (
                    <span key={h} className="truncate">
                      · {h}
                    </span>
                  ))}
                </div>

                {/* Actions */}
                <div
                  className={`mt-auto flex items-center gap-2.5 pt-4 ${
                    Math.abs(baseOffset) !== 0 ? 'pointer-events-none opacity-80' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onLogMeal(product)}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[12.5px] font-semibold transition-colors whitespace-nowrap ${
                      loggedEntry
                        ? 'bg-[#EEF5EB] text-[#2F6E1E] ring-1 ring-[#2F6E1E]/35'
                        : 'bg-[#182415] text-white hover:bg-[#2F6E1E]'
                    }`}
                  >
                    <Plus className="h-4 w-4 shrink-0" />
                    <span>{loggedEntry ? `Logged (${loggedEntry.servings})` : 'Log Meal'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSpotlight(product)}
                    className="rounded-full border border-[#182415]/16 px-4 py-2.5 text-[12.5px] font-semibold text-[#182415]/80 transition-colors hover:border-[#2F6E1E] hover:text-[#2F6E1E] whitespace-nowrap"
                  >
                    Spotlight
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddToBag(product, 1)}
                    aria-label={`Add ${product.name} to bag`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#182415]/16 text-[#182415]/80 transition-colors hover:border-[#2F6E1E] hover:bg-[#2F6E1E] hover:text-white"
                  >
                    <ShoppingBag className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}

        {/* Floating Prev / Next Arrows */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => stepBy(-1)}
              aria-label="Previous dish card"
              className="absolute top-1/2 left-3 z-40 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#182415]/12 bg-white/90 text-[#182415] shadow-[0_10px_24px_-10px_rgba(24,36,21,0.35)] backdrop-blur-sm transition-all hover:scale-105 hover:border-[#2F6E1E] hover:bg-[#182415] hover:text-white sm:left-4"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => stepBy(1)}
              aria-label="Next dish card"
              className="absolute top-1/2 right-3 z-40 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#182415]/12 bg-white/90 text-[#182415] shadow-[0_10px_24px_-10px_rgba(24,36,21,0.35)] backdrop-blur-sm transition-all hover:scale-105 hover:border-[#2F6E1E] hover:bg-[#182415] hover:text-white sm:right-4"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Compact Scrub Controls & Progress Bar */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2.5 text-xs">
          <span className="font-display text-sm font-extrabold text-[#182415] tabular-nums">
            {String(safeIndex + 1).padStart(2, '0')}
            <span className="font-semibold text-[#182415]/40">
              {' '}
              / {String(count).padStart(2, '0')}
            </span>
          </span>
          <span className="hidden text-[#182415]/25 sm:inline">·</span>
          <span className="hidden max-w-[240px] truncate font-semibold text-[#182415]/75 sm:inline">
            {activeProduct.name}
          </span>
        </div>

        {/* Interactive Scrubber Range */}
        {count > 1 && (
          <div className="relative flex flex-1 items-center max-w-[420px]">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#182415]/10">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full rounded-full bg-[#2F6E1E] transition-all duration-300"
              />
            </div>
            <input
              type="range"
              min={0}
              max={count - 1}
              value={safeIndex}
              onChange={(e) => setActiveIndex(Number(e.target.value))}
              aria-label="Slide to menu item"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>
        )}

        <div className="flex items-center gap-2">
          <span className="hidden text-[11px] font-medium text-[#182415]/50 md:inline">
            Drag or click side cards
          </span>
          {count > 1 && (
            <button
              type="button"
              onClick={() => setIsPlaying((prev) => !prev)}
              aria-label={isPlaying ? 'Pause auto slide' : 'Resume auto slide'}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#182415]/12 bg-white px-3 text-[11px] font-semibold text-[#182415]/75 transition-colors hover:border-[#2F6E1E] hover:text-[#2F6E1E]"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3 w-3" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" />
                  <span>Auto</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Compact scrollable thumbnail jump strip so all items stay reachable in one place */}
      {count > 1 && (
        <div className="slim-scroll mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
          {products.map((p, idx) => {
            const selected = idx === safeIndex;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                title={p.name}
                aria-label={`Jump to ${p.name}`}
                className={`group flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-1 text-[10.5px] font-semibold transition-all ${
                  selected
                    ? 'border-[#182415] bg-[#182415] text-white shadow-sm'
                    : 'border-[#182415]/10 bg-white/90 text-[#182415]/70 hover:border-[#2F6E1E]/45 hover:text-[#182415]'
                }`}
              >
                <img
                  src={p.image}
                  alt=""
                  className="h-5 w-5 rounded-full bg-white object-contain p-[1px]"
                />
                <span className="tabular-nums">{p.orderNumber}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
