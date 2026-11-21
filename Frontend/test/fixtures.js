export const customer = { id: 'u1', name: 'Rahul Shah', email: 'r@x.com', role: 'customer', phone: '9876543210' };
export const admin = { id: 'u2', name: 'Store Admin', email: 'a@x.com', role: 'admin' };

export const categories = [
  { _id: 'c-men', name: 'Men', slug: 'men', gender: 'men', children: [
    { _id: 'c1', name: 'T-Shirts', slug: 'men-t-shirts', gender: 'men' },
    { _id: 'c2', name: 'Shirts', slug: 'men-shirts', gender: 'men' },
  ] },
  { _id: 'c-women', name: 'Women', slug: 'women', gender: 'women', children: [{ _id: 'c3', name: 'Kurtis', slug: 'women-kurtis', gender: 'women' }] },
  { _id: 'c-kids', name: 'Kids', slug: 'kids', gender: 'kids', children: [] },
];

export const brands = [
  { _id: 'b1', name: 'UrbanWeave', slug: 'urbanweave' },
  { _id: 'b2', name: 'Denim Co', slug: 'denim-co' },
];

export const filterOptions = {
  brands,
  sizes: ['S', 'M', 'L'],
  colors: [{ name: 'Black', hex: '#000000' }, { name: 'Red', hex: '#C62828' }],
  priceRange: { min: 499, max: 2999 },
};

export const card = (over = {}) => ({
  _id: 'p1', name: 'UrbanWeave Classic T-Shirt', slug: 'urbanweave-classic-t-shirt-1',
  images: [{ url: 'https://img.test/1.png', alt: 'front' }],
  mrp: 999, discountPercent: 20, salePrice: 799, ratingAvg: 0, ratingCount: 0, gender: 'men',
  isFeatured: false, isBestseller: false,
  brand: { _id: 'b1', name: 'UrbanWeave', slug: 'urbanweave' },
  category: { _id: 'c1', name: 'T-Shirts', slug: 'men-t-shirts' },
  inStock: true, ...over,
});

export const productList = (items, total = items.length, page = 1, limit = 12) => {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return { success: true, data: items, pagination: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 } };
};

export const detail = {
  product: { ...card(), description: 'Soft cotton tee for every day.', careInstructions: 'Machine wash cold.', brand: { _id: 'b1', name: 'UrbanWeave', slug: 'urbanweave' } },
  variants: [
    { _id: 'v-s-black', sku: 'X-S-BLACK', size: 'S', color: 'Black', colorHex: '#000000', available: 0, stockMessage: 'Out of stock' },
    { _id: 'v-m-black', sku: 'X-M-BLACK', size: 'M', color: 'Black', colorHex: '#000000', available: 6, stockMessage: 'In stock' },
    { _id: 'v-l-black', sku: 'X-L-BLACK', size: 'L', color: 'Black', colorHex: '#000000', available: 2, stockMessage: 'Only few left' },
    { _id: 'v-m-red', sku: 'X-M-RED', size: 'M', color: 'Red', colorHex: '#C62828', available: 5, stockMessage: 'In stock' },
  ],
  options: { sizes: ['S', 'M', 'L'], colors: [{ name: 'Black', hex: '#000000' }, { name: 'Red', hex: '#C62828' }] },
  sizeGuide: { title: 'T-Shirts Size Guide', columns: ['Size', 'Chest (in)'], rows: [['S', '36'], ['M', '38']] },
  related: [card({ _id: 'p2', name: 'Related Tee', slug: 'related-tee' })],
};

export const line = (over = {}) => ({
  productId: 'p1', variantId: 'v-m-black', slug: 'urbanweave-classic-t-shirt-1', name: 'UrbanWeave Classic T-Shirt',
  brand: 'UrbanWeave', image: 'https://img.test/1.png', size: 'M', color: 'Black', colorHex: '#000000',
  price: 799, mrp: 999, quantity: 2, lineTotal: 1598, maxQuantity: 6, issue: null, purchasable: true, ...over,
});

export const makeCart = (items = [], savedForLater = []) => {
  const ok = items.filter((i) => i.purchasable);
  const subtotal = ok.reduce((t, i) => t + i.lineTotal, 0);
  const shippingFee = subtotal === 0 || subtotal >= 1999 ? 0 : 99;
  return {
    items, savedForLater,
    itemCount: items.reduce((t, i) => t + i.quantity, 0),
    summary: { subtotal, savings: ok.reduce((t, i) => t + (i.mrp - i.price) * i.quantity, 0), shippingFee, total: subtotal + shippingFee, freeShippingAbove: 1999, note: 'Estimate only. The final total is calculated at checkout.' },
    canCheckout: items.length > 0 && items.every((i) => i.purchasable),
  };
};

export const address = (over = {}) => ({
  _id: 'a1', fullName: 'Rahul Shah', phone: '9876543210', line1: '12 Satellite Road', line2: '', landmark: 'Near Iscon Mall',
  city: 'Ahmedabad', state: 'Gujarat', pincode: '380015', type: 'home', isDefault: true, ...over,
});

export const order = (over = {}) => ({
  _id: 'o1', orderNumber: 'FCS-20261105-0001',
  items: [{ productId: 'p1', variantId: 'v-m-black', name: 'UrbanWeave Classic T-Shirt', sku: 'X-M-BLACK', size: 'M', color: 'Black', image: 'https://img.test/1.png', price: 799, mrp: 999, quantity: 2 }],
  shippingAddress: { fullName: 'Rahul Shah', phone: '9876543210', line1: '12 Satellite Road', city: 'Ahmedabad', state: 'Gujarat', pincode: '380015' },
  subtotal: 1598, discount: 0, shippingFee: 99, total: 1697, paymentMethod: 'cod', paymentStatus: 'pay_on_delivery', orderStatus: 'placed',
  statusHistory: [{ status: 'placed', at: '2026-11-05T10:00:00.000Z' }],
  estimatedDelivery: '2026-11-10T10:00:00.000Z', createdAt: '2026-11-05T10:00:00.000Z', ...over,
});
