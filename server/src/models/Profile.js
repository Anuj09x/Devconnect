import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true },
  bio: String,
  avatar: String,
  githubUsername: String,
  skills: [String],
  experience: [{ title: String, company: String, from: Date, to: Date, description: String }],
  education: [{ school: String, degree: String, from: Date, to: Date }],
  social: { website: String, linkedin: String, twitter: String },
}, { timestamps: true });

export default mongoose.model('Profile', profileSchema);