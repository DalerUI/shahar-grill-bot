import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Minus, Plus, Trash2, X } from 'lucide-react';
import {
  calculateCartTotals,
  formatSum,
  FREE_DELIVERY_THRESHOLD,
  validateCheckoutForm,
  type DeliveryType,
  type OrderRecord,
  type Product,
} from '../utils/storeLogic';
import { ProductArtwork } from './ProductArtwork';

interface CartSheetProps {
  open: boolean;
  onClose: () => void;
  cart: Record<number, number>;
  products: Product[];
  onChangeQty: (productId: number, delta: number) => void;
  onClearCart: () => void;
  onSubmitOrder: (payload: {
    deliveryType: DeliveryType;
    phone: string;
    address: string;
    comment: string;
  }) => OrderRecord;
  onOpenOrders: () => void;
}

export function CartSheet({
  open,
  onClose,
  cart,
  products,
  onChangeQty,
  onClearCart,
  onSubmitOrder,
  onOpenOrders,
}: CartSheetProps) {
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('delivery');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (!open) {
      setError(null);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setReceipt(null);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const totals = calculateCartTotals(cart, products, deliveryType);
  const freeProgress = Math.min(
    100,
    Math.round((totals.subtotal / FREE_DELIVERY_THRESHOLD) * 100)
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validationError = validateCheckoutForm({
      itemCount: totals.count,
      deliveryType,
      phone,
      address,
    });
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    const created = onSubmitOrder({
      deliveryType,
      phone: phone.trim(),
      address: address.trim(),
      comment: comment.trim(),
    });
    setReceipt(created);
    setComment('');
  };

  const handleClose = () => {
    setReceipt(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-end sm:justify-center bg-black/55 backdrop-blur-[2px]"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-sheet-title"
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[var(--app-surface)] text-[var(--app-text)] max-h-[94vh] flex flex-col border border-[var(--app-border)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3 border-b border-[var(--app-border)] flex items-center justify-between gap-3">
          <h2 id="cart-sheet-title" className="font-display text-base sm:text-lg font-bold">
            {receipt ? 'Buyurtma tasdiqlandi' : 'Savatcha va buyurtma'}
          </h2>
          <div className="flex items-center gap-1">
            {!receipt && totals.count > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                aria-label="Savatchani tozalash"
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[var(--app-muted)] hover:text-red-600 hover:bg-[var(--app-surface-subtle)] transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Savatchani yopish"
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[var(--app-muted)] hover:bg-[var(--app-surface-subtle)] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {receipt ? (
          <div className="p-6 space-y-5 overflow-y-auto">
            <div className="flex flex-col items-center text-center gap-2 py-2">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 dark:text-emerald-400" />
              <h3 className="font-display text-xl font-bold">
                Buyurtma #{receipt.id} qabul qilindi
              </h3>
              <p className="text-sm text-[var(--app-muted)] max-w-sm">
                Telegram bot versiyasida mijozga chek va adminga tasdiqlash
                tugmalari shu zahoti yuboriladi.
              </p>
            </div>

            <div className="rounded-2xl bg-[var(--app-surface-subtle)] p-4 space-y-2.5 text-sm">
              {receipt.items.map((it) => (
                <div key={it.id} className="flex justify-between gap-3">
                  <span>
                    {it.name} × {it.qty}
                  </span>
                  <span className="font-medium tabular-nums shrink-0">
                    {formatSum(it.price * it.qty)}
                  </span>
                </div>
              ))}
              <div className="pt-2.5 border-t border-[var(--app-border)] flex justify-between font-display font-bold text-base">
                <span>Jami</span>
                <span className="tabular-nums">{formatSum(receipt.totalPrice)}</span>
              </div>
              <div className="text-xs text-[var(--app-muted)] pt-1 space-y-1">
                <div>
                  Usul:{' '}
                  {receipt.deliveryType === 'delivery' ? 'Kuryer orqali' : 'Olib ketish'}
                  {' · '}
                  {receipt.phone}
                </div>
                {receipt.deliveryType === 'delivery' && <div>Manzil: {receipt.address}</div>}
                {receipt.comment && <div>Izoh: {receipt.comment}</div>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="h-12 rounded-xl border border-[var(--app-border)] font-display font-semibold text-sm hover:bg-[var(--app-surface-subtle)] transition-colors"
              >
                Menyuga qaytish
              </button>
              <button
                type="button"
                onClick={() => {
                  setReceipt(null);
                  onClose();
                  onOpenOrders();
                }}
                className="h-12 rounded-xl bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-text)] font-display font-semibold text-sm transition-colors"
              >
                Buyurtmalarim
              </button>
            </div>
          </div>
        ) : totals.count === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="font-display text-base font-semibold">Savatchangiz bo‘sh</p>
            <p className="text-sm text-[var(--app-muted)]">
              Buyurtma berish uchun menyudan sevimli taomlaringizni qo‘shing.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-2 h-11 px-5 rounded-xl bg-[var(--app-accent)] text-[var(--app-accent-text)] font-display font-semibold text-sm"
            >
              Menyuni ko‘rish
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
            <div className="p-4 overflow-y-auto space-y-3.5">
              {/* Items */}
              <div className="space-y-2.5">
                {totals.items.map((item) => {
                  const product = products.find((p) => p.id === item.id);
                  if (!product) return null;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 pb-2.5 border-b border-[var(--app-border)] last:border-b-0 last:pb-0"
                    >
                      <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0">
                        <ProductArtwork product={product} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-display text-sm font-semibold truncate">
                          {item.name}
                        </div>
                        <div className="text-xs text-[var(--app-muted)] tabular-nums mt-0.5">
                          {formatSum(item.price)} × {item.qty}
                        </div>
                      </div>
                      <div className="flex items-center rounded-xl bg-[var(--app-surface-subtle)] p-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onChangeQty(item.id, -1)}
                          aria-label={`${item.name} sonini kamaytirish`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[var(--app-surface)] transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-xs font-bold tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onChangeQty(item.id, 1)}
                          aria-label={`${item.name} sonini oshirish`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[var(--app-surface)] transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Delivery selector */}
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[var(--app-muted)]">
                  Qabul qilish usuli
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--app-surface-subtle)]">
                  <button
                    type="button"
                    onClick={() => setDeliveryType('delivery')}
                    className={`h-9 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      deliveryType === 'delivery'
                        ? 'bg-[var(--app-surface)] text-[var(--app-text)] shadow-sm'
                        : 'text-[var(--app-muted)] hover:text-[var(--app-text)]'
                    }`}
                  >
                    Kuryer orqali
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryType('pickup')}
                    className={`h-9 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      deliveryType === 'pickup'
                        ? 'bg-[var(--app-surface)] text-[var(--app-text)] shadow-sm'
                        : 'text-[var(--app-muted)] hover:text-[var(--app-text)]'
                    }`}
                  >
                    Olib ketish
                  </button>
                </div>

                {deliveryType === 'delivery' && (
                  <div className="pt-0.5 space-y-1">
                    <div className="text-xs text-[var(--app-muted)] tabular-nums">
                      {totals.freeDeliveryRemaining > 0
                        ? `Bepul yetkazish uchun yana ${formatSum(totals.freeDeliveryRemaining)} qo‘shing`
                        : 'Tabriklaymiz, yetkazib berish bepul!'}
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--app-surface-subtle)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--app-accent)] transition-all duration-300"
                        style={{ width: `${freeProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Inputs */}
              <div className="space-y-2.5">
                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="block text-xs font-medium text-[var(--app-muted)] mb-1"
                  >
                    Telefon raqam
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+998 90 123 45 67"
                    className="w-full h-10 px-3.5 rounded-xl bg-[var(--app-bg)] border border-[var(--app-border)] text-sm tabular-nums focus:outline-none focus:border-[var(--app-accent)]"
                  />
                </div>

                {deliveryType === 'delivery' && (
                  <div>
                    <label
                      htmlFor="checkout-address"
                      className="block text-xs font-medium text-[var(--app-muted)] mb-1"
                    >
                      Yetkazib berish manzili
                    </label>
                    <input
                      id="checkout-address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Tuman, ko‘cha, uy, xonadon"
                      className="w-full h-10 px-3.5 rounded-xl bg-[var(--app-bg)] border border-[var(--app-border)] text-sm focus:outline-none focus:border-[var(--app-accent)]"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="checkout-comment"
                    className="block text-xs font-medium text-[var(--app-muted)] mb-1"
                  >
                    Izoh (ixtiyoriy)
                  </label>
                  <input
                    id="checkout-comment"
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Sous, eshik kodi yoki yetkazish vaqti..."
                    className="w-full h-10 px-3.5 rounded-xl bg-[var(--app-bg)] border border-[var(--app-border)] text-sm focus:outline-none focus:border-[var(--app-accent)]"
                  />
                </div>
              </div>

              {/* Totals */}
              <div className="rounded-2xl bg-[var(--app-surface-subtle)] p-3.5 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--app-muted)]">Taomlar</span>
                  <span className="font-medium tabular-nums">{formatSum(totals.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--app-muted)]">Yetkazib berish</span>
                  <span className="font-medium tabular-nums">
                    {deliveryType === 'pickup'
                      ? '0 so‘m'
                      : totals.deliveryFee === 0
                        ? 'Bepul'
                        : formatSum(totals.deliveryFee)}
                  </span>
                </div>
                <div className="pt-2 border-t border-[var(--app-border)] flex justify-between font-display text-base font-bold">
                  <span>Jami</span>
                  <span className="tabular-nums">{formatSum(totals.total)}</span>
                </div>
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                  {error}
                </p>
              )}
            </div>

            <div className="p-4 border-t border-[var(--app-border)] bg-[var(--app-surface)]">
              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-text)] font-display font-semibold text-sm tabular-nums transition-colors active:scale-[0.99]"
              >
                Buyurtma berish · {formatSum(totals.total)}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
