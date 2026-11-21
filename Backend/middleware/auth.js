import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import AppError from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { COOKIE_NAME } from '../utils/cookie.js';

// A login created before the last password change is no longer valid.
const sessionIsStale = (user, payload) =>
  Boolean(user.passwordChangedAt) && payload.iat * 1000 < user.passwordChangedAt.getTime();

// Requires a logged-in user. Role is always read from the database, never from the token.
export const protect = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) throw new AppError('Please log in', 401);

  const payload = jwt.verify(token, env.jwtSecret);
  const user = await User.findById(payload.id);
  if (!user || !user.isActive || sessionIsStale(user, payload)) throw new AppError('Please log in', 401);

  req.user = user;
  next();
});

// Sets req.user if the visitor is logged in; otherwise continues as a guest.
export const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (token) {
    try {
      const payload = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(payload.id);
      if (user && user.isActive && !sessionIsStale(user, payload)) req.user = user;
    } catch {
      // invalid or expired token: treat as guest
    }
  }
  next();
});

// Usage: restrictTo('admin') or restrictTo('admin', 'support')
export const restrictTo =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError('Access denied', 403));
    }
    next();
  };