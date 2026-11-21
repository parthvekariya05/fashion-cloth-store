import { describe, it, expect } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import api from '../src/api/client';
import { address, line, makeCart, order } from './fixtures';
import { calls, fail, lastCall, loggedIn, mockApi, renderApp, baseRoutes } from './helpers';

const twoShirts = () => makeCart([line()]);

describe('cart page', () => {
  const cartPage = (cart = twoShirts(), extra = {}) => mockApi({ ...baseRoutes({ cart }), ...extra });

  it('shows the lines and the totals worked out by the server', async () => {
    cartPage();
    renderApp('/cart');
    expect(await screen.findByRole('heading', { name: 'Your cart' })).toBeTruthy();
    expect(screen.getByText('UrbanWeave Classic T-Shirt')).toBeTruthy();
    expect(screen.getByText('Black / Size M')).toBeTruthy();
    const summary = screen.getByRole('complementary', { name: 'Order summary' });
    await waitFor(() => expect(within(summary).getByText('₹1,697')).toBeTruthy()); // 1598 + 99 shipping
    expect(within(summary).getByText('-₹400')).toBeTruthy(); // savings
    expect(within(summary).getByText(/Add ₹401 more to get free shipping/)).toBeTruthy();
  });

  it('shows the item count on the header cart button', async () => {
    cartPage();
    renderApp('/cart');
    expect(await screen.findByRole('button', { name: 'Open cart, 2 items' })).toBeTruthy();
  });

  it('changes the quantity on the server', async () => {
    cartPage(twoShirts(), { 'PATCH /cart/items/v-m-black': () => ({ success: true, cart: makeCart([line({ quantity: 3, lineTotal: 2397 })]) }) });
    renderApp('/cart');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Increase quantity' }));
    await waitFor(() => expect(lastCall('patch', '/cart/items/v-m-black')[1]).toEqual({ quantity: 3 }));
    const summary = screen.getByRole('complementary', { name: 'Order summary' });
    await waitFor(() => expect(within(summary).getAllByText('₹2,397').length).toBe(2)); // subtotal and total are the same when shipping is free
    expect(within(summary).getAllByText('Free').length).toBeGreaterThan(0); // above 1999
  });

  it('removes an item and shows the empty cart', async () => {
    cartPage(twoShirts(), { 'DELETE /cart/items/v-m-black': { success: true, cart: makeCart() } });
    renderApp('/cart');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Remove UrbanWeave Classic T-Shirt' }));
    expect(await screen.findByText('Your cart is empty')).toBeTruthy();
    expect(calls('delete', '/cart/items/v-m-black').length).toBe(1);
  });

  it('saves for later and moves back', async () => {
    const saved = makeCart([], [line()]);
    cartPage(twoShirts(), {
      'POST /cart/items/v-m-black/save-for-later': { success: true, cart: saved },
      'POST /cart/saved/v-m-black/move-to-cart': { success: true, cart: twoShirts() },
    });
    renderApp('/cart');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: /Save for later/ }));
    expect(await screen.findByText('Saved for later (1)')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: 'Move to cart' }));
    await waitFor(() => expect(screen.queryByText(/Saved for later/)).toBeNull());
    expect(screen.getByText('UrbanWeave Classic T-Shirt')).toBeTruthy();
  });

  it('blocks checkout while an item has a problem', async () => {
    cartPage(makeCart([line({ issue: 'Only 1 left', purchasable: false, maxQuantity: 1 })]));
    renderApp('/cart');
    expect(await screen.findByText(/Only 1 left/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Proceed to checkout' }).disabled).toBe(true);
    expect(screen.getByText(/Fix the items marked in red/)).toBeTruthy();
  });

  it('links to checkout when everything is fine', async () => {
    cartPage();
    renderApp('/cart');
    const link = await screen.findByRole('link', { name: 'Proceed to checkout' });
    expect(link.getAttribute('href')).toBe('/checkout');
  });

  it('shows an empty cart with a way back to the shop', async () => {
    cartPage(makeCart());
    renderApp('/cart');
    expect(await screen.findByText('Your cart is empty')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Start shopping' }).getAttribute('href')).toBe('/shop');
  });
});

describe('checkout', () => {
  const addresses = [address()];
  const checkout = (extra = {}) =>
    mockApi(
      loggedIn({
        cart: twoShirts(),
        routes: {
          'GET /addresses': { success: true, addresses },
          'POST /orders': () => ({ success: true, duplicate: false, order: order() }),
          'GET /orders/o1': { success: true, order: order() },
          'GET /orders': { success: true, orders: [], pagination: { page: 1, limit: 8, total: 0, totalPages: 1, hasNext: false, hasPrev: false } },
          ...extra,
        },
      })
    );

  it('places a cash on delivery order and shows the thank-you page', async () => {
    checkout();
    renderApp('/checkout');
    const u = userEvent.setup();
    expect(await screen.findByRole('heading', { name: 'Checkout' })).toBeTruthy();
    expect(await screen.findByRole('radio', { name: /Rahul Shah/ })).toBeTruthy();
    expect(screen.getByRole('radio', { name: /Rahul Shah/ }).checked).toBe(true); // the default address is chosen
    await u.click(screen.getByRole('button', { name: 'Place order' }));
    await screen.findByRole('heading', { name: 'Thank you, Rahul!' });

    const [, body, config] = lastCall('post', '/orders');
    expect(body).toEqual({ addressId: 'a1', paymentMethod: 'cod' });
    expect(config.headers['Idempotency-Key']).toMatch(/^[A-Za-z0-9_-]{16,100}$/);
    expect(window.location.pathname).toBe('/order-success/o1');
    expect(screen.getByText('FCS-20261105-0001')).toBeTruthy();
  });

  it('the price shown comes from the server and is never sent by the page', async () => {
    checkout();
    renderApp('/checkout');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Place order' }));
    await screen.findByRole('heading', { name: 'Thank you, Rahul!' });
    expect(JSON.stringify(lastCall('post', '/orders')[1])).not.toMatch(/price|total|amount/i);
  });

  it('online payment goes to the practice payment page and then to the thank-you page', async () => {
    let paid = false;
    const pending = order({ _id: 'o2', orderStatus: 'pending', paymentMethod: 'upi', paymentStatus: 'pending', payBy: new Date(Date.now() + 10 * 60_000).toISOString() });
    checkout({
      'POST /orders': () => ({ success: true, duplicate: false, order: pending }),
      'GET /orders/o2': () => ({ success: true, order: paid ? order({ _id: 'o2', paymentMethod: 'upi', paymentStatus: 'paid' }) : pending }),
      'POST /orders/o2/pay-demo': () => { paid = true; return { success: true, order: order({ _id: 'o2', paymentMethod: 'upi', paymentStatus: 'paid' }) }; },
    });
    renderApp('/checkout');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('radio', { name: /UPI/ }));
    expect(screen.getByText(/Demo mode: you will see a practice payment screen/)).toBeTruthy();
    await u.click(screen.getByRole('button', { name: 'Continue to payment' }));
    expect(await screen.findByText(/Demo payment, no real money is charged/)).toBeTruthy();
    expect(lastCall('post', '/orders')[1].paymentMethod).toBe('upi');
    expect(screen.getByText(/left to pay/)).toBeTruthy();
    await u.click(screen.getByRole('button', { name: /Pay ₹1,697 now/ }));
    await screen.findByRole('heading', { name: 'Thank you, Rahul!' });
    expect(lastCall('post', '/orders/o2/pay-demo')[1]).toEqual({ outcome: 'success' });
  });

  it('a failed practice payment shows the message and lets the customer try again', async () => {
    const pending = order({ _id: 'o2', orderStatus: 'pending', paymentMethod: 'card', paymentStatus: 'pending', payBy: new Date(Date.now() + 10 * 60_000).toISOString() });
    checkout({
      'POST /orders': { success: true, duplicate: false, order: pending },
      'GET /orders/o2': { success: true, order: pending },
      'POST /orders/o2/pay-demo': () => { throw fail(402, 'Payment failed (demo). You can try again.'); },
    });
    renderApp('/checkout');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('radio', { name: /Credit or debit card/ }));
    await u.click(screen.getByRole('button', { name: 'Continue to payment' }));
    await u.click(await screen.findByRole('button', { name: 'Try a failed payment' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Payment failed (demo). You can try again.');
    expect(lastCall('post', '/orders/o2/pay-demo')[1]).toEqual({ outcome: 'failure' });
    expect(screen.getByRole('button', { name: /Pay ₹1,697 now/ }).disabled).toBe(false);
  });

  it('shows a stock problem from the server and stays on the page', async () => {
    checkout({ 'POST /orders': () => { throw fail(409, 'Not enough stock for UrbanWeave Classic T-Shirt (M, Black)'); } });
    renderApp('/checkout');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Place order' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/Not enough stock/);
    expect(window.location.pathname).toBe('/checkout');
  });

  it('uses the same checkout key when the first try fails, so one order can never become two', async () => {
    let attempts = 0;
    checkout({ 'POST /orders': () => { attempts += 1; if (attempts === 1) throw { request: {} }; return { success: true, duplicate: false, order: order() }; } });
    renderApp('/checkout');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Place order' }));
    expect(await screen.findByText(/Cannot reach the server/)).toBeTruthy();
    await u.click(screen.getByRole('button', { name: 'Place order' }));
    await screen.findByRole('heading', { name: 'Thank you, Rahul!' });
    const keys = calls('post', '/orders').map((c) => c[2].headers['Idempotency-Key']);
    expect(keys.length).toBe(2);
    expect(keys[0]).toBe(keys[1]);
  });

  it('needs an address before ordering', async () => {
    checkout({ 'GET /addresses': { success: true, addresses: [] } });
    renderApp('/checkout');
    const u = userEvent.setup();
    expect(await screen.findByText('Add your delivery address')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: 'Place order' }));
    expect(await screen.findByText('Please choose or add a delivery address.')).toBeTruthy();
    expect(calls('post', '/orders').length).toBe(0);
  });

  it('adds a new address in a window and selects it', async () => {
    const created = address({ _id: 'a9', fullName: 'Priya Patel', phone: '9123456780', city: 'Surat', pincode: '395007', isDefault: false });
    let list = [address()];
    checkout({
      'GET /addresses': () => ({ success: true, addresses: list }),
      'POST /addresses': () => { list = [...list, created]; return { success: true, address: created }; },
    });
    renderApp('/checkout');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: /Add new/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a delivery address' });
    await u.type(within(dialog).getByLabelText('Full name'), 'Priya Patel');
    await u.type(within(dialog).getByLabelText('Mobile number'), '9123456780');
    await u.type(within(dialog).getByLabelText('House number and street'), '45 Ring Road');
    await u.type(within(dialog).getByLabelText('City'), 'Surat');
    await u.type(within(dialog).getByLabelText('Pincode'), '395007');
    await u.selectOptions(within(dialog).getByLabelText('State'), 'Gujarat');
    await u.click(within(dialog).getByRole('button', { name: 'Save address' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(lastCall('post', '/addresses')[1]).toMatchObject({ fullName: 'Priya Patel', phone: '9123456780', pincode: '395007', state: 'Gujarat', type: 'home' });
    expect(screen.getByRole('radio', { name: /Priya Patel/ }).checked).toBe(true);
  });

  it('the address form rejects a bad pincode and mobile number', async () => {
    checkout({ 'GET /addresses': { success: true, addresses: [] } });
    renderApp('/checkout');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: /Add new/ }));
    const dialog = await screen.findByRole('dialog');
    await u.type(within(dialog).getByLabelText('Mobile number'), '1234567890');
    await u.type(within(dialog).getByLabelText('Pincode'), '012345');
    await u.click(within(dialog).getByRole('button', { name: 'Save address' }));
    expect(await within(dialog).findByText('Enter a valid 10-digit mobile number')).toBeTruthy();
    expect(within(dialog).getByText('Enter a valid 6-digit pincode')).toBeTruthy();
    expect(calls('post', '/addresses').length).toBe(0);
  });

  it('has nothing to check out when the cart is empty', async () => {
    mockApi(loggedIn({ cart: makeCart(), routes: { 'GET /addresses': { success: true, addresses } } }));
    renderApp('/checkout');
    expect(await screen.findByText('Nothing to check out')).toBeTruthy();
  });

  it('will not place an order while the cart has a problem', async () => {
    mockApi(loggedIn({ cart: makeCart([line({ issue: 'Out of stock', purchasable: false })]), routes: { 'GET /addresses': { success: true, addresses } } }));
    renderApp('/checkout');
    expect(await screen.findByText(/Some items in your cart need attention/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Place order' }).disabled).toBe(true);
    expect(api.post).not.toHaveBeenCalled();
  });
});
