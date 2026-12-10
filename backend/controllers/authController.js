import User from '../models/userModel.js';
import { generateToken } from '../middleware/authenticate.js';

// POST /api/auth/signup
export async function signup(req, res) {
  const { name, email, password, age, location, gender } = req.body;
  if (!password || password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
  if (await User.exists({ email: String(email).toLowerCase().trim() })) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }
  const user = await User.create({ name, email, password, age, location, gender });
  res.status(201).json({ message: 'Account created', token: generateToken(user), user });
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  // Same message for "no such user" and "wrong password" so attackers can't guess emails
  if (!user || !(await user.checkPassword(password))) return res.status(401).json({ error: 'Wrong email or password' });
  res.json({ message: 'Login successful', token: generateToken(user), user });
}

// GET /api/auth/me  (protected)
export function me(req, res) {
  res.json({ user: req.user });
}
