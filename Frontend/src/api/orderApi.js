import api from './client';

// The Idempotency-Key makes sure a double click or retry creates only one order.
export const placeOrder = (body, idempotencyKey) =>
  api.post('/orders', body, { headers: { 'Idempotency-Key': idempotencyKey } }).then((r) => r.data);

export const listOrders = (params) => api.get('/orders', { params }).then((r) => r.data);
export const getOrder = (id) => api.get(`/orders/${id}`).then((r) => r.data.order);
export const payDemo = (id, outcome = 'success') => api.post(`/orders/${id}/pay-demo`, { outcome }).then((r) => r.data.order);
export const cancelOrder = (id, reason) => api.post(`/orders/${id}/cancel`, reason ? { reason } : {}).then((r) => r.data.order);
