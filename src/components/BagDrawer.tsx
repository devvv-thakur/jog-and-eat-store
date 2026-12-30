import React, { useEffect, useState } from 'react';
import { CheckCircle2, Minus, Plus, Trash2, X } from 'lucide-react';
import { Product } from '../data/products';

export interface BagItem {
  product: Product;
  quantity: number;
}

interface BagDrawerProps {
  open: boolean;
  items: BagItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemove: (productId: string) => void;
  onClearBag: () => void;
}

export const BagDrawer: React.FC<BagDrawerProps> = ({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onClearBag,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<{
    id: string;
    count: number;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    const orderNum = `JE-${1040 + itemCount}`;
    setConfirmedOrder({ id: orderNum, count: itemCount });
    onClearBag();
    setCustomerName('');
    setPhone('');
    setAddress('');
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex justify-end bg-[#182415]/18 backdrop-blur-[4px]"
      onClick={() => {
        setConfirmedOrder(null);
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Selection Bag"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-card-active slim-scroll relative flex h-full w-full max-w-[420px] flex-col overflow-y-auto rounded-l-[28px] border-r-0 border-y-0 border-l border-white/90"
      >
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[#182415]/8 bg-white/80 px-6 py-4 backdrop-blur-xl">
          <div className="flex items-baseline gap-2">
            <h2 className="font-display text-lg font-bold text-[#182415]">Your Bag</h2>
            <span className="text-xs font-medium text-[#182415]/55 tabular-nums">
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmedOrder(null);
              onClose();
            }}
            aria-label="Close bag"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#182415]/10 bg-white/85 text-[#182415] transition-colors hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {confirmedOrder ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 py-12 text-center">
            <CheckCircle2 className="h-12 w-12 text-[#2F6E1E]" />
            <h3 className="mt-4 font-display text-2xl font-bold text-[#182415]">
              Request {confirmedOrder.id} Confirmed
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#182415]/68">
              Preparing {confirmedOrder.count}{' '}
              {confirmedOrder.count === 1 ? 'fresh dish' : 'fresh dishes'} from the Jog &amp; Eat
              kitchen.
            </p>
            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                onClose();
              }}
              className="mt-6 rounded-full bg-[#2F6E1E] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#245616]"
            >
              Continue Browsing
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 py-12 text-center">
            <p className="font-display text-lg font-semibold text-[#182415]">Your bag is empty</p>
            <p className="mt-1.5 text-sm text-[#182415]/58">
              Explore the Jog &amp; Eat carousel and tap Add on any dish.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 rounded-full border border-[#182415]/12 bg-white/85 px-5 py-2 text-xs font-semibold text-[#182415] hover:bg-white hover:text-[#2F6E1E]"
            >
              Browse Products
            </button>
          </div>
        ) : (
          <div className="flex flex-1 flex-col px-6 py-5">
            {/* Item list without pricing */}
            <ul className="divide-y divide-[#182415]/8">
              {items.map(({ product, quantity }) => (
                <li key={product.id} className="flex items-center gap-3.5 py-3.5">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#182415]/6 bg-white p-1.5">
                    <img
                      src={product.image}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain mix-blend-multiply"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-semibold text-[#182415]">
                      {product.name}
                    </p>
                    <p className="text-xs text-[#182415]/55 tabular-nums">
                      {product.calories} · {product.protein} protein
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="inline-flex items-center rounded-full border border-[#182415]/10 bg-white/80">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, -1)}
                          aria-label={`Decrease quantity of ${product.name}`}
                          className="flex h-7 w-7 items-center justify-center text-[#182415] hover:text-[#2F6E1E]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-semibold tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(product.id, 1)}
                          aria-label={`Increase quantity of ${product.name}`}
                          className="flex h-7 w-7 items-center justify-center text-[#182415] hover:text-[#2F6E1E]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="p-1.5 text-[#182415]/40 transition-colors hover:text-[#B42318]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {/* Order request form */}
            <form onSubmit={handleCheckout} className="mt-6 space-y-3 border-t border-[#182415]/10 pt-5">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#182415]/55">
                Delivery Details
              </p>
              <input
                type="text"
                required
                placeholder="Full name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-xl border border-[#182415]/12 bg-white/80 px-3.5 py-2.5 text-sm text-[#182415] placeholder:text-[#182415]/40 outline-none focus:border-[#2F6E1E]"
              />
              <input
                type="tel"
                required
                placeholder="Phone number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-[#182415]/12 bg-white/80 px-3.5 py-2.5 text-sm text-[#182415] placeholder:text-[#182415]/40 outline-none focus:border-[#2F6E1E]"
              />
              <input
                type="text"
                required
                placeholder="Delivery address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-[#182415]/12 bg-white/80 px-3.5 py-2.5 text-sm text-[#182415] placeholder:text-[#182415]/40 outline-none focus:border-[#2F6E1E]"
              />

              <button
                type="submit"
                className="mt-2 w-full rounded-full bg-[#2F6E1E] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#245616]"
              >
                Place Order ({itemCount} {itemCount === 1 ? 'item' : 'items'})
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
