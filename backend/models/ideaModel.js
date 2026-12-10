import mongoose from 'mongoose';

const voteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    value: { type: Number, enum: [-1, 1], required: true },
  },
  { _id: false }
);

const ideaSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    category: { type: String, enum: ['app', 'business', 'social', 'education', 'health', 'other'], default: 'other' },
    // "Foreign key": which user owns this idea
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    upvotes: { type: Number, default: 0 },
    downvotes: { type: Number, default: 0 },
    votes: { type: [voteSchema], default: [], select: false },
  },
  { timestamps: true }
);

export default mongoose.model('Idea', ideaSchema);
