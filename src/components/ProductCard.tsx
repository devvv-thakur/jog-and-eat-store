import React, { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { Product } from '../data/products';
import { NutrientDoodles } from './NutrientDoodles';

interface ProductCardProps {
  product: Product;
  isActive?: boolean;
  compact?: boolean;
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isActive = false,
  compact = false,
  onClick,
  className = '',
  style,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
      aria-label={`${product.name} — ${product.category}`}
      style={style}
      className={`group relative flex flex-col overflow-hidden rounded-[26px] select-none outline-none focus-visible:ring-2 focus-visible:ring-[#2F6E1E]/60 focus-visible:ring-offset-2 ${
        isActive ? 'glass-card-active' : 'glass-card'
      } ${className}`}
    >
      {/* Top diagonal glass specular sheen */}
      <div
        aria-hidden="true"
        className="glass-specular pointer-events-none absolute inset-0 z-20 rounded-[26px]"
      />

      {/* Inner clean frosted top header matching video layout */}
      <div
        className={`relative z-10 flex items-center justify-center text-center ${
          compact ? 'min-h-[62px] px-4 pt-4 pb-1' : 'min-h-[82px] px-5 pt-5 pb-2'
        }`}
      >
        <h3
          className={`font-display font-bold leading-[1.16] tracking-[-0.015em] text-[#2F6E1E] [text-wrap:balance] ${
            compact ? 'text-[17px]' : 'text-[21px]'
          }`}
        >
          {product.headerTitle}
        </h3>
      </div>

      {/* Pure white isolated product stage with hand-drawn doodle nutrient callouts */}
      <div
        className={`relative z-10 flex flex-1 items-center justify-center overflow-hidden ${
          compact ? 'px-5 py-3' : 'px-6 py-3'
        }`}
      >
        <NutrientDoodles product={product} variant={compact ? 'compact' : 'card'} />
        {!imgError ? (
          <img
            src={product.image}
            alt={product.name}
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`product-cutout-mask relative z-10 h-full w-full ${
              compact ? 'max-h-[192px] max-w-[78%]' : 'max-h-[222px] max-w-[80%]'
            } object-contain mix-blend-multiply transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isActive ? 'scale-[1.03] group-hover:scale-[1.06]' : 'scale-100 group-hover:scale-[1.04]'
            }`}
          />
        ) : (
          <div className="relative z-10 flex h-40 w-40 flex-col items-center justify-center gap-2 rounded-2xl bg-[#F4F7F3] text-[#2F6E1E]/70">
            <UtensilsCrossed className="h-8 w-8" />
            <span className="text-xs font-medium">{product.name}</span>
          </div>
        )}
      </div>

      {/* Bottom dark frosted glass label overlay matching video card anatomy */}
      <div
        className={`glass-footer-scrim relative z-20 flex flex-col justify-end text-left ${
          compact ? 'px-4 py-3.5' : 'px-5 py-4'
        }`}
      >
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.11em] text-white/75 whitespace-nowrap">
            {product.category}
          </span>
          <span className="text-[11px] font-medium text-white/65 whitespace-nowrap">
            {product.dietary}
          </span>
        </div>
        <p
          className={`font-display font-bold leading-snug text-white [text-wrap:balance] ${
            compact ? 'text-[15.5px]' : 'text-[18px]'
          }`}
        >
          {product.name}
        </p>
        {product.subtitle && (
          <p className="mt-0.5 truncate text-[11.5px] font-medium text-white/70">
            {product.subtitle}
          </p>
        )}
      </div>
    </div>
  );
};
