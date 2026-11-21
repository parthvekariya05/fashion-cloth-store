import { describe, it, expect } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { card, categories, detail, line, makeCart, productList, customer } from './fixtures';
import { baseRoutes, calls, fail, lastCall, loggedIn, mockApi, renderApp } from './helpers';

const three = [card(), card({ _id: 'p2', name: 'Denim Co Slim Jeans', slug: 'slim-jeans', salePrice: 1199, mrp: 1199, discountPercent: 0 }), card({ _id: 'p3', name: 'Sold Out Shirt', slug: 'sold-out', inStock: false })];
const shop = (extra = {}) => mockApi({ ...baseRoutes(), 'GET /products': () => productList(three), ...extra });
const productParams = () => lastCall('get', '/products')[1].params;

describe('shop page', () => {
  it('lists products with the count, prices and a sold-out marker', async () => {
    shop();
    renderApp('/shop');
    expect(await screen.findByText('UrbanWeave Classic T-Shirt')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'All clothing' })).toBeTruthy();
    expect(screen.getByText('3 products')).toBeTruthy();
    expect(screen.getByText('Denim Co Slim Jeans')).toBeTruthy();
    expect(screen.getByText('Sold out')).toBeTruthy();
    expect(screen.getByText('20% off', { selector: 'span.absolute' })).toBeTruthy();
  });

  it('reads filters from the address bar and sends them to the server', async () => {
    shop();
    renderApp('/shop?gender=women&category=women-kurtis&minPrice=500&maxPrice=1500&size=M,L&color=Red&offers=true&sort=price_asc&page=2');
    await screen.findByRole('heading', { name: "Women's Kurtis" });
    expect(productParams()).toMatchObject({ gender: 'women', category: 'women-kurtis', minPrice: '500', maxPrice: '1500', size: 'M,L', color: 'Red', offers: true, sort: 'price_asc', page: 2, limit: 12 });
  });

  it('clicking a gender filter updates the address bar and the request', async () => {
    shop();
    renderApp('/shop');
    const u = userEvent.setup();
    await screen.findByText('UrbanWeave Classic T-Shirt');
    await u.click(screen.getByRole('button', { name: 'Men' }));
    await waitFor(() => expect(productParams().gender).toBe('men'));
    expect(window.location.search).toContain('gender=men');
    expect(await screen.findByRole('button', { name: 'Shirts' })).toBeTruthy(); // the types of men's clothing appear
  });

  it('changing the filter goes back to page 1', async () => {
    shop({ 'GET /products': () => productList(three, 30) });
    renderApp('/shop?page=2');
    const u = userEvent.setup();
    await screen.findByText('UrbanWeave Classic T-Shirt');
    await u.click(screen.getByRole('button', { name: 'Women' }));
    await waitFor(() => expect(productParams().page).toBe(1));
    expect(window.location.search).not.toContain('page=');
  });

  it('sorts', async () => {
    shop();
    renderApp('/shop');
    const u = userEvent.setup();
    await screen.findByText('UrbanWeave Classic T-Shirt');
    await u.selectOptions(screen.getByLabelText('Sort by'), 'price_asc');
    await waitFor(() => expect(productParams().sort).toBe('price_asc'));
  });

  it('filters by brand and by price preset', async () => {
    shop();
    renderApp('/shop');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('checkbox', { name: 'Denim Co' }));
    await waitFor(() => expect(productParams().brand).toBe('denim-co'));
    await u.click(screen.getByRole('button', { name: 'Under ₹500' }));
    await waitFor(() => expect(productParams().maxPrice).toBe('500'));
  });

  it('shows active filters as chips that can be removed', async () => {
    shop();
    renderApp('/shop?gender=men&maxPrice=500');
    const u = userEvent.setup();
    const chip = await screen.findByRole('button', { name: 'Remove filter Under ₹500' });
    await u.click(chip);
    await waitFor(() => expect(productParams().maxPrice).toBeUndefined());
    expect(productParams().gender).toBe('men');
  });

  it('goes to another page', async () => {
    shop({ 'GET /products': (c) => productList(three, 30, c.params.page, 12) });
    renderApp('/shop');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: 'Page 2' }));
    await waitFor(() => expect(productParams().page).toBe(2));
    expect(window.location.search).toContain('page=2');
  });

  it('shows the search words in the heading', async () => {
    shop();
    renderApp('/shop?q=kurti');
    await screen.findByRole('heading', { name: 'Results for “kurti”' });
    expect(productParams().q).toBe('kurti');
  });

  it('shows a friendly page when nothing matches and can clear the filters', async () => {
    shop({ 'GET /products': (c) => productList(c.params.gender ? [] : three) });
    renderApp('/shop?gender=kids');
    const u = userEvent.setup();
    await screen.findByText('No products found');
    await u.click(screen.getByRole('button', { name: 'Clear filters' }));
    await screen.findByText('UrbanWeave Classic T-Shirt');
    expect(window.location.search).toBe('');
  });

  it('shows the error and can try again', async () => {
    let healthy = false;
    shop({ 'GET /products': () => { if (!healthy) throw fail(500, 'The store is busy'); return productList(three); } });
    renderApp('/shop');
    const u = userEvent.setup();
    await screen.findByText(/The store is busy/);
    healthy = true;
    await u.click(screen.getByRole('button', { name: 'Try again' }));
    await screen.findByText('UrbanWeave Classic T-Shirt');
  });

  it('home page rows and the menu use the categories', async () => {
    shop();
    renderApp('/');
    expect(await screen.findByRole('heading', { name: 'New arrivals' })).toBeTruthy();
    expect(await screen.findByRole('link', { name: /Kurtis/ })).toBeTruthy(); // "Shop by type"
    expect(categories.length).toBe(3);
  });
});

describe('product page', () => {
  const slug = 'urbanweave-classic-t-shirt-1';
  const cartAfterAdd = () => ({ success: true, cart: makeCart([line({ quantity: 1, lineTotal: 799 })]) });
  const product = (extra = {}) => mockApi({ ...baseRoutes(), [`GET /products/${slug}`]: { success: true, data: detail }, ...extra });
  const open = async () => {
    renderApp(`/product/${slug}`);
    return screen.findByRole('heading', { level: 1, name: 'UrbanWeave Classic T-Shirt' });
  };

  it('shows the product with its price, discount and sizes', async () => {
    product();
    await open();
    expect(screen.getAllByText('₹799').length).toBeGreaterThan(0);
    expect(screen.getAllByText('₹999').length).toBeGreaterThan(0);
    expect(screen.getAllByText('20% off').length).toBeGreaterThan(0);
    expect(screen.getByText('Soft cotton tee for every day.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'S, sold out' }).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'M' }).disabled).toBe(false);
    expect(screen.getByText('Related Tee')).toBeTruthy();
  });

  it('asks for a size before adding to the cart', async () => {
    product();
    await open();
    const u = userEvent.setup();
    await u.click(screen.getByRole('button', { name: /Add to cart/ }));
    expect(await screen.findByText('Please choose a size first')).toBeTruthy();
    expect(api_posts()).toBe(0);
  });

  it('adds the chosen size to the cart and opens the cart drawer', async () => {
    product({ 'POST /cart/items': cartAfterAdd });
    await open();
    const u = userEvent.setup();
    await u.click(screen.getByRole('button', { name: 'M' }));
    expect(await screen.findByText('In stock')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: /Add to cart/ }));
    const drawer = await screen.findByRole('dialog', { name: /Your cart/ });
    expect(lastCall('post', '/cart/items')[1]).toEqual({ variantId: 'v-m-black', quantity: 1 });
    expect(within(drawer).getByText('UrbanWeave Classic T-Shirt')).toBeTruthy();
  });

  it('limits the quantity to what is in stock', async () => {
    product({ 'POST /cart/items': cartAfterAdd });
    await open();
    const u = userEvent.setup();
    await u.click(screen.getByRole('button', { name: 'L' }));
    expect(await screen.findByText('Only few left')).toBeTruthy();
    const plus = screen.getByRole('button', { name: 'Increase quantity' });
    await u.click(plus);
    await u.click(plus);
    expect(plus.disabled).toBe(true); // only 2 available
    await u.click(screen.getByRole('button', { name: /Add to cart/ }));
    await waitFor(() => expect(lastCall('post', '/cart/items')[1]).toEqual({ variantId: 'v-l-black', quantity: 2 }));
  });

  it('a size that does not exist in another color is dropped when the color changes', async () => {
    product({ 'POST /cart/items': cartAfterAdd });
    await open();
    const u = userEvent.setup();
    await u.click(screen.getByRole('button', { name: 'L' }));
    await u.click(screen.getByRole('button', { name: 'Red' }));
    expect(screen.getByRole('button', { name: 'L, sold out' }).disabled).toBe(true);
    await u.click(screen.getByRole('button', { name: /Add to cart/ }));
    expect((await screen.findAllByText('Please choose a size first')).length).toBeGreaterThan(0);
    expect(calls('post', '/cart/items').length).toBe(0); // nothing was sent without a size
    await u.click(screen.getByRole('button', { name: 'M' }));
    await u.click(screen.getByRole('button', { name: /Add to cart/ }));
    await waitFor(() => expect(lastCall('post', '/cart/items')[1].variantId).toBe('v-m-red'));
  });

  it('shows the size guide', async () => {
    product();
    await open();
    const u = userEvent.setup();
    await u.click(screen.getByRole('button', { name: /Size guide/ }));
    const dialog = await screen.findByRole('dialog', { name: 'T-Shirts Size Guide' });
    expect(within(dialog).getByText('36')).toBeTruthy();
    await u.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('"Buy now" adds the item and goes to checkout', async () => {
    mockApi({
      ...loggedIn({ routes: { [`GET /products/${slug}`]: { success: true, data: detail }, 'POST /cart/items': cartAfterAdd, 'GET /addresses': { success: true, addresses: [] } } }),
    });
    await open();
    const u = userEvent.setup();
    await u.click(screen.getByRole('button', { name: 'M' }));
    await u.click(screen.getByRole('button', { name: 'Buy now' }));
    await screen.findByRole('heading', { name: 'Checkout' });
    expect(window.location.pathname).toBe('/checkout');
    expect(customer.id).toBe('u1');
  });

  it('shows a clear message for an unknown product', async () => {
    product({ [`GET /products/${slug}`]: () => { throw fail(404, 'Product not found'); } });
    renderApp(`/product/${slug}`);
    expect(await screen.findByText('We could not find that product')).toBeTruthy();
  });

  it('shows the server message when adding fails (for example, stock ran out)', async () => {
    product({ 'POST /cart/items': () => { throw fail(409, 'Only 1 left in stock'); } });
    await open();
    const u = userEvent.setup();
    await u.click(screen.getByRole('button', { name: 'M' }));
    await u.click(screen.getByRole('button', { name: /Add to cart/ }));
    expect(await screen.findByText('Only 1 left in stock')).toBeTruthy();
    expect(screen.queryByRole('dialog', { name: /Your cart/ })).toBeNull();
  });
});

import api from '../src/api/client';
const api_posts = () => api.post.mock.calls.filter((c) => c[0] === '/cart/items').length;
