import rateLimit from 'express-rate-limit';

const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message },
  });

// general API limit
export const apiLimiter = make(15 * 60 * 1000, 300, 'Too many requests, try again later');
// strict limit for login / register / password reset (used in Stage 2)
export const authLimiter = make(15 * 60 * 1000, 10, 'Too many attempts, try again in 15 minutes');