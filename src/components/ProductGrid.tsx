import React from 'react';
import { Plus } from 'lucide-react';
import { Product } from '../data/products';
import { ProductCard } from './ProductCard';

interface ProductGridProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export const ProductGrid: React.FC<ProductGridProps> = ({
  products,
  onSelectProduct,
  onQuickAdd,
}) => {
  if (products.length === 0) {
    return (
      <div className="glass-panel flex min-h-[300px] flex-col items-center justify-center rounded-[28px] px-8 py-16 text-center">
        <p className="font-display text-xl font-semibold text-[#182415]">No matching products</p>
        <p className="mt-1.5 text-sm text-[#182415]/60">
          Try a different keyword or select All categories.
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((product) => (
          <div key={product.id} className="group/item relative flex flex-col">
            <ProductCard
              product={product}
              compact
              onClick={() => onSelectProduct(product)}
              className="h-[388px] w-full cursor-pointer transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1"
            />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdd(product);
              }}
              aria-label={`Add ${product.name} to bag`}
              className="glass-panel absolute top-3.5 right-3.5 z-30 flex h-9 w-9 items-center justify-center rounded-full text-[#2F6E1E] opacity-95 transition-all duration-200 hover:scale-105 hover:bg-[#2F6E1E] hover:text-white"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
