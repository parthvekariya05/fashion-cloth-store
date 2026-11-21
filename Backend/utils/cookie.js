import { env } from '../config/env.js';

const isProd = env.nodeEnv === 'production';

export const COOKIE_NAME = 'token';
export const GUEST_COOKIE = 'guestId';

const base = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? 'none' : 'lax',
};

export const cookieOptions = { ...base, maxAge: 7 * 24 * 60 * 60 * 1000 }; // 7 days
export const guestCookieOptions = { ...base, maxAge: 30 * 24 * 60 * 60 * 1000 }; // 30 days
export const guestClearOptions = base;

export const isValidGuestId = (id) =>
  typeof id === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);