import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartTotals,
  DELIVERY_FEE,
  filterProducts,
  formatSum,
  FREE_DELIVERY_THRESHOLD,
  getNextOrderStatus,
  validateCheckoutForm,
  type Product,
} from './storeLogic';

const sampleProducts: Product[] = [
  {
    id: 1,
    name: 'Double Smash Burger',
    category: 'Burgerlar',
    weight: '310 g',
    prepTime: '15 daq',
    price: 48_000,
    description: 'Mol go‘shti va chedder',
    ingredients: ['Mol go‘shti', 'Chedder'],
  },
  {
    id: 2,
    name: 'Pepperoni Wood-Fired',
    category: 'Pitsa',
    weight: '460 g',
    prepTime: '20 daq',
    price: 79_000,
    description: 'Mozzarella va pepperoni',
    ingredients: ['Mozzarella', 'Pepperoni'],
  },
];

test('formatSum formats Uzbek amounts with narrow spacing', () => {
  assert.equal(formatSum(48000), '48 000 so‘m');
  assert.equal(formatSum(135000), '135 000 so‘m');
  assert.equal(formatSum(-500), '0 so‘m');
});

test('filterProducts matches category and search query across name and ingredients', () => {
  assert.equal(filterProducts(sampleProducts, 'Barchasi', '').length, 2);
  assert.equal(filterProducts(sampleProducts, 'Pitsa', '').length, 1);
  assert.equal(filterProducts(sampleProducts, 'Barchasi', 'chedder')[0].id, 1);
  assert.equal(filterProducts(sampleProducts, 'Burgerlar', 'pepperoni').length, 0);
});

test('calculateCartTotals handles delivery fee threshold and pickup exemption', () => {
  const below = calculateCartTotals({ 1: 1 }, sampleProducts, 'delivery');
  assert.equal(below.count, 1);
  assert.equal(below.subtotal, 48_000);
  assert.equal(below.deliveryFee, DELIVERY_FEE);
  assert.equal(below.total, 48_000 + DELIVERY_FEE);
  assert.equal(below.freeDeliveryRemaining, FREE_DELIVERY_THRESHOLD - 48_000);

  const free = calculateCartTotals({ 1: 1, 2: 1 }, sampleProducts, 'delivery');
  assert.equal(free.subtotal, 127_000);
  assert.equal(free.deliveryFee, 0);
  assert.equal(free.total, 127_000);

  const pickup = calculateCartTotals({ 1: 1 }, sampleProducts, 'pickup');
  assert.equal(pickup.deliveryFee, 0);
  assert.equal(pickup.total, 48_000);
});

test('validateCheckoutForm rejects empty cart, short phone, or missing delivery address', () => {
  assert.ok(
    validateCheckoutForm({ itemCount: 0, deliveryType: 'delivery', phone: '+998901234567', address: 'Chilonzor 5' })
  );
  assert.ok(
    validateCheckoutForm({ itemCount: 1, deliveryType: 'delivery', phone: '12345', address: 'Chilonzor 5' })
  );
  assert.ok(
    validateCheckoutForm({ itemCount: 1, deliveryType: 'delivery', phone: '+998901234567', address: 'Ab' })
  );
  assert.equal(
    validateCheckoutForm({ itemCount: 1, deliveryType: 'pickup', phone: '+998901234567', address: '' }),
    null
  );
  assert.equal(
    validateCheckoutForm({ itemCount: 2, deliveryType: 'delivery', phone: '+998 90 123 45 67', address: 'Yunusobod 11' }),
    null
  );
});

test('getNextOrderStatus progresses through live lifecycle accurately', () => {
  assert.equal(getNextOrderStatus('new'), 'accepted');
  assert.equal(getNextOrderStatus('accepted'), 'cooking');
  assert.equal(getNextOrderStatus('cooking'), 'delivering');
  assert.equal(getNextOrderStatus('delivering'), 'completed');
  assert.equal(getNextOrderStatus('completed'), null);
  assert.equal(getNextOrderStatus('cancelled'), null);
});
