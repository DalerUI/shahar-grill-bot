import { useEffect, useMemo, useState } from 'react';
import {
  Minus,
  Moon,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Sun,
  X,
} from 'lucide-react';
import { CATEGORIES, MENU_PRODUCTS, PROMO_BANNERS } from './data/menuData';
import {
  calculateCartTotals,
  filterProducts,
  formatSum,
  type Category,
  type DeliveryType,
  type OrderRecord,
  type OrderStatus,
  type Product,
} from './utils/storeLogic';
import { ProductArtwork } from './components/ProductArtwork';
import { ProductSheet } from './components/ProductSheet';
import { CartSheet } from './components/CartSheet';
import { OrdersPanel } from './components/OrdersPanel';
import { SetupGuidePanel } from './components/SetupGuidePanel';

type ActiveTab = 'menu' | 'orders' | 'setup';

const STORAGE_CART_KEY = 'shahar_grill_cart_v1';
const STORAGE_ORDERS_KEY = 'shahar_grill_orders_v1';
const STORAGE_THEME_KEY = 'shahar_grill_theme_v1';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('menu');
  const [category, setCategory] = useState<Category>('Barchasi');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<Record<number, number>>(() =>
    readJson<Record<number, number>>(STORAGE_CART_KEY, {})
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    readJson<OrderRecord[]>(STORAGE_ORDERS_KEY, [])
  );
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // ignore storage errors
    }
  }, [orders]);

  const filteredProducts = useMemo(
    () => filterProducts(MENU_PRODUCTS, category, searchQuery),
    [category, searchQuery]
  );

  const cartTotals = useMemo(
    () => calculateCartTotals(cart, MENU_PRODUCTS, 'delivery'),
    [cart]
  );

  const changeQty = (productId: number, delta: number) => {
    setCart((prev) => {
      const nextQty = (prev[productId] || 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: Math.min(99, nextQty) };
    });
  };

  const handleSubmitOrder = (payload: {
    deliveryType: DeliveryType;
    phone: string;
    address: string;
    comment: string;
  }): OrderRecord => {
    const totals = calculateCartTotals(cart, MENU_PRODUCTS, payload.deliveryType);
    const nextId = orders.length > 0 ? Math.max(...orders.map((o) => o.id)) + 1 : 1001;
    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}.${String(
      now.getMonth() + 1
    ).padStart(2, '0')}.${now.getFullYear()} ${String(now.getHours()).padStart(
      2,
      '0'
    )}:${String(now.getMinutes()).padStart(2, '0')}`;

    const record: OrderRecord = {
      id: nextId,
      items: totals.items,
      subtotal: totals.subtotal,
      deliveryFee: totals.deliveryFee,
      totalPrice: totals.total,
      deliveryType: payload.deliveryType,
      phone: payload.phone,
      address:
        payload.deliveryType === 'delivery'
          ? payload.address
          : 'Olib ketish (filialdan)',
      comment: payload.comment,
      status: 'new',
      createdAt: formattedDate,
    };

    setOrders((prev) => [record, ...prev]);
    setCart({});
    return record;
  };

  const handleUpdateOrderStatus = (orderId: number, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((ord) => (ord.id === orderId ? { ...ord, status } : ord))
    );
  };

  return (
    <div className="min-h-screen bg-[var(--app-bg)] text-[var(--app-text)] pb-24">
      {/* Three-zone single-row header */}
      <header className="sticky top-0 z-30 border-b border-[var(--app-border)] bg-[var(--app-bg)]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('menu')}
            className="font-display text-lg font-extrabold tracking-tight whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-[var(--app-accent)] rounded"
          >
            Shahar Grill
          </button>

          <nav
            className="hidden sm:flex items-center gap-6 text-sm font-medium"
            aria-label="Asosiy menyu"
          >
            <button
              type="button"
              onClick={() => setActiveTab('menu')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                activeTab === 'menu'
                  ? 'border-[var(--app-accent)] text-[var(--app-text)]'
                  : 'border-transparent text-[var(--app-muted)] hover:text-[var(--app-text)]'
              }`}
            >
              Menyu
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                activeTab === 'orders'
                  ? 'border-[var(--app-accent)] text-[var(--app-text)]'
                  : 'border-transparent text-[var(--app-muted)] hover:text-[var(--app-text)]'
              }`}
            >
              Buyurtmalarim
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('setup')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                activeTab === 'setup'
                  ? 'border-[var(--app-accent)] text-[var(--app-text)]'
                  : 'border-transparent text-[var(--app-muted)] hover:text-[var(--app-text)]'
              }`}
            >
              Kod va ishga tushirish
            </button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'orders' ? 'menu' : 'orders')}
              aria-label="Buyurtmalarim"
              className={`sm:hidden min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center transition-colors ${
                activeTab === 'orders'
                  ? 'bg-[var(--app-surface-subtle)] text-[var(--app-accent)]'
                  : 'text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-surface-subtle)]'
              }`}
            >
              <Package className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? 'Yorug‘ rejimga o‘tish' : 'Tungi rejimga o‘tish'}
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-surface-subtle)] transition-colors"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Savatchani ochish (${cartTotals.count} ta)`}
              className="h-10 px-3.5 rounded-xl bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-text)] text-xs font-display font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="tabular-nums">
                {cartTotals.count > 0 ? cartTotals.count : 'Savat'}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
        {activeTab === 'menu' && (
          <>
            {/* Horizontal promotional banners */}
            <section aria-label="Aksiyalar">
              <div className="flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory lg:grid lg:grid-cols-2 lg:overflow-visible">
                {PROMO_BANNERS.map((banner) => (
                  <button
                    key={banner.id}
                    type="button"
                    onClick={() => {
                      setCategory(banner.targetCategory);
                      setSearchQuery('');
                    }}
                    className="group relative shrink-0 w-[88%] sm:w-[70%] lg:w-full aspect-[16/9.5] lg:aspect-[16/8.5] rounded-2xl overflow-hidden snap-start text-left focus-visible:outline-2 focus-visible:outline-[var(--app-accent)]"
                  >
                    <img
                      src={banner.image}
                      alt={banner.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/52 to-black/15 p-5 sm:p-6 flex flex-col justify-end">
                      <span className="text-xs font-medium text-white/85">
                        {banner.eyebrow}
                      </span>
                      <h2 className="font-display text-lg sm:text-2xl font-bold text-white leading-tight mt-1 max-w-md text-balance">
                        {banner.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-white/85 mt-1.5">
                        {banner.subtitle}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Search and category filter bar */}
            <section
              className="flex flex-col md:flex-row md:items-center justify-between gap-4"
              aria-label="Qidiruv va kategoriyalar"
            >
              <div className="flex gap-1 p-1 rounded-xl bg-[var(--app-surface-subtle)] overflow-x-auto no-scrollbar">
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      aria-pressed={active}
                      className={`h-9 px-2.5 sm:px-3.5 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-[var(--app-surface)] text-[var(--app-text)] shadow-sm'
                          : 'text-[var(--app-muted)] hover:text-[var(--app-text)]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full md:w-72 shrink-0">
                <Search className="w-4 h-4 text-[var(--app-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Taom yoki tarkib qidirish..."
                  aria-label="Menyu bo‘yicha qidirish"
                  className="w-full h-11 pl-10 pr-10 rounded-xl bg-[var(--app-surface)] border border-[var(--app-border)] text-sm placeholder:text-[var(--app-muted)] focus:outline-none focus:border-[var(--app-accent)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Qidiruvni tozalash"
                    className="w-8 h-8 rounded-lg flex items-center justify-center absolute right-1.5 top-1/2 -translate-y-1/2 text-[var(--app-muted)] hover:text-[var(--app-text)]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </section>

            {/* Menu catalog grid */}
            <section className="space-y-4" aria-label="Menyu mahsulotlari">
              <div className="flex items-baseline justify-between">
                <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                  {category === 'Barchasi' ? 'Barcha taomlar' : category}
                </h1>
                <span className="text-xs text-[var(--app-muted)] tabular-nums">
                  {filteredProducts.length} ta mahsulot
                </span>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-10 text-center">
                  <p className="font-display text-base font-bold">
                    Hech narsa topilmadi
                  </p>
                  <p className="text-sm text-[var(--app-muted)] mt-1">
                    Qidiruv so‘zini o‘zgartiring yoki barcha toifalarni ko‘ring.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCategory('Barchasi');
                      setSearchQuery('');
                    }}
                    className="mt-4 h-10 px-4 rounded-xl bg-[var(--app-accent)] text-[var(--app-accent-text)] text-xs font-display font-semibold"
                  >
                    Barchasini ko‘rsatish
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {filteredProducts.map((product) => {
                    const qty = cart[product.id] || 0;
                    return (
                      <article
                        key={product.id}
                        className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="text-left w-full focus-visible:outline-2 focus-visible:outline-[var(--app-accent)]"
                        >
                          <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--app-surface-subtle)]">
                            <ProductArtwork product={product} />
                          </div>
                          <div className="p-4 pb-2 space-y-1">
                            <div className="text-xs text-[var(--app-muted)] truncate">
                              {product.category} · {product.weight}
                            </div>
                            <h2 className="font-display text-base font-bold leading-snug truncate">
                              {product.name}
                            </h2>
                            <p className="text-xs text-[var(--app-muted)] line-clamp-2 leading-relaxed pt-0.5">
                              {product.description}
                            </p>
                          </div>
                        </button>

                        <div className="mt-auto p-4 pt-3 flex items-center justify-between gap-3">
                          <span className="font-display text-sm font-bold tabular-nums whitespace-nowrap">
                            {formatSum(product.price)}
                          </span>

                          {qty === 0 ? (
                            <button
                              type="button"
                              onClick={() => changeQty(product.id, 1)}
                              aria-label={`${product.name} savatchaga qo‘shish`}
                              className="h-9 px-3.5 rounded-xl bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-text)] text-xs font-display font-semibold transition-colors whitespace-nowrap active:scale-95"
                            >
                              Qo‘shish
                            </button>
                          ) : (
                            <div className="flex items-center rounded-xl bg-[var(--app-surface-subtle)] p-0.5">
                              <button
                                type="button"
                                onClick={() => changeQty(product.id, -1)}
                                aria-label={`${product.name} sonini kamaytirish`}
                                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[var(--app-surface)] transition-colors"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-6 text-center text-xs font-bold tabular-nums">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => changeQty(product.id, 1)}
                                aria-label={`${product.name} sonini oshirish`}
                                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[var(--app-surface)] transition-colors"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'orders' && (
          <OrdersPanel
            orders={orders}
            onUpdateStatus={handleUpdateOrderStatus}
            onBrowseMenu={() => setActiveTab('menu')}
          />
        )}

        {activeTab === 'setup' && <SetupGuidePanel />}
      </main>

      {/* Mobile-friendly quick link to setup guide */}
      <footer className="max-w-6xl mx-auto px-4 sm:px-6 mt-14 pt-6 border-t border-[var(--app-border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--app-muted)]">
        <span>Shahar Grill Direct — Telegram Mini App</span>
        <button
          type="button"
          onClick={() => setActiveTab('setup')}
          className="hover:text-[var(--app-text)] underline underline-offset-4 transition-colors"
        >
          5 ta fayl va Windows’da ishga tushirish qo‘llanmasi
        </button>
      </footer>

      {/* Sticky MainButton-style cart bar when items are in cart */}
      {activeTab === 'menu' && cartTotals.count > 0 && !cartOpen && !selectedProduct && (
        <div className="fixed bottom-4 inset-x-4 z-40 flex justify-center pointer-events-none">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="pointer-events-auto w-full max-w-md h-12 px-5 rounded-2xl bg-[var(--app-accent)] hover:bg-[var(--app-accent-hover)] text-[var(--app-accent-text)] font-display font-semibold text-sm flex items-center justify-between shadow-lg transition-all active:scale-[0.99]"
          >
            <span>Savatni ochish ({cartTotals.count} ta)</span>
            <span className="tabular-nums">{formatSum(cartTotals.total)}</span>
          </button>
        </div>
      )}

      <ProductSheet
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAdd={changeQty}
      />

      <CartSheet
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        products={MENU_PRODUCTS}
        onChangeQty={changeQty}
        onClearCart={() => setCart({})}
        onSubmitOrder={handleSubmitOrder}
        onOpenOrders={() => setActiveTab('orders')}
      />
    </div>
  );
}
