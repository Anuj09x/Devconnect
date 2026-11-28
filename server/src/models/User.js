import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, index: 'text' },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String },            // missing for Google-only users
  googleId: { type: String },
  refreshTokenHash: { type: String },    // hashed refresh token (for rotation)
}, { timestamps: true });

export default mongoose.model('User', userSchema);