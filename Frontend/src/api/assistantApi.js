import api from './client';

export const askStylist = (message) => api.post('/assistant/chat', { message }).then((r) => r.data);
