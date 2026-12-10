import mongoose from 'mongoose';
import { hashPassword, verifyPassword } from '../utils/password.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, 'Invalid email'] },
    password: { type: String, required: true, minlength: 6, select: false },
    age: { type: Number, required: true, min: 10, max: 120 },
    location: { type: String, required: true, trim: true, maxlength: 80 },
    gender: { type: String, required: true, enum: ['female', 'male', 'non-binary', 'prefer not to say'] },
  },
  { timestamps: true }
);

// Hash the password automatically whenever it is set or changed
userSchema.pre('save', async function () {
  if (this.isModified('password')) this.password = await hashPassword(this.password);
});

userSchema.methods.checkPassword = function (candidate) {
  return verifyPassword(candidate, this.password);
};

// Never leak the password hash in API responses
userSchema.set('toJSON', { transform: (doc, ret) => { delete ret.password; delete ret.__v; return ret; } });

export default mongoose.model('User', userSchema);
