import { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { formatSum, type Product } from '../utils/storeLogic';
import { ProductArtwork } from './ProductArtwork';

interface ProductSheetProps {
  product: Product | null;
  onClose: () => void;
  onAdd: (productId: number, qty: number) => void;
}

export function ProductSheet({ product, onClose, onAdd }: ProductSheetProps) {
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setQty(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-sheet-title"
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl overflow-hidden bg-[var(--app-surface)] text-[var(--app-text)] max-h-[90vh] flex flex-col border border-[var(--app-border)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[var(--app-surface-subtle)]">
          <ProductArtwork product={product} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Mahsulot oynasini yopish"
            className="absolute top-3 right-3 min-w-[44px] min-h-[44px] rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/75 transition-colors focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          <div className="space-y-1.5">
            <div className="text-xs text-[var(--app-muted)] flex items-center gap-2">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span>{product.weight}</span>
              <span aria-hidden="true">·</span>
              <span>{product.prepTime}</span>
            </div>
            <h2
              id="product-sheet-title"
              className="font-display text-xl sm:text-2xl font-bold tracking-tight"
            >
              {product.name}
            </h2>
          </div>

          <p className="text-sm leading-relaxed text-[var(--app-muted)]">
            {product.description}
          </p>

          <div className="pt-2 border-t border-[var(--app-border)]">
            <div className="text-xs font-medium text-[var(--app-muted)] mb-1.5">
              Tarkibi
            </div>
            <p className="text-sm text-[var(--app-text)]">
              {product.ingredients.join(' · ')}
            </p>
          </div>

          <div className="font-display text-xl font-bold tabular-nums">
            {formatSum(product.price)}
          </div>
        </div>

        <div className="p-4 sm:px-6 border-t border-[var(--app-border)] flex items-center gap-3 bg-[var(--app-surface)]">
          <div className="flex items-center rounded-xl bg-[var(--app-surface-subtle)] p-1 h-12">
            <button
              type="button"
              onClick={() => setQty((prev) => Math.max(1, prev - 1))}
              aria-label="Miqdorni kamaytirish"
              className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center hover:bg-[var(--app-surface)] transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-9 text-center text-sm font-bold tabular-nums">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty((prev) => Math.min(99, prev + 1))}
              aria-label="Miqdorni oshirish"
              className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center hover:bg-[var(--app-surface)] transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onAdd(product.id, qty);
              onClose();
            }}
            className="flex-1 h-12 px-4 rounded-xl bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-text)] font-display font-semibold text-sm tabular-nums transition-colors active:scale-[0.99] whitespace-nowrap"
          >
            Savatchaga qo‘shish · {formatSum(product.price * qty)}
          </button>
        </div>
      </div>
    </div>
  );
}
