import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Product } from '../data/products';
import { ProductCard } from './ProductCard';

interface ProductCarouselProps {
  products: Product[];
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

function getCircularOffset(index: number, active: number, total: number): number {
  if (total <= 1) return 0;
  if (total <= 4) return index - active;
  let diff = index - active;
  const half = Math.floor(total / 2);
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
}

export const ProductCarousel: React.FC<ProductCarouselProps> = ({
  products,
  activeIndex,
  onChangeIndex,
  onSelectProduct,
  onQuickAdd,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const dragStartX = useRef<number | null>(null);
  const draggedDistance = useRef(0);
  const wheelLockRef = useRef(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1440
  );

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const total = products.length;
  const safeActive = total > 0 ? ((activeIndex % total) + total) % total : 0;
  const activeProduct = products[safeActive];

  const step = useCallback(
    (delta: number) => {
      if (total <= 1) return;
      if (total <= 4) {
        const next = Math.max(0, Math.min(total - 1, safeActive + delta));
        onChangeIndex(next);
        return;
      }
      onChangeIndex((safeActive + delta + total) % total);
    },
    [onChangeIndex, safeActive, total]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        step(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        step(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [step]);

  const handleWheel = (e: React.WheelEvent) => {
    const now = Date.now();
    if (now - wheelLockRef.current < 190) return;
    const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(dominant) < 18) return;
    wheelLockRef.current = now;
    step(dominant > 0 ? 1 : -1);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragStartX.current = e.clientX;
    draggedDistance.current = 0;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    draggedDistance.current = Math.abs(delta);
    setDragOffset(Math.max(-90, Math.min(90, delta * 0.45)));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    dragStartX.current = null;
    setDragOffset(0);
    if (Math.abs(delta) > 46) {
      step(delta < 0 ? 1 : -1);
    }
  };

  // Scale horizontal spread smoothly across mobile, tablet, and 1440px desktop
  const isMobile = viewportWidth < 640;
  const isTablet = viewportWidth >= 640 && viewportWidth < 1100;
  const cardWidth = isMobile ? 276 : isTablet ? 308 : 336;
  const cardHeight = isMobile ? 396 : isTablet ? 430 : 458;

  const spread = isMobile
    ? [0, 148, 250, 320]
    : isTablet
      ? [0, 206, 360, 480]
      : [0, 252, 448, 602];

  const scales = isMobile
    ? [1, 0.8, 0.64, 0.5]
    : [1, 0.84, 0.69, 0.55];

  const angles = [0, 17, 25, 31];
  const opacities = isMobile
    ? [1, 0.72, 0.34, 0]
    : [1, 0.96, 0.82, 0.52];

  if (!activeProduct) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[28px] glass-panel px-8 py-16 text-center">
        <p className="font-display text-xl font-semibold text-[#182415]">No products match your search</p>
        <p className="mt-1.5 text-sm text-[#182415]/60">
          Try clearing your search or choosing a different category.
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex w-full flex-col items-center">
      {/* Ultra-subtle frosted white refraction halo strictly behind the glass deck — zero bg visuals */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[340px] w-[min(92vw,960px)] -translate-x-1/2 -translate-y-[54%] rounded-full"
        style={{
          background:
            'radial-gradient(ellipse 68% 60% at 50% 50%, rgba(70,139,42,0.09) 0%, rgba(236,243,234,0.45) 42%, rgba(255,255,255,0) 76%)',
          filter: 'blur(36px)',
        }}
      />

      {/* 3D Perspective Carousel Stage matching the video layout */}
      <div
        ref={stageRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        style={{
          height: cardHeight + 56,
          perspective: '1400px',
          touchAction: 'pan-y',
        }}
        className="relative flex w-full cursor-grab items-center justify-center overflow-hidden active:cursor-grabbing"
      >
        {/* Left frosted arrow control */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            step(-1);
          }}
          disabled={total <= 4 && safeActive === 0}
          aria-label="Previous product"
          className="glass-panel absolute top-1/2 left-3 z-[60] flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-[#182415] transition-all duration-200 hover:scale-105 hover:text-[#2F6E1E] disabled:opacity-30 sm:left-6 md:h-12 md:w-12"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        {/* Right frosted arrow control */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            step(1);
          }}
          disabled={total <= 4 && safeActive === total - 1}
          aria-label="Next product"
          className="glass-panel absolute top-1/2 right-3 z-[60] flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-[#182415] transition-all duration-200 hover:scale-105 hover:text-[#2F6E1E] disabled:opacity-30 sm:right-6 md:h-12 md:w-12"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Overlapping 3D card stack */}
        <div
          className="relative flex h-full w-full items-center justify-center"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {products.map((product, index) => {
            const offset = getCircularOffset(index, safeActive, total);
            const absOffset = Math.abs(offset);
            if (absOffset > 3) return null;

            const sign = offset === 0 ? 0 : offset > 0 ? 1 : -1;
            const translateX = sign * spread[absOffset] + dragOffset * (offset === 0 ? 1 : 0.45);
            const scale = scales[absOffset];
            const rotateY = -sign * angles[absOffset];
            const translateZ = -absOffset * 90;
            const opacity = opacities[absOffset];
            const zIndex = 50 - absOffset * 10;
            const isCenter = offset === 0;

            return (
              <div
                key={product.id}
                style={{
                  width: cardWidth,
                  height: cardHeight,
                  transform: `translate3d(${translateX}px, 0px, ${translateZ}px) scale(${scale}) rotateY(${rotateY}deg)`,
                  opacity,
                  zIndex,
                  pointerEvents: opacity === 0 ? 'none' : 'auto',
                  filter: isCenter ? 'none' : `saturate(${Math.max(0.76, 1 - absOffset * 0.08)})`,
                  willChange: 'transform, opacity',
                }}
                className="carousel-item-motion absolute transition-[transform,opacity,filter] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              >
                <ProductCard
                  product={product}
                  isActive={isCenter}
                  className="h-full w-full cursor-pointer"
                  onClick={() => {
                    if (draggedDistance.current > 8) return;
                    if (isCenter) {
                      onSelectProduct(product);
                    } else {
                      onChangeIndex(index);
                    }
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Minimal frosted glass active product deck bar */}
      <div className="glass-panel mt-2 flex w-full max-w-[760px] flex-col gap-3 rounded-2xl px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="font-mono text-xs font-semibold text-[#2F6E1E] tabular-nums whitespace-nowrap">
            {String(safeActive + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
          <div className="h-4 w-px bg-[#182415]/12" aria-hidden="true" />
          <div className="min-w-0">
            <p className="truncate font-display text-[15px] font-semibold text-[#182415]">
              {activeProduct.name}
            </p>
            <p className="truncate text-xs text-[#182415]/60">
              {activeProduct.serving} · {activeProduct.calories} · {activeProduct.protein} protein
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onSelectProduct(activeProduct)}
            className="rounded-full border border-[#182415]/12 bg-white/75 px-4 py-2 text-xs font-semibold text-[#182415] transition-colors hover:bg-white hover:text-[#2F6E1E] whitespace-nowrap shrink-0"
          >
            View Details
          </button>
          <button
            type="button"
            onClick={() => onQuickAdd(activeProduct)}
            className="flex items-center gap-1.5 rounded-full bg-[#2F6E1E] px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-[#255A17] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add to Bag</span>
          </button>
        </div>
      </div>

      {/* Slim interactive position scrubber */}
      {total > 1 && (
        <div className="mt-4 flex w-full max-w-[360px] items-center gap-1 px-2" role="tablist" aria-label="Product position">
          {products.map((item, idx) => {
            const active = idx === safeActive;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Jump to ${item.name}`}
                onClick={() => onChangeIndex(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  active
                    ? 'flex-[3.2] bg-[#2F6E1E]'
                    : 'flex-1 bg-[#182415]/14 hover:bg-[#2F6E1E]/45'
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};
