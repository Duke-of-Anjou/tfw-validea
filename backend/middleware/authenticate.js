import jwt from 'jsonwebtoken';
import { randomBytes } from 'node:crypto';
import User from '../models/userModel.js';

// The JWT secret is the "mixer" that signs every token. If it's missing we make a
// random one for this run (everyone gets logged out when the server restarts).
const JWT_SECRET = process.env.JWT_SECRET || randomBytes(32).toString('hex');
if (!process.env.JWT_SECRET) console.warn('⚠️  No JWT_SECRET in .env — using a random one for this run');

// Payload = the data baked into the token. Keep it small and never put the password here.
export const generateToken = (user) =>
  jwt.sign({ userId: user._id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

// Middleware: runs before protected routes. Expects "Authorization: Bearer <token>".
export async function authenticate(req, res, next) {
  const [scheme, token] = (req.get('authorization') || '').split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'Unauthorized: access token is missing' });

  try {
    const { userId } = jwt.verify(token, JWT_SECRET); // throws if forged or expired
    const user = await User.findById(userId);
    if (!user) return res.status(401).json({ error: 'Unauthorized: user no longer exists' });
    req.user = user; // now every controller knows who is calling
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized: invalid or expired token' });
  }
}
