import { asyncHandler } from '../utils/asyncHandler.js';
import { COOKIE_NAME, cookieOptions, GUEST_COOKIE, guestClearOptions } from '../utils/cookie.js';
import { registerUser, loginUser, signToken, toPublicUser } from '../services/authService.js';
import { mergeGuestCart } from '../services/cartService.js';

const sendAuth = (res, user, status = 200) => {
  res.cookie(COOKIE_NAME, signToken(user), cookieOptions);
  res.status(status).json({ success: true, user: toPublicUser(user) });
};

// moves the guest cart into the user's cart; login never fails because of this
const mergeGuest = async (req, res, user) => {
  const guestId = req.cookies?.[GUEST_COOKIE];
  if (!guestId) return;
  try {
    await mergeGuestCart(user._id, guestId);
  } catch (err) {
    console.error('Guest cart merge failed:', err.message);
  }
  res.clearCookie(GUEST_COOKIE, guestClearOptions);
};

export const register = asyncHandler(async (req, res) => {
  const user = await registerUser(req.body);
  await mergeGuest(req, res, user);
  sendAuth(res, user, 201);
});

export const login = asyncHandler(async (req, res) => {
  const user = await loginUser(req.body);
  await mergeGuest(req, res, user);
  sendAuth(res, user);
});

export const logout = (req, res) => {
  const { maxAge, ...clearOptions } = cookieOptions;
  res.clearCookie(COOKIE_NAME, clearOptions);
  res.json({ success: true, message: 'Logged out' });
};

export const me = (req, res) => {
  res.json({ success: true, user: toPublicUser(req.user) });
};