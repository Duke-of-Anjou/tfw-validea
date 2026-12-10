import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import connectDB from './db.js';
import authRoutes from './routes/auth.js';
import ideaRoutes from './routes/ideas.js';

const app = express();
const PORT = process.env.PORT || 3004;

app.use(cors());
app.use(express.json());

// Routes (the "C" in MVC lives in /controllers, wired up here)
app.get('/api', (req, res) => res.json({ message: 'Welcome to the ValIdea API 💡' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok', uptime: Math.round(process.uptime()) }));
app.use('/api/auth', authRoutes);
app.use('/api/ideas', ideaRoutes);

app.use((req, res) => res.status(404).json({ error: `No route for ${req.method} ${req.path}` }));

// One central error handler: Express 5 forwards errors from async controllers here
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') return res.status(400).json({ error: Object.values(err.errors).map((e) => e.message).join(', ') });
  if (err.code === 11000) return res.status(409).json({ error: 'That email is already registered' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Body must be valid JSON' });
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

await connectDB('validea');
app.listen(PORT, () => console.log(`ValIdea API on http://localhost:${PORT}/api`));

// Vercel runs the app from this export; app.listen above is for running it on your own computer
export default app;
