import { Router } from 'express';
import User from '../models/User.js';
import Post from '../models/Post.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    if (q.length < 2) return res.json({ users: [], posts: [] });
    const [users, posts] = await Promise.all([
      User.find({ $text: { $search: q } }).select('name').limit(10).lean(),
      Post.find({ $text: { $search: q } }).populate('author', 'name').limit(10).lean(),
    ]);
    res.json({ users, posts });
  } catch (e) { next(e); }
});

export default router;