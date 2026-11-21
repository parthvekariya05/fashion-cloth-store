const inr = new Intl.NumberFormat('en-IN');

export const formatPrice = (n) => `₹${inr.format(Math.round(Number(n) || 0))}`;

export const formatDate = (d, options) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', ...options });

export const formatDateTime = (d) =>
  new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

// a unique key for one checkout attempt (the server uses it to avoid duplicate orders)
export const makeKey = () =>
  globalThis.crypto?.randomUUID?.() ?? `k${Date.now()}${Math.random().toString(36).slice(2)}0000000`;
