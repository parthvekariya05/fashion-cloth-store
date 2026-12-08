import axios from 'axios';

// In development "/api" is forwarded to the backend by Vite (see vite.config.js).
// For a deployed site set VITE_API_URL to the backend address, for example https://my-api.onrender.com/api
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true, // sends the login cookie
  timeout: 20000,
});

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const message = error?.response?.data?.message;
  if (message) return message;
  if (error?.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
  if (error?.request) return 'Cannot reach the server. Please check your connection.';
    // the server (or a proxy in front of it) answered, but not with one of our messages, for example a 502 page
  if (error?.response) return `The server could not handle this request (error ${error.response.status}). Please try again in a moment.`;
  return fallback;
}

// the backend sends validation problems as details: [{ field, message }]
export function getFieldErrors(error) {
  const details = error?.response?.data?.details;
  if (!Array.isArray(details)) return {};
  return Object.fromEntries(details.filter((d) => d.field).map((d) => [d.field, d.message]));
}

export const statusOf = (error) => error?.response?.status;

export default api;
