import rateLimit from 'express-rate-limit';

export const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  message: { message: 'Too many requests, slow down' },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: { message: 'Too many login attempts, try later' },
});