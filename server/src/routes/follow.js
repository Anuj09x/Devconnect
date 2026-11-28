import { Router } from 'express';
import Follow from '../models/Follow.js';
import auth from '../middleware/auth.js';
import { writeLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.post('/:userId', auth, writeLimiter, async (req, res, next) => {
  try {
    if (req.params.userId === req.userId) return res.status(400).json({ message: 'Cannot follow yourself' });
    await Follow.updateOne(
      { follower: req.userId, following: req.params.userId },
      { $setOnInsert: { follower: req.userId, following: req.params.userId } },
      { upsert: true }
    );
    res.json({ following: true });
  } catch (e) { next(e); }
});

router.delete('/:userId', auth, async (req, res, next) => {
  try {
    await Follow.deleteOne({ follower: req.userId, following: req.params.userId });
    res.json({ following: false });
  } catch (e) { next(e); }
});

router.get('/:userId/stats', auth, async (req, res, next) => {
  try {
    const [followers, following, isFollowing] = await Promise.all([
      Follow.countDocuments({ following: req.params.userId }),
      Follow.countDocuments({ follower: req.params.userId }),
      Follow.exists({ follower: req.userId, following: req.params.userId }),
    ]);
    res.json({ followers, following, isFollowing: !!isFollowing });
  } catch (e) { next(e); }
});

export default router;