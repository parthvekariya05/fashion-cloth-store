import api from './client';

export const listAddresses = () => api.get('/addresses').then((r) => r.data.addresses);
export const createAddress = (body) => api.post('/addresses', body).then((r) => r.data.address);
export const updateAddress = (id, body) => api.patch(`/addresses/${id}`, body).then((r) => r.data.address);
export const deleteAddress = (id) => api.delete(`/addresses/${id}`);
