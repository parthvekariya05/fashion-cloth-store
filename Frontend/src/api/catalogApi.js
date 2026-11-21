import api from './client';

export const getBrands = () => api.get('/brands').then((r) => r.data.data);

export const getCategories = () => api.get('/categories').then((r) => r.data.data);

// returns { data: [products], pagination }
export const getProducts = (params) => api.get('/products', { params }).then((r) => r.data);

export const getFilterOptions = () => api.get('/products/filters').then((r) => r.data.data);

export const getSuggestions = (q) => api.get('/products/suggestions', { params: { q } }).then((r) => r.data.data);

export const getProduct = (slug) => api.get(`/products/${encodeURIComponent(slug)}`).then((r) => r.data.data);
