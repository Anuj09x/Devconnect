import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import Profile from '../models/Profile.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { signAccess, signRefresh, hashToken, refreshCookieOptions } from '../utils/tokens.js';

const router = Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });

async function issueTokens(user, res) {
  const accessToken = signAccess(user._id);
  const refreshToken = signRefresh(user._id);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();
  res.cookie('refreshToken', refreshToken, refreshCookieOptions);
  return { accessToken, user: { id: user._id, name: user.name, email: user.email } };
}

router.post('/register', authLimiter, validate(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (await User.findOne({ email })) return res.status(409).json({ message: 'Email already used' });
    const hashed = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, password: hashed });
    await Profile.create({ user: user._id });
    res.status(201).json(await issueTokens(user, res));
  } catch (e) { next(e); }
});

router.post('/login', authLimiter, validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    res.json(await issueTokens(user, res));
  } catch (e) { next(e); }
});

router.post('/google', async (req, res, next) => {
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: req.body.credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const { email, name, sub } = ticket.getPayload();
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ name, email, googleId: sub });
      await Profile.create({ user: user._id });
    }
    res.json(await issueTokens(user, res));
  } catch (e) { next(e); }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) return res.status(401).json({ message: 'No refresh token' });
    let payload;
    try { payload = jwt.verify(token, process.env.REFRESH_SECRET); }
    catch { return res.status(401).json({ message: 'Invalid refresh token' }); }
    const user = await User.findById(payload.id);
    if (!user || user.refreshTokenHash !== hashToken(token)) {
      return res.status(401).json({ message: 'Refresh token reused or revoked' });
    }
    res.json(await issueTokens(user, res));
  } catch (e) { next(e); }
});

router.post('/logout', async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (token) {
      try {
        const { id } = jwt.verify(token, process.env.REFRESH_SECRET);
        await User.findByIdAndUpdate(id, { refreshTokenHash: null });
      } catch { /* ignore */ }
    }
    res.clearCookie('refreshToken', refreshCookieOptions);
    res.json({ message: 'Logged out' });
  } catch (e) { next(e); }
});

export default router;