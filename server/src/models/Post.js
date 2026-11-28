import mongoose from 'mongoose';

const postSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true, maxlength: 1000, index: 'text' },
  image: String,
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  commentCount: { type: Number, default: 0 },
}, { timestamps: true });

// Compound index: makes "posts by these authors, newest first" fast (feed query)
postSchema.index({ author: 1, _id: -1 });

export default mongoose.model('Post', postSchema);