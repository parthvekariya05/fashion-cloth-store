import api from './client';

// every cart call returns the whole, freshly priced cart
const cart = (request) => request.then((r) => r.data.cart);

export const getCart = () => cart(api.get('/cart'));
export const addItem = (variantId, quantity) => cart(api.post('/cart/items', { variantId, quantity }));
export const setQuantity = (variantId, quantity) => cart(api.patch(`/cart/items/${variantId}`, { quantity }));
export const removeItem = (variantId) => cart(api.delete(`/cart/items/${variantId}`));
export const saveForLater = (variantId) => cart(api.post(`/cart/items/${variantId}/save-for-later`));
export const moveToCart = (variantId) => cart(api.post(`/cart/saved/${variantId}/move-to-cart`));
export const removeSaved = (variantId) => cart(api.delete(`/cart/saved/${variantId}`));
