import jwt from 'jsonwebtoken';
import crypto from 'crypto';

export const signAccess = (userId) =>
  jwt.sign({ id: userId }, process.env.ACCESS_SECRET, { expiresIn: '15m' });

export const signRefresh = (userId) =>
  jwt.sign({ id: userId, jti: crypto.randomUUID() }, process.env.REFRESH_SECRET, { expiresIn: '7d' });

export const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex');

export const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};