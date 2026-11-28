import { Router } from 'express';
import { z } from 'zod';
import Profile from '../models/Profile.js';
import auth from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { writeLimiter } from '../middleware/rateLimit.js';

const router = Router();

const profileSchema = z.object({
  bio: z.string().max(300).optional(),
  githubUsername: z.string().optional(),
  skills: z.array(z.string()).optional(),
  experience: z.array(z.object({
    title: z.string(), company: z.string(),
    from: z.string().optional(), to: z.string().optional(), description: z.string().optional(),
  })).optional(),
  education: z.array(z.object({
    school: z.string(), degree: z.string(),
    from: z.string().optional(), to: z.string().optional(),
  })).optional(),
  social: z.object({
    website: z.string().optional(), linkedin: z.string().optional(), twitter: z.string().optional(),
  }).optional(),
});

router.get('/:userId', async (req, res, next) => {
  try {
    const profile = await Profile.findOne({ user: req.params.userId }).populate('user', 'name');
    if (!profile) return res.status(404).json({ message: 'Profile not found' });
    res.json(profile);
  } catch (e) { next(e); }
});

router.put('/me', auth, writeLimiter, validate(profileSchema), async (req, res, next) => {
  try {
    const profile = await Profile.findOneAndUpdate(
      { user: req.userId }, { $set: req.body }, { new: true, upsert: true }
    );
    res.json(profile);
  } catch (e) { next(e); }
});

export default router;