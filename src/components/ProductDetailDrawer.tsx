import React, { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { Product } from '../data/products';
import { NutrientDoodles } from './NutrientDoodles';

interface ProductDetailDrawerProps {
  product: Product | null;
  onClose: () => void;
  onAddToBag: (product: Product, quantity: number) => void;
}

export const ProductDetailDrawer: React.FC<ProductDetailDrawerProps> = ({
  product,
  onClose,
  onAddToBag,
}) => {
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setQuantity(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex justify-end bg-[#182415]/18 backdrop-blur-[4px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-card-active slim-scroll relative flex h-full w-full max-w-[440px] flex-col overflow-y-auto rounded-l-[28px] border-r-0 border-y-0 border-l border-white/90"
      >
        {/* Top bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[#182415]/8 bg-white/75 px-6 py-4 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.09em] text-[#2F6E1E]">
            <span>{product.category}</span>
            <span aria-hidden="true" className="text-[#182415]/25">
              ·
            </span>
            <span className="text-[#182415]/60">{product.dietary}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#182415]/10 bg-white/80 text-[#182415] transition-colors hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Clean white isolated product image with doodle nutrient annotations */}
        <div className="relative flex min-h-[280px] items-center justify-center bg-white/60 px-10 py-8">
          <NutrientDoodles product={product} variant="detail" />
          <img
            src={product.image}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="product-cutout-mask relative z-10 h-[210px] w-[76%] object-contain mix-blend-multiply"
          />
        </div>

        {/* Details */}
        <div className="flex flex-1 flex-col px-6 pb-8">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#182415] [text-wrap:balance]">
              {product.name}
            </h2>
            {product.subtitle && (
              <p className="mt-1 text-sm font-medium text-[#2F6E1E]/80">{product.subtitle}</p>
            )}
            <p className="mt-1 text-xs font-medium text-[#182415]/55">{product.serving}</p>
          </div>

          <p className="mt-4 text-[14.5px] leading-relaxed text-[#182415]/72">
            {product.description}
          </p>

          {/* Nutrient breakdown grid */}
          <div className="mt-6 grid grid-cols-4 gap-2 rounded-2xl border border-[#182415]/8 bg-white/65 p-4 text-center">
            <div>
              <p className="text-[11px] font-medium text-[#182415]/50">Energy</p>
              <p className="mt-1 text-xs font-semibold text-[#182415] tabular-nums">
                {product.calories}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#182415]/50">Protein</p>
              <p className="mt-1 text-xs font-semibold text-[#2F6E1E] tabular-nums">
                {product.protein}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#182415]/50">Carbs</p>
              <p className="mt-1 text-xs font-semibold text-[#182415] tabular-nums">
                {product.carbs}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#182415]/50">Fiber</p>
              <p className="mt-1 text-xs font-semibold text-[#2F6E1E] tabular-nums">
                {product.fiber}
              </p>
            </div>
          </div>

          {/* Highlights */}
          <div className="mt-6">
            <h3 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#182415]/55">
              Inside This Dish
            </h3>
            <ul className="mt-3 space-y-2 border-t border-[#182415]/8 pt-3">
              {product.highlights.map((item) => (
                <li key={item} className="flex items-center gap-2.5 text-sm text-[#182415]/80">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#2F6E1E]/70" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Sticky action bar without pricing */}
        <div className="sticky bottom-0 z-20 flex items-center gap-3 border-t border-[#182415]/8 bg-white/85 px-6 py-4 backdrop-blur-xl">
          <div className="flex items-center rounded-full border border-[#182415]/12 bg-white/90 p-1">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#182415] hover:bg-[#F2F5F1]"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-8 text-center text-sm font-semibold tabular-nums text-[#182415]">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              aria-label="Increase quantity"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#182415] hover:bg-[#F2F5F1]"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onAddToBag(product, quantity);
              onClose();
            }}
            className="flex-1 rounded-full bg-[#2F6E1E] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#245616] whitespace-nowrap"
          >
            Add {quantity > 1 ? `${quantity} ` : ''}to Bag
          </button>
        </div>
      </div>
    </div>
  );
};
