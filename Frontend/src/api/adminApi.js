import api from './client';

const body = (r) => r.data;

// dashboard
export const getDashboard = () => api.get('/admin/dashboard').then((r) => r.data.dashboard);

// orders
export const listAdminOrders = (params) => api.get('/admin/orders', { params }).then(body); // { orders, pagination }
export const getAdminOrder = (id) => api.get(`/admin/orders/${id}`).then((r) => r.data.order);
export const setOrderStatus = (id, payload) => api.patch(`/admin/orders/${id}/status`, payload).then((r) => r.data.order);
export const cancelAdminOrder = (id, reason) => api.post(`/admin/orders/${id}/cancel`, { reason }).then((r) => r.data.order);
export const markCodPaid = (id) => api.post(`/admin/orders/${id}/mark-paid`).then((r) => r.data.order);

// products and variants
export const listAdminProducts = (params) => api.get('/admin/products', { params }).then(body); // { products, pagination }
export const getAdminProduct = (id) => api.get(`/admin/products/${id}`).then(body); // { product, variants }
export const createProduct = (payload) => api.post('/admin/products', payload).then((r) => r.data.product);
export const updateProduct = (id, payload) => api.patch(`/admin/products/${id}`, payload).then((r) => r.data.product);
export const archiveProduct = (id) => api.delete(`/admin/products/${id}`).then((r) => r.data.product);
export const createVariant = (productId, payload) => api.post(`/admin/products/${productId}/variants`, payload).then((r) => r.data.variant);
export const updateVariant = (id, payload) => api.patch(`/admin/variants/${id}`, payload).then((r) => r.data.variant);
export const adjustStock = (id, payload) => api.post(`/admin/variants/${id}/stock`, payload).then((r) => r.data.variant);

// stock
export const getLowStock = () => api.get('/admin/stock/low').then((r) => r.data.lowStock);
export const listMovements = (params) => api.get('/admin/stock/movements', { params }).then(body); // { movements, pagination }
export const resyncStock = () => api.post('/admin/stock/resync').then((r) => r.data.message);

// brands and categories
export const listAdminBrands = () => api.get('/admin/brands').then((r) => r.data.brands);
export const createBrand = (payload) => api.post('/admin/brands', payload).then((r) => r.data.brand);
export const updateBrand = (id, payload) => api.patch(`/admin/brands/${id}`, payload).then((r) => r.data.brand);
export const listAdminCategories = () => api.get('/admin/categories').then((r) => r.data.categories);
export const createCategory = (payload) => api.post('/admin/categories', payload).then((r) => r.data.category);
export const updateCategory = (id, payload) => api.patch(`/admin/categories/${id}`, payload).then((r) => r.data.category);

// audit log
export const listAuditLogs = (params) => api.get('/admin/audit-logs', { params }).then(body); // { logs, pagination }

// image upload (needs Cloudinary on the backend)
export const uploadImage = (file) => {
  const form = new FormData();
  form.append('image', file);
  return api.post('/admin/uploads/image', form).then((r) => r.data.image);
};
