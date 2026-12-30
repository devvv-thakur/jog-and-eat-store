import React from 'react';
import { Product } from '../data/products';

interface NutrientDoodlesProps {
  product: Product;
  variant?: 'card' | 'compact' | 'detail';
}

/**
 * Hand-drawn botanical-ink doodle nutrient callouts overlaid around
 * the isolated white-background product photograph without obscuring the dish.
 */
export const NutrientDoodles: React.FC<NutrientDoodlesProps> = ({
  product,
  variant = 'card',
}) => {
  const isDetail = variant === 'detail';
  const isCompact = variant === 'compact';

  const labelSize = isDetail ? 'text-[22px]' : isCompact ? 'text-[14.5px]' : 'text-[16.5px]';
  const subSize = isDetail ? 'text-[14px]' : isCompact ? 'text-[10.5px]' : 'text-[11.5px]';
  const arrowStroke = isDetail ? 1.8 : 1.5;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden select-none"
    >
      {/* Top-Left Doodle: Energy / Calories with sketchy curved arrow */}
      <div
        className={`absolute ${
          isDetail ? 'top-4 left-5 -rotate-[7deg]' : isCompact ? 'top-1.5 left-2.5 -rotate-[6deg]' : 'top-2 left-3 -rotate-[7deg]'
        } flex flex-col items-start`}
      >
        <div className="relative flex flex-col leading-none">
          <span
            className={`font-[var(--font-doodle)] font-bold tracking-tight text-[#2F6E1E] ${labelSize}`}
            style={{ fontFamily: 'var(--font-doodle)' }}
          >
            {product.calories}
          </span>
          <span
            className={`-mt-0.5 font-semibold text-[#182415]/60 ${subSize}`}
            style={{ fontFamily: 'var(--font-doodle)' }}
          >
            energy
          </span>
          {/* Hand-drawn sketchy underline */}
          <svg
            viewBox="0 0 68 8"
            className={`${isDetail ? 'w-16' : 'w-11'} -mt-0.5 text-[#468B2A]/75`}
            fill="none"
          >
            <path
              d="M2 5.5C18 2.8 44 2.2 66 5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </div>
        {/* Curved doodle pointer toward dish */}
        <svg
          viewBox="0 0 42 28"
          className={`${isDetail ? 'h-8 w-12 translate-x-5' : 'h-5 w-8 translate-x-3'} -mt-0.5 text-[#2F6E1E]/65`}
          fill="none"
        >
          <path
            d="M4 3C10 14 21 21 36 22"
            stroke="currentColor"
            strokeWidth={arrowStroke}
            strokeLinecap="round"
            strokeDasharray="1 0"
          />
          <path
            d="M30 16.5L37 22.2L29.5 26"
            stroke="currentColor"
            strokeWidth={arrowStroke}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Top-Right Doodle: Protein with sketchy looped circle highlight */}
      <div
        className={`absolute ${
          isDetail ? 'top-4 right-5 rotate-[6deg]' : isCompact ? 'top-1.5 right-2.5 rotate-[5deg]' : 'top-2 right-3 rotate-[6deg]'
        } flex flex-col items-end`}
      >
        <div className="relative flex flex-col items-center px-2 py-0.5 leading-none">
          {/* Hand-drawn imperfect oval */}
          <svg
            viewBox="0 0 92 48"
            className="pointer-events-none absolute -inset-x-1 -inset-y-1 h-[calc(100%+8px)] w-[calc(100%+8px)] text-[#2F6E1E]/45"
            fill="none"
          >
            <path
              d="M14 9C32 2 76 3 86 19C92 31 74 44 45 45C17 45 4 36 6 22C8 12 22 7 34 8"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <span
            className={`font-bold tracking-tight text-[#182415] ${labelSize}`}
            style={{ fontFamily: 'var(--font-doodle)' }}
          >
            {product.protein}
          </span>
          <span
            className={`-mt-0.5 font-semibold text-[#2F6E1E] ${subSize}`}
            style={{ fontFamily: 'var(--font-doodle)' }}
          >
            protein
          </span>
        </div>
        <svg
          viewBox="0 0 38 26"
          className={`${isDetail ? 'h-7 w-10 -translate-x-5' : 'h-5 w-7 -translate-x-3'} mt-0.5 text-[#182415]/48`}
          fill="none"
        >
          <path
            d="M34 3C26 12 16 18 4 21"
            stroke="currentColor"
            strokeWidth={arrowStroke}
            strokeLinecap="round"
          />
          <path
            d="M10.5 16L3.2 21.2L11.5 24"
            stroke="currentColor"
            strokeWidth={arrowStroke}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Bottom-Left Doodle: Carbs */}
      <div
        className={`absolute ${
          isDetail ? 'bottom-4 left-5 rotate-[4deg]' : isCompact ? 'bottom-1 left-2.5 rotate-[3deg]' : 'bottom-1.5 left-3 rotate-[4deg]'
        } flex flex-col items-start leading-none`}
      >
        <div className="flex items-baseline gap-1">
          <span
            className={`font-bold text-[#182415]/88 ${isDetail ? 'text-[19px]' : isCompact ? 'text-[13.5px]' : 'text-[15px]'}`}
            style={{ fontFamily: 'var(--font-doodle)' }}
          >
            {product.carbs}
          </span>
          <span
            className={`font-semibold text-[#182415]/55 ${subSize}`}
            style={{ fontFamily: 'var(--font-doodle)' }}
          >
            carbs
          </span>
        </div>
        <svg
          viewBox="0 0 54 7"
          className={`${isDetail ? 'w-14' : 'w-10'} -mt-0.5 text-[#2F6E1E]/55`}
          fill="none"
        >
          <path
            d="M2 4.5C14 2 34 6 52 2.8"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Bottom-Right Doodle: Fiber */}
      <div
        className={`absolute ${
          isDetail ? 'bottom-4 right-5 -rotate-[5deg]' : isCompact ? 'bottom-1 right-2.5 -rotate-[4deg]' : 'bottom-1.5 right-3 -rotate-[5deg]'
        } flex flex-col items-end leading-none`}
      >
        <div className="flex items-baseline gap-1">
          <span
            className={`font-bold text-[#2F6E1E] ${isDetail ? 'text-[19px]' : isCompact ? 'text-[13.5px]' : 'text-[15px]'}`}
            style={{ fontFamily: 'var(--font-doodle)' }}
          >
            {product.fiber}
          </span>
          <span
            className={`font-semibold text-[#182415]/55 ${subSize}`}
            style={{ fontFamily: 'var(--font-doodle)' }}
          >
            fiber
          </span>
        </div>
        <svg
          viewBox="0 0 46 8"
          className={`${isDetail ? 'w-12' : 'w-9'} -mt-0.5 text-[#468B2A]/55`}
          fill="none"
        >
          <path
            d="M2 3.5C14 6.2 31 1.8 44 4.8"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
};
