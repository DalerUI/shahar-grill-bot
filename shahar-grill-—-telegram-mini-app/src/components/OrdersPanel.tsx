import { Package } from 'lucide-react';
import {
  formatSum,
  getNextOrderStatus,
  ORDER_STATUS_META,
  type OrderRecord,
  type OrderStatus,
} from '../utils/storeLogic';

interface OrdersPanelProps {
  orders: OrderRecord[];
  onUpdateStatus: (orderId: number, status: OrderStatus) => void;
  onBrowseMenu: () => void;
}

export function OrdersPanel({
  orders,
  onUpdateStatus,
  onBrowseMenu,
}: OrdersPanelProps) {
  if (orders.length === 0) {
    return (
      <section className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-10 text-center max-w-xl mx-auto">
        <Package className="w-10 h-10 mx-auto text-[var(--app-muted)] opacity-70" />
        <h2 className="font-display text-lg font-bold mt-4">
          Hozircha buyurtmalaringiz yo‘q
        </h2>
        <p className="text-sm text-[var(--app-muted)] mt-1.5">
          Menyudan taom tanlab buyurtma bering — bu yerda holat o‘zgarishlarini
          jonli kuzatishingiz mumkin.
        </p>
        <button
          type="button"
          onClick={onBrowseMenu}
          className="mt-5 h-11 px-5 rounded-xl bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-text)] font-display font-semibold text-sm transition-colors"
        >
          Menyuga o‘tish
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-[var(--app-border)]">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Buyurtmalarim
          </h1>
          <p className="text-sm text-[var(--app-muted)] mt-1">
            Oxirgi buyurtmalaringiz tarixi va Telegram bot admin holatlari ko‘rinishi.
          </p>
        </div>
        <span className="text-xs text-[var(--app-muted)] tabular-nums">
          {orders.length} ta buyurtma
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {orders.map((order) => {
          const meta = ORDER_STATUS_META[order.status];
          const nextStatus = getNextOrderStatus(order.status);
          const nextMeta = nextStatus ? ORDER_STATUS_META[nextStatus] : null;

          return (
            <article
              key={order.id}
              className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 flex flex-col gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold">
                    Buyurtma #{order.id}
                  </h2>
                  <p className="text-xs text-[var(--app-muted)] mt-0.5 tabular-nums">
                    {order.deliveryType === 'delivery' ? 'Kuryer' : 'Olib ketish'} · {order.createdAt}
                  </p>
                </div>
                <span className={`text-xs font-semibold whitespace-nowrap ${meta.colorClass}`}>
                  {meta.label}
                </span>
              </div>

              <div className="space-y-1.5 text-sm border-y border-[var(--app-border)] py-3">
                {order.items.map((item) => (
                  <div key={item.id} className="flex justify-between gap-3">
                    <span className="text-[var(--app-text)]">
                      {item.name} × {item.qty}
                    </span>
                    <span className="text-[var(--app-muted)] tabular-nums shrink-0">
                      {formatSum(item.price * item.qty)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="text-xs text-[var(--app-muted)] space-y-1">
                <div>Telefon: {order.phone}</div>
                {order.deliveryType === 'delivery' && (
                  <div>Manzil: {order.address}</div>
                )}
                {order.comment && <div>Izoh: {order.comment}</div>}
                <div className="pt-0.5">{meta.description}</div>
              </div>

              <div className="mt-auto pt-3 border-t border-[var(--app-border)] flex flex-wrap items-center justify-between gap-3">
                <div className="font-display text-base font-bold tabular-nums">
                  {formatSum(order.totalPrice)}
                </div>

                {nextStatus && nextMeta && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(order.id, nextStatus)}
                      className="h-9 px-3.5 rounded-lg bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-text)] text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Holat: {nextMeta.label}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(order.id, 'cancelled')}
                      className="h-9 px-3 rounded-lg border border-[var(--app-border)] text-xs font-medium text-[var(--app-muted)] hover:text-red-600 hover:border-red-300 transition-colors whitespace-nowrap"
                    >
                      Bekor qilish
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
