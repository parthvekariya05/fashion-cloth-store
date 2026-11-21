import { describe, it, expect } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { address, card, order } from './fixtures';
import { baseRoutes, calls, fail, lastCall, loggedIn, mockApi, renderApp } from './helpers';

const page = (orders) => ({ success: true, orders, pagination: { page: 1, limit: 8, total: orders.length, totalPages: 1, hasNext: false, hasPrev: false } });

describe('orders', () => {
  it('lists orders with their status', async () => {
    mockApi(loggedIn({ routes: { 'GET /orders': page([order(), order({ _id: 'o2', orderNumber: 'FCS-20261105-0002', orderStatus: 'delivered' })]) } }));
    renderApp('/account/orders');
    expect(await screen.findByText('FCS-20261105-0001')).toBeTruthy();
    expect(screen.getByText('FCS-20261105-0002')).toBeTruthy();
    expect(screen.getByText('Order placed')).toBeTruthy();
    expect(screen.getByText('Delivered')).toBeTruthy();
  });

  it('opens /account on the orders tab', async () => {
    mockApi(loggedIn({ routes: { 'GET /orders': page([]) } }));
    renderApp('/account');
    expect(await screen.findByText('No orders yet')).toBeTruthy();
    expect(window.location.pathname).toBe('/account/orders');
  });

  it('shows the progress line and cancels an order that has not shipped', async () => {
    mockApi(loggedIn({
      routes: {
        'GET /orders/o1': { success: true, order: order() },
        'GET /orders': page([]),
        'POST /orders/o1/cancel': () => ({ success: true, order: order({ orderStatus: 'cancelled', cancelledAt: '2026-11-05T12:00:00.000Z', cancelReason: 'Changed my mind', statusHistory: [{ status: 'placed', at: '2026-11-05T10:00:00.000Z' }, { status: 'cancelled', at: '2026-11-05T12:00:00.000Z' }] }) }),
      },
    }));
    renderApp('/account/orders/o1');
    const u = userEvent.setup();
    expect(await screen.findByRole('heading', { name: 'FCS-20261105-0001' })).toBeTruthy();
    const progress = screen.getByRole('region', { name: 'Order progress' });
    ['Order placed', 'Packed', 'Shipped', 'Delivered'].forEach((s) => expect(within(progress).getByText(s)).toBeTruthy());
    await u.click(screen.getByRole('button', { name: 'Cancel this order' }));
    const dialog = await screen.findByRole('dialog', { name: 'Cancel this order?' });
    await u.type(within(dialog).getByLabelText('Reason (optional)'), 'Changed my mind');
    await u.click(within(dialog).getByRole('button', { name: 'Yes, cancel it' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(lastCall('post', '/orders/o1/cancel')[1]).toEqual({ reason: 'Changed my mind' });
    expect(await screen.findByText(/Reason: Changed my mind/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Cancel this order' })).toBeNull();
  });

  it('does not offer cancelling once the order has shipped', async () => {
    mockApi(loggedIn({ routes: { 'GET /orders/o3': { success: true, order: order({ _id: 'o3', orderStatus: 'shipped', trackingReference: 'TRK123456', statusHistory: [{ status: 'placed', at: '2026-11-05T10:00:00.000Z' }, { status: 'packed', at: '2026-11-05T11:00:00.000Z' }, { status: 'shipped', at: '2026-11-06T09:00:00.000Z' }] }) } } }));
    renderApp('/account/orders/o3');
    expect(await screen.findByText('TRK123456')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Cancel this order' })).toBeNull();
  });

  it('shows the server message if cancelling is no longer possible', async () => {
    mockApi(loggedIn({ routes: { 'GET /orders/o1': { success: true, order: order() }, 'POST /orders/o1/cancel': () => { throw fail(409, 'This order can no longer be cancelled'); } } }));
    renderApp('/account/orders/o1');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Cancel this order' }));
    const dialog = await screen.findByRole('dialog');
    await u.click(within(dialog).getByRole('button', { name: 'Yes, cancel it' }));
    expect(await within(dialog).findByText('This order can no longer be cancelled')).toBeTruthy();
  });

  it('offers payment for an order that is still waiting for it', async () => {
    mockApi(loggedIn({ routes: { 'GET /orders/o4': { success: true, order: order({ _id: 'o4', orderStatus: 'pending', paymentMethod: 'upi', paymentStatus: 'pending', statusHistory: [{ status: 'pending', at: '2026-11-05T10:00:00.000Z' }] }) } } }));
    renderApp('/account/orders/o4');
    const link = await screen.findByRole('link', { name: 'Pay now' });
    expect(link.getAttribute('href')).toBe('/pay/o4');
  });

  it('says so when an order does not exist (or belongs to someone else)', async () => {
    mockApi(loggedIn({ routes: { 'GET /orders/zzz': () => { throw fail(404, 'Order not found'); } } }));
    renderApp('/account/orders/zzz');
    expect(await screen.findByText('We could not find this order')).toBeTruthy();
  });
});

describe('addresses', () => {
  it('lists, changes the default and deletes', async () => {
    let list = [address(), address({ _id: 'a2', fullName: 'Priya Patel', city: 'Surat', isDefault: false, type: 'work' })];
    mockApi(loggedIn({
      routes: {
        'GET /addresses': () => ({ success: true, addresses: list }),
        'PATCH /addresses/a2': () => { list = list.map((a) => ({ ...a, isDefault: a._id === 'a2' })); return { success: true, address: list[1] }; },
        'DELETE /addresses/a1': () => { list = list.filter((a) => a._id !== 'a1'); return { success: true }; },
      },
    }));
    renderApp('/account/addresses');
    const u = userEvent.setup();
    expect(await screen.findByText('Priya Patel')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: 'Make default' }));
    await waitFor(() => expect(lastCall('patch', '/addresses/a2')[1]).toEqual({ isDefault: true }));
    const priya = (await screen.findByText('Priya Patel')).closest('li');
    await waitFor(() => expect(within(priya).getByText('Default')).toBeTruthy()); // the badge moved to the new default
    expect(within(screen.getByText('Rahul Shah').closest('li')).queryByText('Default')).toBeNull();
    await u.click(screen.getAllByRole('button', { name: /Delete/ })[0]);
    const dialog = await screen.findByRole('dialog', { name: 'Delete this address?' });
    await u.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(screen.queryByText('Rahul Shah')).toBeNull());
    expect(calls('delete', '/addresses/a1').length).toBe(1);
  });

  it('shows the profile and the way to change the password', async () => {
    mockApi(loggedIn());
    renderApp('/account/profile');
    expect(await screen.findByText('r@x.com', { selector: 'dd' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Change password' }).getAttribute('href')).toBe('/forgot-password');
  });
});

describe('AI stylist', () => {
  const stylist = { 'POST /assistant/chat': () => ({ success: true, reply: { message: 'Here are two light kurtis for summer.', products: [{ ...card({ _id: 'p7', name: 'Red Cotton Kurti', slug: 'red-cotton-kurti', salePrice: 899 }), reason: 'Light cotton for hot days' }], notes: ['No exact match for that color, so other colors are shown.'] }, searchLink: '/shop?category=women-kurtis', fallback: false }) };
  // the home page has a banner button and the floating button: use the floating one (it comes last)
  const openStylist = async (u) => u.click((await screen.findAllByRole('button', { name: /Ask the AI stylist/ })).at(-1));

  it('asks a guest to log in', async () => {
    mockApi(baseRoutes());
    renderApp('/');
    const u = userEvent.setup();
    await openStylist(u);
    const dialog = await screen.findByRole('dialog', { name: 'AI stylist' });
    expect(within(dialog).getByText('Log in to chat with the stylist')).toBeTruthy();
    expect(calls('post', '/assistant/chat').length).toBe(0);
  });

  it('answers with real products, live prices and the reason', async () => {
    mockApi(loggedIn({ routes: stylist }));
    renderApp('/');
    const u = userEvent.setup();
    await openStylist(u);
    const dialog = await screen.findByRole('dialog', { name: 'AI stylist' });
    await u.click(within(dialog).getByRole('button', { name: 'Red cotton kurti for summer' }));
    expect(await within(dialog).findByText('Here are two light kurtis for summer.')).toBeTruthy();
    expect(lastCall('post', '/assistant/chat')[1]).toEqual({ message: 'Red cotton kurti for summer' });
    const link = within(dialog).getByRole('link', { name: /Red Cotton Kurti/ });
    expect(link.getAttribute('href')).toBe('/product/red-cotton-kurti');
    expect(within(link).getByText('₹899')).toBeTruthy();
    expect(within(link).getByText('Light cotton for hot days')).toBeTruthy();
    expect(within(dialog).getByText(/No exact match for that color/)).toBeTruthy();
  });

  it('types a message with the keyboard', async () => {
    mockApi(loggedIn({ routes: stylist }));
    renderApp('/');
    const u = userEvent.setup();
    await openStylist(u);
    const input = await screen.findByLabelText('Your message');
    expect(input.getAttribute('maxlength')).toBe('500');
    expect(screen.getByRole('button', { name: 'Send message' }).disabled).toBe(true);
    await u.type(input, 'black jeans under 1500{Enter}');
    await screen.findByText('Here are two light kurtis for summer.');
    expect(lastCall('post', '/assistant/chat')[1]).toEqual({ message: 'black jeans under 1500' });
    expect(input.value).toBe('');
  });

  it('when the AI is unavailable it still shows matches and a link to the shop', async () => {
    mockApi(loggedIn({ routes: { 'POST /assistant/chat': { success: true, reply: { message: 'I could not prepare a personal reply right now, but these items match your request.', products: [{ ...card({ _id: 'p8', name: 'Denim Co Slim Jeans', slug: 'slim-jeans' }) }], notes: [] }, searchLink: '/shop?gender=men&maxPrice=1500', fallback: true } } }));
    renderApp('/');
    const u = userEvent.setup();
    await openStylist(u);
    await u.type(await screen.findByLabelText('Your message'), 'jeans{Enter}');
    expect(await screen.findByText(/could not prepare a personal reply/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'See more in the shop' }).getAttribute('href')).toBe('/shop?gender=men&maxPrice=1500');
    expect(screen.getByRole('link', { name: /Denim Co Slim Jeans/ })).toBeTruthy();
  });

  it('shows a limit message from the server', async () => {
    mockApi(loggedIn({ routes: { 'POST /assistant/chat': () => { throw fail(429, "You have reached today's assistant limit. Please try again tomorrow or use the search page."); } } }));
    renderApp('/');
    const u = userEvent.setup();
    await openStylist(u);
    await u.type(await screen.findByLabelText('Your message'), 'hello{Enter}');
    expect(await screen.findByText(/today's assistant limit/)).toBeTruthy();
  });

  it('closes with Escape', async () => {
    mockApi(loggedIn());
    renderApp('/');
    const u = userEvent.setup();
    await openStylist(u);
    await screen.findByRole('dialog', { name: 'AI stylist' });
    await u.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'AI stylist' })).toBeNull());
  });
});
