export type Category = 'Barchasi' | 'Burgerlar' | 'Pitsa' | 'Ichimliklar' | 'Combo';
export type DeliveryType = 'delivery' | 'pickup';
export type OrderStatus =
  | 'new'
  | 'accepted'
  | 'cooking'
  | 'delivering'
  | 'completed'
  | 'cancelled';

export interface Product {
  id: number;
  name: string;
  category: Exclude<Category, 'Barchasi'>;
  weight: string;
  prepTime: string;
  price: number;
  description: string;
  ingredients: string[];
  image?: string;
  artVariant?: 'mojito' | 'friends_set';
}

export interface OrderItem {
  id: number;
  name: string;
  price: number;
  qty: number;
}

export interface OrderRecord {
  id: number;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  totalPrice: number;
  deliveryType: DeliveryType;
  phone: string;
  address: string;
  comment: string;
  status: OrderStatus;
  createdAt: string;
}

export const DELIVERY_FEE = 15_000;
export const FREE_DELIVERY_THRESHOLD = 120_000;

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; description: string; colorClass: string }
> = {
  new: {
    label: 'Yangi',
    description: 'Buyurtmangiz qabul navbatida.',
    colorClass: 'text-[#1D70B8] dark:text-[#63B0F5]',
  },
  accepted: {
    label: 'Qabul qilindi',
    description: 'Administrator buyurtmangizni tasdiqladi.',
    colorClass: 'text-emerald-700 dark:text-emerald-400',
  },
  cooking: {
    label: 'Tayyorlanmoqda',
    description: 'Oshpazlarimiz taomlarni hozir tayyorlamoqda.',
    colorClass: 'text-amber-700 dark:text-amber-400',
  },
  delivering: {
    label: 'Kuryerda',
    description: 'Kuryer buyurtmangiz bilan yo‘lga chiqdi.',
    colorClass: 'text-sky-700 dark:text-sky-400',
  },
  completed: {
    label: 'Yetkazildi',
    description: 'Buyurtma muvaffaqiyatli yakunlandi. Yoqimli ishtaha!',
    colorClass: 'text-emerald-700 dark:text-emerald-400',
  },
  cancelled: {
    label: 'Bekor qilindi',
    description: 'Buyurtma bekor qilingan.',
    colorClass: 'text-red-700 dark:text-red-400',
  },
};

export function formatSum(amount: number): string {
  const rounded = Math.max(0, Math.round(amount));
  return `${String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} so‘m`;
}

export function filterProducts(
  products: Product[],
  category: Category,
  query: string
): Product[] {
  const normalized = query.trim().toLowerCase();
  return products.filter((item) => {
    const matchesCategory = category === 'Barchasi' || item.category === category;
    if (!matchesCategory) return false;
    if (!normalized) return true;
    return (
      item.name.toLowerCase().includes(normalized) ||
      item.description.toLowerCase().includes(normalized) ||
      item.category.toLowerCase().includes(normalized) ||
      item.ingredients.some((ing) => ing.toLowerCase().includes(normalized))
    );
  });
}

export function calculateCartTotals(
  cart: Record<number, number>,
  products: Product[],
  deliveryType: DeliveryType
): {
  count: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  freeDeliveryRemaining: number;
  items: OrderItem[];
} {
  let count = 0;
  let subtotal = 0;
  const items: OrderItem[] = [];

  for (const [idStr, qty] of Object.entries(cart)) {
    const safeQty = Math.floor(qty);
    if (safeQty <= 0) continue;
    const product = products.find((p) => p.id === Number(idStr));
    if (!product) continue;
    count += safeQty;
    subtotal += product.price * safeQty;
    items.push({
      id: product.id,
      name: product.name,
      price: product.price,
      qty: safeQty,
    });
  }

  const deliveryFee =
    count === 0 || deliveryType === 'pickup' || subtotal >= FREE_DELIVERY_THRESHOLD
      ? 0
      : DELIVERY_FEE;

  const freeDeliveryRemaining =
    deliveryType === 'pickup' || subtotal >= FREE_DELIVERY_THRESHOLD
      ? 0
      : FREE_DELIVERY_THRESHOLD - subtotal;

  return {
    count,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    freeDeliveryRemaining,
    items,
  };
}

export function validateCheckoutForm(input: {
  itemCount: number;
  deliveryType: DeliveryType;
  phone: string;
  address: string;
}): string | null {
  if (input.itemCount <= 0) {
    return 'Savatchaga kamida bitta mahsulot qo‘shing.';
  }
  const digits = input.phone.replace(/\D/g, '');
  if (digits.length < 9) {
    return 'Telefon raqamingizni to‘liq kiriting (masalan: +998 90 123 45 67).';
  }
  if (input.deliveryType === 'delivery' && input.address.trim().length < 5) {
    return 'Yetkazib berish manzilini to‘liq kiriting.';
  }
  return null;
}

export function getNextOrderStatus(current: OrderStatus): OrderStatus | null {
  switch (current) {
    case 'new':
      return 'accepted';
    case 'accepted':
      return 'cooking';
    case 'cooking':
      return 'delivering';
    case 'delivering':
      return 'completed';
    default:
      return null;
  }
}
