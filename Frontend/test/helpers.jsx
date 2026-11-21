import { render } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import api from '../src/api/client';
import App from '../src/App';
import { categories, filterOptions, brands, productList, card, makeCart, customer } from './fixtures';

export const fail = (status, message, details) => ({ response: { status, data: { success: false, message, ...(details && { details }) } } });

// Teaches the fake API how to answer. Keys look like "GET /products"; a key ending in * matches any path that starts with it.
export function mockApi(routes) {
  const answer = (method) => (url, ...args) => {
    const key = `${method} ${url}`;
    const hit = Object.entries(routes).find(([pattern]) => pattern === key || (pattern.endsWith('*') && key.startsWith(pattern.slice(0, -1))));
    if (!hit) return Promise.reject(fail(404, `No fake answer for ${key}`));
    try {
      const out = typeof hit[1] === 'function' ? hit[1](...args) : hit[1];
      return Promise.resolve(out).then((data) => ({ data }));
    } catch (error) {
      return Promise.reject(error);
    }
  };
  api.get.mockImplementation(answer('GET'));
  api.post.mockImplementation(answer('POST'));
  api.patch.mockImplementation(answer('PATCH'));
  api.delete.mockImplementation(answer('DELETE'));
}

// answers every page needs (menu, home rows, cart badge), so a test only adds what it cares about
export const baseRoutes = ({ user = null, cart = makeCart() } = {}) => ({
  'GET /auth/me': () => { if (!user) throw fail(401, 'Please log in'); return { success: true, user }; },
  'GET /cart': () => ({ success: true, cart }),
  'GET /categories': { success: true, data: categories },
  'GET /brands': { success: true, data: brands },
  'GET /products/filters': { success: true, data: filterOptions },
  'GET /products/suggestions': { success: true, data: [] },
  'GET /products': productList([card()]),
});

export const loggedIn = (extra = {}) => ({ ...baseRoutes({ user: customer, cart: extra.cart }), ...extra.routes });

export function renderApp(path = '/') {
  window.history.pushState({}, '', path);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<App queryClient={queryClient} />);
}

// the calls the page made, for checking what was sent to the server
export const calls = (method, url) => api[method].mock.calls.filter((c) => c[0] === url);
export const lastCall = (method, url) => calls(method, url).at(-1);
