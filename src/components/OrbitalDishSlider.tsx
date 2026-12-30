import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { Product } from '../data/products';
import { getProductMacros } from '../utils/nutrition';

export interface OrbitalDishSliderHandle {
  spinToProductId: (productId: string) => void;
}

interface OrbitalDishSliderProps {
  products: Product[];
  activeId: string;
  onActiveChange: (product: Product) => void;
  targetCalories?: number;
  variant?: 'hero' | 'editorial';
  className?: string;
}

const DIETARY_DOT_CLASS: Record<Product['dietary'], string> = {
  Veg: 'bg-[#2F6E1E]',
  Egg: 'bg-[#C48219]',
  'Non-Veg': 'bg-[#A63A2A]',
};

export const OrbitalDishSlider = React.forwardRef<OrbitalDishSliderHandle, OrbitalDishSliderProps>(
  (
    {
      products,
      activeId,
      onActiveChange,
      targetCalories,
      variant = 'hero',
      className = '',
    },
    ref
  ) => {
    const initialIndex = Math.max(
      0,
      products.findIndex((p) => p.id === activeId)
    );
    const orbitCount = products.length;

    const [isAutoSpin, setIsAutoSpin] = useState<boolean>(() =>
      typeof window !== 'undefined'
        ? !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : true
    );
    const [isDraggingOrbit, setIsDraggingOrbit] = useState(false);

    const orbitPosRef = useRef(initialIndex);
    const orbitVelRef = useRef(0);
    const orbitTargetRef = useRef<number | null>(null);
    const orbitDragRef = useRef({
      active: false,
      pointerId: -1,
      lastY: 0,
      lastX: 0,
      lastTs: 0,
      movedDist: 0,
    });
    const orbitHoverRef = useRef(false);
    const orbitAutoRef = useRef(isAutoSpin);
    const orbitItemRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const orbitDetailRefs = useRef<(HTMLDivElement | null)[]>([]);
    const orbitEllipseRef = useRef<SVGEllipseElement | null>(null);
    const dwellBarRef = useRef<HTMLDivElement | null>(null);
    const orbitHoldUntilRef = useRef<number>(0);
    const orbitSlideRef = useRef({
      active: false,
      from: initialIndex,
      to: initialIndex,
      startTs: 0,
    });
    const activeOrbitIndexRef = useRef(initialIndex);
    const onActiveChangeRef = useRef(onActiveChange);
    const productsRef = useRef(products);

    useEffect(() => {
      onActiveChangeRef.current = onActiveChange;
      productsRef.current = products;
    }, [onActiveChange, products]);

    useEffect(() => {
      orbitAutoRef.current = isAutoSpin;
      if (isAutoSpin && !orbitSlideRef.current.active) {
        orbitHoldUntilRef.current = performance.now() + 750;
      }
    }, [isAutoSpin]);

    const spinToProductId = (productId: string) => {
      const list = productsRef.current;
      const targetIdx = list.findIndex((p) => p.id === productId);
      if (targetIdx < 0) return;
      const count = list.length;
      const cur = orbitPosRef.current;
      const wrappedCur = ((cur % count) + count) % count;
      let delta = targetIdx - wrappedCur;
      if (delta > count / 2) delta -= count;
      if (delta < -count / 2) delta += count;
      orbitVelRef.current = 0;
      orbitSlideRef.current.active = false;
      orbitTargetRef.current = cur + delta;
      activeOrbitIndexRef.current = targetIdx;
      onActiveChangeRef.current(list[targetIdx]);
    };

    useImperativeHandle(ref, () => ({ spinToProductId }));

    // Continuous semicircular orbital physics: smooth glide + 0.75s dwell stop per dish
    useEffect(() => {
      let rafId = 0;
      let lastTs = performance.now();
      const STEP_DEG = 36;
      const HOLD_MS = 750;
      const SLIDE_MS = 580;
      orbitHoldUntilRef.current = lastTs + HOLD_MS;

      const easeInOutCubic = (t: number) =>
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      const tick = (now: number) => {
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        let holdFraction = 0;

        if (!orbitDragRef.current.active) {
          if (orbitTargetRef.current !== null) {
            orbitSlideRef.current.active = false;
            const diff = orbitTargetRef.current - orbitPosRef.current;
            orbitPosRef.current += diff * Math.min(1, dt * 8.5);
            if (Math.abs(diff) < 0.004) {
              orbitPosRef.current = orbitTargetRef.current;
              orbitTargetRef.current = null;
              orbitHoldUntilRef.current = now + HOLD_MS;
            }
          } else if (Math.abs(orbitVelRef.current) > 0.08) {
            orbitSlideRef.current.active = false;
            orbitPosRef.current += orbitVelRef.current * dt;
            orbitVelRef.current *= Math.pow(0.075, dt);
            if (Math.abs(orbitVelRef.current) <= 0.08) {
              orbitVelRef.current = 0;
              orbitTargetRef.current = Math.round(orbitPosRef.current);
            }
          } else if (orbitAutoRef.current && !orbitHoverRef.current) {
            const slide = orbitSlideRef.current;
            if (slide.active) {
              const t = Math.min(1, (now - slide.startTs) / SLIDE_MS);
              orbitPosRef.current = slide.from + (slide.to - slide.from) * easeInOutCubic(t);
              if (t >= 1) {
                orbitPosRef.current = slide.to;
                slide.active = false;
                orbitHoldUntilRef.current = now + HOLD_MS;
              }
            } else {
              const remaining = orbitHoldUntilRef.current - now;
              if (remaining <= 0) {
                const from = Math.round(orbitPosRef.current);
                orbitSlideRef.current = {
                  active: true,
                  from,
                  to: from + 1,
                  startTs: now,
                };
              } else {
                holdFraction = Math.max(0, Math.min(1, 1 - remaining / HOLD_MS));
              }
            }
          } else {
            orbitHoldUntilRef.current = Math.max(orbitHoldUntilRef.current, now + 180);
          }
        } else {
          orbitSlideRef.current.active = false;
          orbitHoldUntilRef.current = now + HOLD_MS;
        }

        if (dwellBarRef.current) {
          dwellBarRef.current.style.transform = `scaleX(${holdFraction.toFixed(3)})`;
        }

        const pos = orbitPosRef.current;
        const wrapped = ((pos % orbitCount) + orbitCount) % orbitCount;
        const nearestIdx = Math.round(wrapped) % orbitCount;

        if (nearestIdx !== activeOrbitIndexRef.current) {
          activeOrbitIndexRef.current = nearestIdx;
          onActiveChangeRef.current(productsRef.current[nearestIdx]);
        }

        const isNarrow = window.innerWidth < 640;
        const radiusY = isNarrow ? 156 : window.innerWidth < 1024 ? 195 : 230;
        const radiusX = isNarrow ? 92 : window.innerWidth < 1024 ? 132 : 168;

        if (orbitEllipseRef.current) {
          orbitEllipseRef.current.style.strokeDashoffset = `${(-pos * 64).toFixed(2)}`;
        }

        for (let i = 0; i < orbitCount; i++) {
          const el = orbitItemRefs.current[i];
          if (!el) continue;

          let offset = i - wrapped;
          if (offset > orbitCount / 2) offset -= orbitCount;
          if (offset < -orbitCount / 2) offset += orbitCount;

          const absOff = Math.abs(offset);
          if (absOff > 3.1) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
            continue;
          }

          const rad = (offset * STEP_DEG * Math.PI) / 180;
          const x = radiusX * (1 - Math.cos(rad));
          const y = radiusY * Math.sin(rad);

          const focus = Math.max(0, 1 - absOff / 3.05);
          const scale = 0.34 + 0.66 * Math.pow(focus, 1.55);
          const opacity =
            absOff > 2.2 ? Math.max(0, (3.1 - absOff) / 0.9) * 0.45 : 0.45 + 0.55 * focus;
          const zIndex = Math.round(40 - absOff * 10);

          el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
          el.style.opacity = opacity.toFixed(3);
          el.style.zIndex = String(zIndex);
          el.style.pointerEvents = opacity > 0.16 ? 'auto' : 'none';

          const detailEl = orbitDetailRefs.current[i];
          if (detailEl) {
            const showDetail = absOff > 0.38 && absOff < 2.15;
            const detailOpacity = showDetail
              ? Math.min(1, (absOff - 0.38) / 0.35) * Math.min(1, (2.15 - absOff) / 0.55)
              : 0;
            detailEl.style.opacity = detailOpacity.toFixed(3);
          }
        }

        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);
      return () => window.cancelAnimationFrame(rafId);
    }, [orbitCount]);

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      orbitTargetRef.current = null;
      orbitVelRef.current = 0;
      orbitDragRef.current = {
        active: true,
        pointerId: e.pointerId,
        lastY: e.clientY,
        lastX: e.clientX,
        lastTs: performance.now(),
        movedDist: 0,
      };
      setIsDraggingOrbit(true);
      e.currentTarget.setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = orbitDragRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId) return;
      const now = performance.now();
      const dt = Math.max(0.008, (now - drag.lastTs) / 1000);
      const dy = e.clientY - drag.lastY;
      const dx = e.clientX - drag.lastX;
      drag.movedDist += Math.hypot(dx, dy);

      const deltaItems = -dy / 145 - dx / 280;
      orbitPosRef.current += deltaItems;
      const instantVel = deltaItems / dt;
      orbitVelRef.current = orbitVelRef.current * 0.45 + instantVel * 0.55;

      drag.lastY = e.clientY;
      drag.lastX = e.clientX;
      drag.lastTs = now;
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = orbitDragRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId) return;
      drag.active = false;
      setIsDraggingOrbit(false);
      e.currentTarget.releasePointerCapture?.(e.pointerId);

      if (drag.movedDist < 10) {
        orbitVelRef.current = 0;
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const dishBtn = el?.closest<HTMLElement>('[data-orbit-product-id]');
        const tappedId = dishBtn?.dataset.orbitProductId;
        if (tappedId) {
          spinToProductId(tappedId);
        }
        return;
      }

      orbitVelRef.current = Math.max(-6, Math.min(6, orbitVelRef.current));
    };

    const activeProduct = products.find((p) => p.id === activeId) ?? products[0];
    const activeMacros = getProductMacros(activeProduct);
    const isEditorial = variant === 'editorial';

    return (
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerEnter={() => {
          orbitHoverRef.current = true;
        }}
        onPointerLeave={() => {
          orbitHoverRef.current = false;
        }}
        aria-label="Semicircular rotating menu table. Drag or tap any dish to spotlight."
        className={`relative z-10 flex select-none items-center justify-center touch-none ${
          isDraggingOrbit ? 'cursor-grabbing' : 'cursor-grab'
        } ${
          isEditorial
            ? 'h-[420px] w-full overflow-x-clip overflow-y-visible bg-transparent sm:h-[460px] lg:h-[500px]'
            : 'h-[340px] sm:h-[420px] lg:col-span-4 lg:-my-10 lg:h-[500px]'
        } ${className}`}
      >

        {/* Wobble-free SVG semicircular round-table track with smoothly gliding dashed markers */}
        <svg
          aria-hidden="true"
          viewBox="0 0 360 480"
          fill="none"
          className={`pointer-events-none absolute top-1/2 h-[324px] w-[196px] -translate-y-1/2 overflow-visible sm:h-[404px] sm:w-[276px] lg:h-[476px] lg:w-[350px] ${
            isEditorial
              ? 'left-[34%] sm:left-[38%] lg:left-[36%]'
              : 'left-[32%] sm:left-[30%] lg:left-[28%]'
          }`}
        >
          <ellipse
            cx="180"
            cy="240"
            rx="174"
            ry="232"
            stroke={isEditorial ? 'rgba(24,36,21,0.10)' : 'rgba(255,255,255,0.16)'}
            strokeWidth="1.2"
          />
          <ellipse
            ref={orbitEllipseRef}
            cx="180"
            cy="240"
            rx="174"
            ry="232"
            stroke={isEditorial ? 'rgba(47,110,30,0.42)' : 'rgba(138,212,105,0.55)'}
            strokeWidth="1.8"
            strokeDasharray="6 14"
            strokeLinecap="round"
          />
        </svg>

        {/* Subtle glowing spotlight halo behind the front-apex dish */}
        {!isEditorial && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-[32%] h-[230px] w-[230px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/20 blur-2xl sm:left-[30%] sm:h-[260px] sm:w-[260px] lg:left-[28%] lg:h-[290px] lg:w-[290px]"
          />
        )}

        {/* All 31 menu dishes gliding smoothly along the semicircular arc with floating details */}
        {products.map((item, idx) => {
          const isActive = item.id === activeProduct.id;
          const macros = getProductMacros(item);
          return (
            <button
              key={item.id}
              ref={(node) => {
                orbitItemRefs.current[idx] = node;
              }}
              data-orbit-product-id={item.id}
              type="button"
              onClick={() => {
                if (orbitDragRef.current.movedDist > 10) return;
                spinToProductId(item.id);
              }}
              aria-label={`Spotlight ${item.name}`}
              style={{
                opacity: idx === initialIndex ? 1 : 0,
              }}
              className={`absolute top-1/2 flex aspect-square w-[196px] items-center justify-center rounded-full bg-white p-2.5 will-change-transform sm:w-[228px] lg:w-[258px] ${
                isEditorial
                  ? 'left-[34%] sm:left-[38%] lg:left-[36%]'
                  : 'left-[32%] sm:left-[30%] lg:left-[28%]'
              } ${
                isEditorial
                  ? isActive
                    ? 'border-[4px] border-white shadow-[0_26px_54px_-18px_rgba(24,36,21,0.28),0_0_0_2px_rgba(47,110,30,0.45)]'
                    : 'border-[2px] border-white/90 shadow-[0_14px_30px_-14px_rgba(24,36,21,0.18)]'
                  : isActive
                    ? 'border-[5px] border-white shadow-[0_32px_70px_-18px_rgba(12,22,10,0.72),0_0_0_2px_rgba(138,212,105,0.75)]'
                    : 'border-[3px] border-white/80 shadow-[0_18px_38px_-14px_rgba(12,22,10,0.58)]'
              }`}
            >
              <img
                src={item.image}
                alt={item.name}
                draggable={false}
                className="pointer-events-none h-full w-full rounded-full object-contain"
              />
              {/* Compact live nutrient badge appearing right on plates curving in/out */}
              <div
                ref={(node) => {
                  orbitDetailRefs.current[idx] = node;
                }}
                style={{ opacity: 0 }}
                className="pointer-events-none absolute -bottom-5 left-1/2 z-10 w-[186px] -translate-x-1/2 rounded-xl border border-white/25 bg-[#182415]/92 px-2.5 py-1.5 text-center shadow-[0_10px_24px_-8px_rgba(0,0,0,0.7)] backdrop-blur-md"
              >
                <p className="truncate font-display text-[12px] font-bold leading-tight text-white">
                  {item.name}
                </p>
                <p className="mt-0.5 flex items-center justify-center gap-1.5 text-[10.5px] font-semibold text-white/75 tabular-nums">
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${DIETARY_DOT_CLASS[item.dietary]}`}
                  />
                  <span className="text-[#8AD469]">{macros.calories} kcal</span>
                  <span>·</span>
                  <span>{macros.protein}g P</span>
                </p>
              </div>
            </button>
          );
        })}

        {/* Floating info badge & play/pause control */}
        {isEditorial ? (
          <div className="pointer-events-auto absolute right-2 bottom-4 left-2 z-50 flex items-end justify-between gap-3 sm:right-4 sm:bottom-5 sm:left-4">
            <div className="relative min-w-0 max-w-[300px] overflow-hidden rounded-2xl border border-[#182415]/10 bg-white/82 px-4 py-3 text-[#182415] shadow-[0_14px_32px_-16px_rgba(24,36,21,0.22)] backdrop-blur-xl">
              <p className="truncate font-display text-[15px] font-bold leading-tight">
                {activeProduct.name}
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] font-semibold text-[#182415]/68 tabular-nums">
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${DIETARY_DOT_CLASS[activeProduct.dietary]}`}
                />
                <span className="text-[#2F6E1E]">{activeMacros.calories} kcal</span>
                <span>{activeMacros.protein}g P</span>
                <span>{activeMacros.carbs}g C</span>
                <span>{activeMacros.fiber}g Fiber</span>
              </p>
              <div
                ref={dwellBarRef}
                aria-hidden="true"
                style={{ transform: 'scaleX(0)' }}
                className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-[#2F6E1E]"
              />
            </div>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setIsAutoSpin((prev) => !prev);
              }}
              aria-label={isAutoSpin ? 'Pause round-table rotation' : 'Resume round-table rotation'}
              title={isAutoSpin ? 'Pause rotation' : 'Resume rotation'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#182415]/12 bg-white/86 text-[#182415] shadow-[0_10px_22px_-10px_rgba(24,36,21,0.25)] backdrop-blur-md transition-colors hover:border-[#2F6E1E] hover:text-[#2F6E1E]"
            >
              {isAutoSpin ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />
              )}
            </button>
          </div>
        ) : (
          <div className="pointer-events-auto absolute bottom-2 left-[32%] z-50 flex -translate-x-1/2 items-center gap-1.5 sm:bottom-3 sm:left-[30%] lg:bottom-8 lg:left-[28%]">
            <div className="relative overflow-hidden rounded-full border border-white/25 bg-[#182415]/92 px-3 py-1 text-[10.5px] font-semibold text-white shadow-lg backdrop-blur-md whitespace-nowrap">
              {targetCalories ? (
                <>
                  <span className="text-[#8AD469] tabular-nums">
                    {Math.round((activeMacros.calories / Math.max(1, targetCalories)) * 100)}%
                  </span>{' '}
                  goal · {activeProduct.serving}
                </>
              ) : (
                <>
                  <span className="text-[#8AD469] tabular-nums">{activeMacros.calories} kcal</span>{' '}
                  · {activeProduct.serving}
                </>
              )}
              <div
                ref={dwellBarRef}
                aria-hidden="true"
                style={{ transform: 'scaleX(0)' }}
                className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-[#8AD469]"
              />
            </div>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setIsAutoSpin((prev) => !prev);
              }}
              aria-label={isAutoSpin ? 'Pause round-table rotation' : 'Resume round-table rotation'}
              title={isAutoSpin ? 'Pause rotation' : 'Resume rotation'}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-[#182415]/92 text-white shadow-lg backdrop-blur-md transition-colors hover:border-[#8AD469] hover:text-[#8AD469]"
            >
              {isAutoSpin ? (
                <Pause className="h-3 w-3" />
              ) : (
                <Play className="h-3 w-3 translate-x-[0.5px]" />
              )}
            </button>
          </div>
        )}
      </div>
    );
  }
);

OrbitalDishSlider.displayName = 'OrbitalDishSlider';
