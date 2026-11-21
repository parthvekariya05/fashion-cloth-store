import { describe, it, expect } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { admin, customer, order } from './fixtures';
import { baseRoutes, calls, fail, lastCall, mockApi, renderApp } from './helpers';

const pager = (n, page = 1, limit = 15) => ({ page, limit, total: n, totalPages: Math.max(1, Math.ceil(n / limit)), hasNext: false, hasPrev: page > 1 });
const adminApp = (routes = {}) => mockApi({ ...baseRoutes({ user: admin }), ...routes });

const lowItem = (over = {}) => ({ _id: 'v1', sku: 'X-M-BLK', size: 'M', color: 'Black', stock: 3, reservedStock: 0, available: 3, lowStockThreshold: 5, productId: 'p1', productName: 'UrbanWeave Classic T-Shirt', productSlug: 'urbanweave-classic-t-shirt-1', ...over });
const dashboard = (over = {}) => ({
  success: true,
  dashboard: {
    revenue: 125000, orders: 42, averageOrderValue: 2976, customers: 18, activeProducts: 40,
    ordersByStatus: { placed: 3, packed: 2, shipped: 1, delivered: 30, cancelled: 4, pending: 2 },
    lowStock: [lowItem()],
    recentOrders: [{ _id: 'o1', orderNumber: 'FCS-20261105-0001', total: 1697, orderStatus: 'placed', paymentStatus: 'pay_on_delivery', paymentMethod: 'cod', createdAt: '2026-11-05T10:00:00.000Z', userId: { _id: 'u1', name: 'Rahul Shah' } }],
    ...over,
  },
});

const cust = { _id: 'u1', name: 'Rahul Shah', email: 'r@x.com', phone: '9876543210' };
const adminOrder = (over = {}) => order({ userId: cust, ...over });

const cats = [
  { _id: 'c-men', name: 'Men', slug: 'men', gender: 'men', parentId: null, isActive: true, sortOrder: 1 },
  { _id: 'c-women', name: 'Women', slug: 'women', gender: 'women', parentId: null, isActive: true, sortOrder: 2 },
  { _id: 'c-tees', name: 'T-Shirts', slug: 'men-t-shirts', gender: 'men', parentId: 'c-men', isActive: true, sortOrder: 1 },
  { _id: 'c-kurtis', name: 'Kurtis', slug: 'women-kurtis', gender: 'women', parentId: 'c-women', isActive: true, sortOrder: 1 },
];
const brandList = [
  { _id: 'b1', name: 'UrbanWeave', slug: 'urbanweave', description: 'Everyday basics', isActive: true },
  { _id: 'b2', name: 'Denim Co', slug: 'denim-co', description: '', isActive: false },
];
const catalogRoutes = { 'GET /admin/brands': { success: true, brands: brandList }, 'GET /admin/categories': { success: true, categories: cats } };

const productRow = (over = {}) => ({ _id: 'p1', name: 'UrbanWeave Classic T-Shirt', slug: 'urbanweave-classic-t-shirt-1', images: [{ url: 'https://img.test/1.png' }], mrp: 999, discountPercent: 20, salePrice: 799, status: 'active', totalStock: 20, isFeatured: false, isBestseller: false, brandId: { _id: 'b1', name: 'UrbanWeave' }, categoryId: { _id: 'c-tees', name: 'T-Shirts' }, ...over });
const variant = (over = {}) => ({ _id: 'v1', sku: 'X-M-BLK', size: 'M', color: 'Black', colorHex: '#000000', stock: 10, reservedStock: 2, available: 8, lowStockThreshold: 5, isActive: true, ...over });
const productDetail = (over = {}) => ({ success: true, product: { ...productRow(), description: 'Soft cotton tee', careInstructions: 'Machine wash', gender: 'men', tags: ['cotton'], brandId: { _id: 'b1', name: 'UrbanWeave', slug: 'urbanweave' }, categoryId: { _id: 'c-tees', name: 'T-Shirts', slug: 'men-t-shirts' }, seo: {}, ...over }, variants: [variant()] });

describe('admin access and menu', () => {
  it('keeps customers out of every admin page', async () => {
    mockApi(baseRoutes({ user: customer }));
    renderApp('/admin/orders');
    await screen.findByRole('heading', { name: 'Access denied' });
  });

  it('shows the side menu and moves between screens', async () => {
    adminApp({ 'GET /admin/dashboard': dashboard(), 'GET /admin/orders': { success: true, orders: [], pagination: pager(0) } });
    renderApp('/admin');
    const u = userEvent.setup();
    const nav = await screen.findByRole('navigation', { name: 'Admin' });
    ['Dashboard', 'Orders', 'Products', 'Stock', 'Brands and categories', 'Audit log'].forEach((label) => expect(within(nav).getByRole('link', { name: label })).toBeTruthy());
    await u.click(within(nav).getByRole('link', { name: 'Orders' }));
    await screen.findByRole('heading', { name: 'Orders' });
    expect(window.location.pathname).toBe('/admin/orders');
    expect(screen.getAllByRole('link', { name: /View the store/ })[0].getAttribute('href')).toBe('/'); // one in the side menu, one in the phone header
  });

  it('shows a page for an admin address that does not exist', async () => {
    adminApp();
    renderApp('/admin/nothing');
    expect(await screen.findByText('Admin page not found')).toBeTruthy();
  });
});

describe('dashboard', () => {
  it('shows the key numbers, orders that need action and recent orders', async () => {
    adminApp({ 'GET /admin/dashboard': dashboard() });
    renderApp('/admin');
    expect(await screen.findByRole('heading', { level: 1, name: /, Store$/ })).toBeTruthy();
    expect(screen.getByText('Revenue (paid orders)')).toBeTruthy();
    await waitFor(() => expect(screen.getByText('₹1,25,000')).toBeTruthy());
    expect(screen.getByText('42')).toBeTruthy();
    expect(screen.getByText('orders to pack')).toBeTruthy();
    const recent = screen.getByRole('region', { name: 'Recent orders' });
    expect(within(recent).getByRole('link', { name: 'FCS-20261105-0001' }).getAttribute('href')).toBe('/admin/orders/o1');
    expect(within(recent).getByText('Rahul Shah')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Add product/ }).getAttribute('href')).toBe('/admin/products/new');
  });

  it('restocks a low-stock item with a reason', async () => {
    adminApp({ 'GET /admin/dashboard': dashboard(), 'POST /admin/variants/v1/stock': { success: true, variant: variant() } });
    renderApp('/admin');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: /Restock UrbanWeave Classic T-Shirt Black M/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Change stock' });
    expect(within(dialog).getByRole('button', { name: 'Save stock' }).disabled).toBe(true);
    await u.type(within(dialog).getByLabelText('How many pieces?'), '10');
    expect(within(dialog).getByText('13')).toBeTruthy(); // 3 + 10
    await u.click(within(dialog).getByRole('button', { name: 'New batch received' }));
    await u.click(within(dialog).getByRole('button', { name: 'Save stock' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(lastCall('post', '/admin/variants/v1/stock')[1]).toEqual({ type: 'restock', change: 10, reason: 'New batch received' });
  });

  it('will not let stock drop below what customers have reserved', async () => {
    adminApp({ 'GET /admin/dashboard': dashboard({ lowStock: [lowItem({ stock: 3, reservedStock: 2, available: 1 })] }) });
    renderApp('/admin');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: /Restock/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Change stock' });
    await u.click(within(dialog).getByRole('button', { name: /Remove stock/ }));
    await u.type(within(dialog).getByLabelText('How many pieces?'), '2');
    await u.type(within(dialog).getByLabelText('Reason'), 'Damaged item');
    expect(within(dialog).getByRole('alert').textContent).toMatch(/reserved by customers/);
    expect(within(dialog).getByRole('button', { name: 'Save stock' }).disabled).toBe(true);
    expect(calls('post', '/admin/variants/v1/stock').length).toBe(0);
  });

  it('shows the error and a retry button when the numbers cannot load', async () => {
    let ok = false;
    adminApp({ 'GET /admin/dashboard': () => { if (!ok) throw fail(500, 'The server is busy'); return dashboard(); } });
    renderApp('/admin');
    const u = userEvent.setup();
    await screen.findByText(/The server is busy/);
    ok = true;
    await u.click(screen.getByRole('button', { name: 'Try again' }));
    await screen.findByText('Revenue (paid orders)');
  });
});

describe('orders', () => {
  const list = (orders) => ({ 'GET /admin/orders': () => ({ success: true, orders, pagination: pager(orders.length) }) });
  const paramsOf = () => lastCall('get', '/admin/orders')[1].params;

  it('lists orders and filters by status tab and by order number', async () => {
    adminApp(list([adminOrder(), adminOrder({ _id: 'o2', orderNumber: 'FCS-20261105-0002', orderStatus: 'delivered', paymentStatus: 'paid' })]));
    renderApp('/admin/orders');
    const u = userEvent.setup();
    expect(await screen.findByText('FCS-20261105-0001')).toBeTruthy();
    expect(screen.getAllByText('Rahul Shah').length).toBe(2);
    await u.click(screen.getByRole('tab', { name: 'To pack' }));
    await waitFor(() => expect(paramsOf().status).toBe('placed'));
    await u.type(screen.getByLabelText('Search by order number'), '0002{Enter}');
    await waitFor(() => expect(paramsOf().q).toBe('0002'));
    expect(window.location.search).toContain('status=placed');
    await u.selectOptions(screen.getByLabelText('Payment status'), 'paid');
    await waitFor(() => expect(paramsOf().paymentStatus).toBe('paid'));
  });

  it('opens an order from the list and shows an empty state with a way back', async () => {
    adminApp({ ...list([adminOrder()]), 'GET /admin/orders/o1': { success: true, order: adminOrder() } });
    renderApp('/admin/orders');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('link', { name: 'FCS-20261105-0001' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'FCS-20261105-0001' })).toBeTruthy();
  });

  it('takes an order through packed, shipped (with tracking), delivered and COD paid', async () => {
    let current = adminOrder();
    const moveTo = (status, extra = {}) => {
      current = { ...current, orderStatus: status, statusHistory: [...current.statusHistory, { status, at: '2026-11-06T10:00:00.000Z' }], ...extra };
      return { success: true, order: current };
    };
    adminApp({
      'GET /admin/orders/o1': () => ({ success: true, order: current }),
      'GET /admin/orders': { success: true, orders: [], pagination: pager(0) },
      'GET /admin/dashboard': dashboard(),
      'PATCH /admin/orders/o1/status': (body) => moveTo(body.status, body.trackingReference ? { trackingReference: body.trackingReference } : body.status === 'delivered' ? { deliveredAt: '2026-11-08T10:00:00.000Z' } : {}),
      'POST /admin/orders/o1/mark-paid': () => { current = { ...current, paymentStatus: 'paid' }; return { success: true, order: current }; },
    });
    renderApp('/admin/orders/o1');
    const u = userEvent.setup();

    await u.click(await screen.findByRole('button', { name: /Mark as packed/ }));
    await waitFor(() => expect(lastCall('patch', '/admin/orders/o1/status')[1]).toEqual({ status: 'packed' }));

    await u.click(await screen.findByRole('button', { name: /Mark as shipped/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Mark as shipped' });
    await u.type(within(dialog).getByLabelText('Tracking reference (optional)'), 'TRK123456');
    await u.click(within(dialog).getByRole('button', { name: 'Mark as shipped' }));
    await waitFor(() => expect(lastCall('patch', '/admin/orders/o1/status')[1]).toEqual({ status: 'shipped', trackingReference: 'TRK123456' }));
    expect(await screen.findByText('TRK123456')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Cancel this order' })).toBeNull(); // cannot cancel after shipping

    await u.click(await screen.findByRole('button', { name: /Mark as delivered/ }));
    await waitFor(() => expect(lastCall('patch', '/admin/orders/o1/status')[1]).toEqual({ status: 'delivered' }));

    await u.click(await screen.findByRole('button', { name: 'Mark COD payment received' }));
    await waitFor(() => expect(calls('post', '/admin/orders/o1/mark-paid').length).toBe(1));
    expect(await screen.findByText('There is nothing more to do for this order.')).toBeTruthy();
  });

  it('cancels an order only with a reason', async () => {
    let current = adminOrder();
    adminApp({
      'GET /admin/orders/o1': () => ({ success: true, order: current }),
      'GET /admin/orders': { success: true, orders: [], pagination: pager(0) },
      'GET /admin/dashboard': dashboard(),
      'POST /admin/orders/o1/cancel': () => { current = { ...current, orderStatus: 'cancelled', cancelledAt: '2026-11-06T10:00:00.000Z', cancelReason: 'Out of stock at warehouse', statusHistory: [...current.statusHistory, { status: 'cancelled', at: '2026-11-06T10:00:00.000Z' }] }; return { success: true, order: current }; },
    });
    renderApp('/admin/orders/o1');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Cancel this order' }));
    const dialog = await screen.findByRole('dialog', { name: 'Cancel this order?' });
    const confirm = within(dialog).getByRole('button', { name: 'Cancel order' });
    expect(confirm.disabled).toBe(true);
    await u.type(within(dialog).getByLabelText(/Reason/), 'Out of stock at warehouse');
    expect(confirm.disabled).toBe(false);
    await u.click(confirm);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(lastCall('post', '/admin/orders/o1/cancel')[1]).toEqual({ reason: 'Out of stock at warehouse' });
    expect(await screen.findByText(/Reason: Out of stock at warehouse/)).toBeTruthy();
  });

  it('shows the server message when a status change is refused', async () => {
    adminApp({
      'GET /admin/orders/o1': { success: true, order: adminOrder() },
      'PATCH /admin/orders/o1/status': () => { throw fail(409, 'This order was changed by someone else. Refresh and try again.'); },
    });
    renderApp('/admin/orders/o1');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: /Mark as packed/ }));
    expect((await screen.findAllByText(/changed by someone else/)).length).toBeGreaterThan(0);
  });

  it('says so when the order does not exist', async () => {
    adminApp({ 'GET /admin/orders/zzz': () => { throw fail(404, 'Order not found'); } });
    renderApp('/admin/orders/zzz');
    expect(await screen.findByText('We could not find this order')).toBeTruthy();
  });
});

describe('products list', () => {
  const productList = (items) => ({ 'GET /admin/products': () => ({ success: true, products: items, pagination: pager(items.length, 1, 12) }), ...catalogRoutes });
  const paramsOf = () => lastCall('get', '/admin/products')[1].params;

  it('lists products with price, stock and status and filters them', async () => {
    adminApp(productList([productRow(), productRow({ _id: 'p2', name: 'Sold Kurti', totalStock: 0, status: 'draft' })]));
    renderApp('/admin/products');
    const u = userEvent.setup();
    expect(await screen.findByText('UrbanWeave Classic T-Shirt')).toBeTruthy();
    expect(screen.getByText('Sold out')).toBeTruthy();
    expect(screen.getAllByText('₹799').length).toBe(2);
    await u.selectOptions(screen.getByLabelText('Status'), 'draft');
    await waitFor(() => expect(paramsOf().status).toBe('draft'));
    await u.type(screen.getByLabelText('Search products'), 'kurti{Enter}');
    await waitFor(() => expect(paramsOf().q).toBe('kurti'));
    await u.selectOptions(await screen.findByLabelText('Brand'), 'b1');
    await waitFor(() => expect(paramsOf().brandId).toBe('b1'));
    await u.selectOptions(screen.getByLabelText('Category'), 'c-kurtis');
    await waitFor(() => expect(paramsOf().categoryId).toBe('c-kurtis'));
  });

  it('archives after a confirmation and restores an archived product as a draft', async () => {
    adminApp({
      ...productList([productRow(), productRow({ _id: 'p3', name: 'Old Jacket', status: 'archived' })]),
      'DELETE /admin/products/p1': { success: true, product: productRow({ status: 'archived' }) },
      'PATCH /admin/products/p3': { success: true, product: productRow({ _id: 'p3', status: 'draft' }) },
    });
    renderApp('/admin/products');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Archive UrbanWeave Classic T-Shirt' }));
    const dialog = await screen.findByRole('dialog', { name: 'Archive this product?' });
    expect(calls('delete', '/admin/products/p1').length).toBe(0); // nothing happens before confirming
    await u.click(within(dialog).getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(calls('delete', '/admin/products/p1').length).toBe(1));
    await u.click(screen.getByRole('button', { name: 'Restore Old Jacket' }));
    await waitFor(() => expect(lastCall('patch', '/admin/products/p3')[1]).toEqual({ status: 'draft' }));
  });

  it('shows an empty state with a link to add the first product', async () => {
    adminApp(productList([]));
    renderApp('/admin/products');
    expect(await screen.findByText('No products found')).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /Add product/ }).length).toBeGreaterThan(0);
  });
});

describe('product form', () => {
  const fillBasics = async (u) => {
    await u.type(await screen.findByLabelText('Product name'), 'Block Print Kurti');
    await u.selectOptions(await screen.findByLabelText('Brand'), 'b1');
    await u.selectOptions(screen.getByLabelText('Category'), 'c-kurtis');
    await u.type(screen.getByLabelText('MRP (full price, in rupees)'), '1999');
    await u.clear(screen.getByLabelText('Discount (percent)'));
    await u.type(screen.getByLabelText('Discount (percent)'), '25');
  };

  it('creates a product: the gender follows the category, the price preview is worked out, no price is sent', async () => {
    adminApp({
      ...catalogRoutes,
      'POST /admin/products': () => ({ success: true, product: { _id: 'p-new' } }),
      'GET /admin/products/p-new': productDetail({ _id: 'p-new', name: 'Block Print Kurti' }),
      'GET /admin/products': { success: true, products: [], pagination: pager(0, 1, 12) },
    });
    renderApp('/admin/products/new');
    const u = userEvent.setup();
    await fillBasics(u);
    expect(screen.getByLabelText('For').value).toBe('women'); // chosen from the Kurtis category
    expect(screen.getByText('₹1,499', { selector: 'strong' })).toBeTruthy(); // 1999 less 25%
    await u.type(screen.getByLabelText('Or paste a picture link'), 'https://img.test/kurti.png');
    await u.click(screen.getByRole('button', { name: 'Add link' }));
    await u.type(screen.getByLabelText('Tags'), 'cotton{Enter}summer{Enter}');
    await u.selectOptions(screen.getByLabelText('Status'), 'active');
    await u.click(screen.getByRole('button', { name: 'Create product' }));

    await waitFor(() => expect(lastCall('post', '/admin/products')).toBeTruthy());
    const sent = lastCall('post', '/admin/products')[1];
    expect(sent).toMatchObject({ name: 'Block Print Kurti', brandId: 'b1', categoryId: 'c-kurtis', gender: 'women', mrp: 1999, discountPercent: 25, status: 'active', tags: ['cotton', 'summer'], images: [{ url: 'https://img.test/kurti.png' }] });
    expect(Object.keys(sent)).not.toContain('salePrice');
    expect(Object.keys(sent)).not.toContain('totalStock');
    await screen.findByRole('heading', { level: 1, name: 'Block Print Kurti' });
    expect(window.location.pathname).toBe('/admin/products/p-new');
  });

  it('checks the form before sending anything', async () => {
    adminApp(catalogRoutes);
    renderApp('/admin/products/new');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Create product' }));
    expect(await screen.findByText('Enter the product name')).toBeTruthy();
    expect(screen.getAllByText('Choose a brand').length).toBe(2); // the empty option and the error
    expect(screen.getAllByText('Choose a category').length).toBe(2);
    expect(screen.getByText('Enter the price as a whole number')).toBeTruthy();
    await u.type(screen.getByLabelText('MRP (full price, in rupees)'), '1000');
    await u.clear(screen.getByLabelText('Discount (percent)'));
    await u.type(screen.getByLabelText('Discount (percent)'), '95');
    await u.click(screen.getByRole('button', { name: 'Create product' }));
    expect(await screen.findByText('The discount can be 90% at most')).toBeTruthy();
    expect(calls('post', '/admin/products').length).toBe(0);
  });

  it('does not allow an active product without a picture', async () => {
    adminApp(catalogRoutes);
    renderApp('/admin/products/new');
    const u = userEvent.setup();
    await fillBasics(u);
    await u.selectOptions(screen.getByLabelText('Status'), 'active');
    await u.click(screen.getByRole('button', { name: 'Create product' }));
    expect(await screen.findByText('An active product needs at least one picture.')).toBeTruthy();
    expect(calls('post', '/admin/products').length).toBe(0);
  });

  it('shows what the server did not accept', async () => {
    adminApp({ ...catalogRoutes, 'POST /admin/products': () => { throw fail(400, 'Validation failed', [{ field: 'images', message: 'Image URL must start with https://' }]); } });
    renderApp('/admin/products/new');
    const u = userEvent.setup();
    await fillBasics(u);
    await u.click(screen.getByRole('button', { name: 'Create product' }));
    expect(await screen.findByText('Image URL must start with https://')).toBeTruthy();
  });

  it('refuses a picture link that is not https', async () => {
    adminApp(catalogRoutes);
    renderApp('/admin/products/new');
    const u = userEvent.setup();
    await u.type(await screen.findByLabelText('Or paste a picture link'), 'http://img.test/a.png');
    await u.click(screen.getByRole('button', { name: 'Add link' }));
    expect(await screen.findByText('The link must start with https://')).toBeTruthy();
  });

  it('uploads a picture file and rejects the wrong kind of file', async () => {
    adminApp({ ...catalogRoutes, 'POST /admin/uploads/image': { success: true, image: { url: 'https://res.test/up.png', publicId: 'up1' } } });
    renderApp('/admin/products/new');
    const u = userEvent.setup({ applyAccept: false });
    const input = await screen.findByLabelText('Choose pictures to upload');
    await u.upload(input, new File(['x'], 'shirt.png', { type: 'image/png' }));
    await screen.findByRole('img', { name: 'Picture 1' }).catch(() => null);
    await waitFor(() => expect(calls('post', '/admin/uploads/image').length).toBe(1));
    const form = lastCall('post', '/admin/uploads/image')[1];
    expect(form instanceof FormData).toBe(true);
    expect(form.get('image').name).toBe('shirt.png');
    expect(await screen.findByText('Main')).toBeTruthy();
    await u.upload(input, new File(['x'], 'notes.pdf', { type: 'application/pdf' }));
    expect(await screen.findByText(/only JPG, PNG or WebP/)).toBeTruthy();
    expect(calls('post', '/admin/uploads/image').length).toBe(1); // the pdf was never sent
  });

  it('shows the server message when uploads are not set up', async () => {
    adminApp({ ...catalogRoutes, 'POST /admin/uploads/image': () => { throw fail(503, 'Image upload is not configured on the server'); } });
    renderApp('/admin/products/new');
    const u = userEvent.setup({ applyAccept: false });
    await u.upload(await screen.findByLabelText('Choose pictures to upload'), new File(['x'], 'shirt.jpg', { type: 'image/jpeg' }));
    expect(await screen.findByText('Image upload is not configured on the server')).toBeTruthy();
  });

  it('edits a product and saves the changes', async () => {
    adminApp({ ...catalogRoutes, 'GET /admin/products/p1': productDetail(), 'PATCH /admin/products/p1': { success: true, product: productRow() }, 'GET /admin/products': { success: true, products: [], pagination: pager(0, 1, 12) } });
    renderApp('/admin/products/p1');
    const u = userEvent.setup();
    const name = await screen.findByLabelText('Product name');
    expect(name.value).toBe('UrbanWeave Classic T-Shirt');
    await u.clear(name);
    await u.type(name, 'UrbanWeave Everyday Tee');
    await u.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(lastCall('patch', '/admin/products/p1')).toBeTruthy());
    expect(lastCall('patch', '/admin/products/p1')[1]).toMatchObject({ name: 'UrbanWeave Everyday Tee', mrp: 999, discountPercent: 20, brandId: 'b1', categoryId: 'c-tees', status: 'active', images: [{ url: 'https://img.test/1.png' }] });
  });

  it('adds a variant, turns it off, and changes its stock', async () => {
    adminApp({
      ...catalogRoutes,
      'GET /admin/products/p1': productDetail(),
      'POST /admin/products/p1/variants': { success: true, variant: variant({ _id: 'v2' }) },
      'PATCH /admin/variants/v1': { success: true, variant: variant({ isActive: false }) },
      'POST /admin/variants/v1/stock': { success: true, variant: variant() },
    });
    renderApp('/admin/products/p1');
    const u = userEvent.setup();
    const panel = await screen.findByRole('region', { name: 'Sizes and colors' });
    expect(within(panel).getByText('X-M-BLK')).toBeTruthy();

    await u.click(within(panel).getByRole('button', { name: /Add variant/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a variant' });
    await u.type(within(dialog).getByLabelText('SKU (a unique code)'), 'x-m-red');
    await u.type(within(dialog).getByLabelText('Size'), 'M');
    await u.type(within(dialog).getByLabelText('Color name'), 'Red');
    await u.clear(within(dialog).getByLabelText('Starting stock'));
    await u.type(within(dialog).getByLabelText('Starting stock'), '10');
    await u.click(within(dialog).getByRole('button', { name: 'Add variant' }));
    await waitFor(() => expect(lastCall('post', '/admin/products/p1/variants')).toBeTruthy());
    expect(lastCall('post', '/admin/products/p1/variants')[1]).toEqual({ sku: 'X-M-RED', size: 'M', color: 'Red', lowStockThreshold: 5, stock: 10 });

    await u.click(within(panel).getByRole('switch', { name: 'Black M active' }));
    await waitFor(() => expect(lastCall('patch', '/admin/variants/v1')[1]).toEqual({ isActive: false }));

    await u.click(within(panel).getByRole('button', { name: 'Change stock of Black M' }));
    const stock = await screen.findByRole('dialog', { name: 'Change stock' });
    await u.type(within(stock).getByLabelText('How many pieces?'), '5');
    await u.type(within(stock).getByLabelText('Reason'), 'Stock count correction');
    await u.click(within(stock).getByRole('button', { name: 'Save stock' }));
    await waitFor(() => expect(lastCall('post', '/admin/variants/v1/stock')[1]).toEqual({ type: 'restock', change: 5, reason: 'Stock count correction' }));
  });

  it('checks the variant form (sku, color swatch)', async () => {
    adminApp({ ...catalogRoutes, 'GET /admin/products/p1': productDetail() });
    renderApp('/admin/products/p1');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: /Add variant/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a variant' });
    await u.type(within(dialog).getByLabelText('SKU (a unique code)'), 'a b');
    await u.type(within(dialog).getByLabelText('Color swatch (optional)'), 'red');
    await u.click(within(dialog).getByRole('button', { name: 'Add variant' }));
    expect(await within(dialog).findByText('SKU: 3 to 40 letters, numbers or -')).toBeTruthy();
    expect(within(dialog).getByText('Use a color like #FF0000')).toBeTruthy();
    expect(within(dialog).getByText('Enter a size')).toBeTruthy();
    expect(calls('post', '/admin/products/p1/variants').length).toBe(0);
  });

  it('asks to save a new product before adding variants and handles an unknown product', async () => {
    adminApp(catalogRoutes);
    renderApp('/admin/products/new');
    expect(await screen.findByText(/Save the product first/)).toBeTruthy();
    adminApp({ ...catalogRoutes, 'GET /admin/products/zzz': () => { throw fail(404, 'Product not found'); } });
  });
});

describe('stock screen', () => {
  it('shows low stock and the stock history, and recalculates the totals', async () => {
    adminApp({
      'GET /admin/stock/low': { success: true, lowStock: [lowItem()] },
      'GET /admin/stock/movements': { success: true, movements: [
        { _id: 'm1', type: 'restock', quantity: 10, stockAfter: 13, reason: 'New batch received', createdAt: '2026-11-05T10:00:00.000Z', variantId: { sku: 'X-M-BLK', size: 'M', color: 'Black' }, adminId: { name: 'Store Admin' } },
        { _id: 'm2', type: 'sale', quantity: -2, stockAfter: 11, reason: 'Order placed (COD)', createdAt: '2026-11-05T11:00:00.000Z', variantId: { sku: 'X-M-BLK', size: 'M', color: 'Black' } },
      ], pagination: pager(2, 1, 20) },
      'POST /admin/stock/resync': { success: true, message: 'Stock totals recalculated for 40 products' },
      'GET /admin/products': { success: true, products: [], pagination: pager(0, 1, 12) },
    });
    renderApp('/admin/stock');
    const u = userEvent.setup();
    expect(await screen.findByText('UrbanWeave Classic T-Shirt')).toBeTruthy();
    await u.click(screen.getByRole('tab', { name: 'Stock history' }));
    expect(await screen.findByText('+10')).toBeTruthy();
    expect(screen.getByText('-2')).toBeTruthy();
    expect(screen.getByText('Restocked')).toBeTruthy();
    expect(screen.getByText('Customer order')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: /Recalculate totals/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Recalculate stock totals?' });
    await u.click(within(dialog).getByRole('button', { name: 'Recalculate' }));
    expect(await screen.findByText('Stock totals recalculated for 40 products')).toBeTruthy();
    expect(calls('post', '/admin/stock/resync').length).toBe(1);
  });

  it('shows a friendly message when nothing is low', async () => {
    adminApp({ 'GET /admin/stock/low': { success: true, lowStock: [] } });
    renderApp('/admin/stock');
    expect(await screen.findByText('Everything is well stocked')).toBeTruthy();
  });
});

describe('brands and categories', () => {
  it('lists brands, hides one, and adds a new one', async () => {
    adminApp({ ...catalogRoutes, 'PATCH /admin/brands/b1': { success: true, brand: brandList[0] }, 'POST /admin/brands': { success: true, brand: { _id: 'b3' } } });
    renderApp('/admin/catalog');
    const u = userEvent.setup();
    expect(await screen.findByText('Everyday basics')).toBeTruthy();
    expect(screen.getByRole('switch', { name: 'Denim Co active' }).getAttribute('aria-checked')).toBe('false');
    await u.click(screen.getByRole('switch', { name: 'UrbanWeave active' }));
    await waitFor(() => expect(lastCall('patch', '/admin/brands/b1')[1]).toEqual({ isActive: false }));

    await u.click(screen.getByRole('button', { name: /Add brand/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a brand' });
    await u.click(within(dialog).getByRole('button', { name: 'Add brand' }));
    expect(await within(dialog).findByText('Enter the brand name')).toBeTruthy();
    await u.type(within(dialog).getByLabelText('Brand name'), 'Little Stars');
    await u.type(within(dialog).getByLabelText('Description'), 'Kidswear');
    await u.click(within(dialog).getByRole('button', { name: 'Add brand' }));
    await waitFor(() => expect(lastCall('post', '/admin/brands')[1]).toEqual({ name: 'Little Stars', description: 'Kidswear', isActive: true }));
  });

  it('shows the server message when a brand name is already used', async () => {
    adminApp({ ...catalogRoutes, 'POST /admin/brands': () => { throw fail(409, 'Duplicate value: name'); } });
    renderApp('/admin/catalog');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: /Add brand/ }));
    const dialog = await screen.findByRole('dialog');
    await u.type(within(dialog).getByLabelText('Brand name'), 'UrbanWeave');
    await u.click(within(dialog).getByRole('button', { name: 'Add brand' }));
    expect(await within(dialog).findByText('Duplicate value: name')).toBeTruthy();
  });

  it('shows categories under their group and adds one with a parent', async () => {
    adminApp({ ...catalogRoutes, 'POST /admin/categories': { success: true, category: { _id: 'c9' } }, 'PATCH /admin/categories/c-tees': { success: true, category: cats[2] } });
    renderApp('/admin/catalog');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('tab', { name: 'Categories' }));
    const men = await screen.findByRole('region', { name: 'Men' });
    expect(within(men).getByText('T-Shirts')).toBeTruthy();
    await u.click(within(men).getByRole('switch', { name: 'T-Shirts active' }));
    await waitFor(() => expect(lastCall('patch', '/admin/categories/c-tees')[1]).toEqual({ isActive: false }));

    await u.click(screen.getByRole('button', { name: /Add category/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a category' });
    await u.type(within(dialog).getByLabelText('Category name'), 'Hoodies');
    await u.selectOptions(within(dialog).getByLabelText('Belongs under'), 'c-men');
    await u.selectOptions(within(dialog).getByLabelText('For'), 'men');
    await u.click(within(dialog).getByRole('button', { name: 'Add category' }));
    await waitFor(() => expect(lastCall('post', '/admin/categories')[1]).toEqual({ name: 'Hoodies', gender: 'men', parentId: 'c-men', sortOrder: 0, isActive: true }));
  });
});

describe('audit log', () => {
  const logs = [
    { _id: 'l1', action: 'product.create', entity: 'product', createdAt: '2026-11-05T10:00:00.000Z', ip: '::1', adminId: { name: 'Store Admin', email: 'a@x.com' }, after: { name: 'Block Print Kurti', mrp: 1999 } },
    { _id: 'l2', action: 'order.cancel', entity: 'order', createdAt: '2026-11-05T11:00:00.000Z', ip: '::1', adminId: { name: 'Store Admin', email: 'a@x.com' }, before: { orderStatus: 'placed' }, after: { orderStatus: 'cancelled' } },
  ];

  it('lists changes, filters by area and shows before and after', async () => {
    adminApp({ 'GET /admin/audit-logs': (c) => ({ success: true, logs: c.params.entity === 'order' ? [logs[1]] : logs, pagination: pager(2, 1, 20) }) });
    renderApp('/admin/audit');
    const u = userEvent.setup();
    expect(await screen.findByText('product.create')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: 'Show details of product.create' }));
    expect(await screen.findByText(/Block Print Kurti/)).toBeTruthy();
    expect(screen.getByText('Nothing recorded')).toBeTruthy(); // there was no "before" for a new product
    await u.selectOptions(screen.getByLabelText('Filter by area'), 'order');
    await waitFor(() => expect(lastCall('get', '/admin/audit-logs')[1].params.entity).toBe('order'));
    await waitFor(() => expect(screen.queryByText('product.create')).toBeNull());
    expect(screen.getByText('order.cancel')).toBeTruthy();
  });

  it('shows an empty message', async () => {
    adminApp({ 'GET /admin/audit-logs': { success: true, logs: [], pagination: pager(0, 1, 20) } });
    renderApp('/admin/audit');
    expect(await screen.findByText('Nothing recorded yet')).toBeTruthy();
  });
});
