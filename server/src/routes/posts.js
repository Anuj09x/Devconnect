import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import Post from '../models/Post.js';
import Comment from '../models/Comment.js';
import Follow from '../models/Follow.js';
import auth from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { writeLimiter } from '../middleware/rateLimit.js';
import upload, { uploadToCloudinary } from '../middleware/upload.js';

const router = Router();
const LIMIT = 10;

const postSchema = z.object({ content: z.string().min(1).max(1000) });
const commentSchema = z.object({
  content: z.string().min(1).max(500),
  parent: z.string().nullable().optional(),
});

async function paginate(filter, cursor) {
  if (cursor) filter._id = { $lt: new mongoose.Types.ObjectId(cursor) };
  const posts = await Post.find(filter)
    .sort({ _id: -1 })
    .limit(LIMIT + 1)
    .populate('author', 'name')
    .lean();
  const hasMore = posts.length > LIMIT;
  const items = hasMore ? posts.slice(0, LIMIT) : posts;
  return { items, nextCursor: hasMore ? items[items.length - 1]._id : null };
}

router.post('/', auth, writeLimiter, upload.single('image'), async (req, res, next) => {
  try {
    const parsed = postSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message });
    let image;
    if (req.file) image = await uploadToCloudinary(req.file.buffer);
    const post = await Post.create({ author: req.userId, content: parsed.data.content, image });
    res.status(201).json(await post.populate('author', 'name'));
  } catch (e) { next(e); }
});

router.get('/', async (req, res, next) => {
  try { res.json(await paginate({}, req.query.cursor)); } catch (e) { next(e); }
});

router.get('/feed', auth, async (req, res, next) => {
  try {
    const follows = await Follow.find({ follower: req.userId }).select('following').lean();
    const ids = [...follows.map((f) => f.following), new mongoose.Types.ObjectId(req.userId)];
    res.json(await paginate({ author: { $in: ids } }, req.query.cursor));
  } catch (e) { next(e); }
});

router.get('/user/:userId', async (req, res, next) => {
  try {
    res.json(await paginate({ author: req.params.userId }, req.query.cursor));
  } catch (e) { next(e); }
});

router.post('/:id/like', auth, writeLimiter, async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    const liked = post.likes.some((u) => u.toString() === req.userId);
    post.likes = liked
      ? post.likes.filter((u) => u.toString() !== req.userId)
      : [...post.likes, req.userId];
    await post.save();
    res.json({ likes: post.likes.length, liked: !liked });
  } catch (e) { next(e); }
});

router.delete('/:id', auth, async (req, res, next) => {
  try {
    const post = await Post.findOneAndDelete({ _id: req.params.id, author: req.userId });
    if (!post) return res.status(404).json({ message: 'Not found or not yours' });
    await Comment.deleteMany({ post: post._id });
    res.json({ message: 'Deleted' });
  } catch (e) { next(e); }
});

router.get('/:id/comments', async (req, res, next) => {
  try {
    const comments = await Comment.find({ post: req.params.id })
      .sort({ _id: 1 }).populate('author', 'name').lean();
    res.json(comments);
  } catch (e) { next(e); }
});

router.post('/:id/comments', auth, writeLimiter, validate(commentSchema), async (req, res, next) => {
  try {
    const comment = await Comment.create({
      post: req.params.id, author: req.userId,
      content: req.body.content, parent: req.body.parent || null,
    });
    await Post.findByIdAndUpdate(req.params.id, { $inc: { commentCount: 1 } });
    res.status(201).json(await comment.populate('author', 'name'));
  } catch (e) { next(e); }
});

export default router;