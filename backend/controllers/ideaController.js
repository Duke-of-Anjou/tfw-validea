import mongoose from 'mongoose';
import Idea from '../models/ideaModel.js';

const AUTHOR = 'name location'; // which author fields to "populate" from the users collection
const MIN_VOTERS_FOR_INSIGHTS = 3; // don't show breakdowns that could identify one person

const shape = (idea, me) => {
  const obj = idea.toObject();
  const votes = obj.votes || [];
  delete obj.votes;
  delete obj.__v;
  const total = obj.upvotes + obj.downvotes;
  return {
    ...obj,
    score: obj.upvotes - obj.downvotes,
    validation: total ? Math.round((obj.upvotes / total) * 100) : null, // % who think it's a good idea
    myVote: votes.find((v) => String(v.user) === String(me._id))?.value || 0,
    isMine: String(obj.user?._id || obj.user) === String(me._id),
  };
};

const findOr404 = async (id, res, withVotes = false) => {
  if (!mongoose.isValidObjectId(id)) { res.status(400).json({ error: 'Invalid idea id' }); return null; }
  const q = Idea.findById(id).populate('user', AUTHOR);
  const idea = await (withVotes ? q.select('+votes') : q);
  if (!idea) res.status(404).json({ error: 'Idea not found' });
  return idea;
};

// GET /api/ideas?q=&category=&mine=true&sort=new|top|controversial
export async function listIdeas(req, res) {
  const { q, category, mine, sort = 'new' } = req.query;
  const filter = {};
  if (category && category !== 'all') filter.category = category;
  if (mine === 'true') filter.user = req.user._id;
  if (q) {
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [{ title: { $regex: safe, $options: 'i' } }, { description: { $regex: safe, $options: 'i' } }];
  }
  const ideas = await Idea.find(filter).select('+votes').populate('user', AUTHOR).sort({ createdAt: -1 }).limit(200);
  let shaped = ideas.map((i) => shape(i, req.user));
  if (sort === 'top') shaped.sort((a, b) => b.score - a.score);
  if (sort === 'controversial') shaped.sort((a, b) => Math.min(b.upvotes, b.downvotes) - Math.min(a.upvotes, a.downvotes));
  res.json(shaped);
}

// GET /api/ideas/:id
export async function getIdea(req, res) {
  const idea = await findOr404(req.params.id, res, true);
  if (idea) res.json(shape(idea, req.user));
}

// POST /api/ideas
export async function createIdea(req, res) {
  const { title, description, category } = req.body;
  const idea = await Idea.create({ title, description, category, user: req.user._id });
  await idea.populate('user', AUTHOR);
  res.status(201).json(shape(idea, req.user));
}

// PUT /api/ideas/:id  — owner only
export async function updateIdea(req, res) {
  const idea = await findOr404(req.params.id, res, true);
  if (!idea) return;
  if (String(idea.user._id) !== String(req.user._id)) return res.status(403).json({ error: 'You can only edit your own ideas' });
  for (const key of ['title', 'description', 'category']) if (req.body[key] !== undefined) idea[key] = req.body[key];
  await idea.save();
  res.json(shape(idea, req.user));
}

// DELETE /api/ideas/:id  — owner only
export async function deleteIdea(req, res) {
  const idea = await findOr404(req.params.id, res);
  if (!idea) return;
  if (String(idea.user._id) !== String(req.user._id)) return res.status(403).json({ error: 'You can only delete your own ideas' });
  await idea.deleteOne();
  res.json({ message: 'Idea deleted', id: idea._id });
}

// POST /api/ideas/:id/vote  { value: 1 | -1 } — same vote twice = remove vote
export async function voteIdea(req, res) {
  const value = Number(req.body.value);
  if (![1, -1].includes(value)) return res.status(400).json({ error: 'value must be 1 or -1' });
  const idea = await findOr404(req.params.id, res, true);
  if (!idea) return;
  if (String(idea.user._id) === String(req.user._id)) return res.status(403).json({ error: "You can't vote on your own idea" });

  const existing = idea.votes.find((v) => String(v.user) === String(req.user._id));
  if (!existing) idea.votes.push({ user: req.user._id, value });
  else if (existing.value === value) idea.votes = idea.votes.filter((v) => v !== existing);
  else existing.value = value;

  idea.upvotes = idea.votes.filter((v) => v.value === 1).length;
  idea.downvotes = idea.votes.filter((v) => v.value === -1).length;
  await idea.save();
  res.json(shape(idea, req.user));
}

// GET /api/ideas/:id/insights — owner only: who is validating my idea? (age groups, locations)
export async function ideaInsights(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid idea id' });
  const idea = await Idea.findById(req.params.id).select('+votes').populate('votes.user', 'age location gender');
  if (!idea) return res.status(404).json({ error: 'Idea not found' });
  if (String(idea.user) !== String(req.user._id)) return res.status(403).json({ error: 'Only the author can see insights' });

  const voters = idea.votes.filter((v) => v.user);
  if (voters.length < MIN_VOTERS_FOR_INSIGHTS) {
    return res.json({ available: false, voters: voters.length, needed: MIN_VOTERS_FOR_INSIGHTS });
  }
  const band = (age) => (age < 18 ? 'Under 18' : age < 25 ? '18–24' : age < 35 ? '25–34' : age < 50 ? '35–49' : '50+');
  const tally = (keyFn) => {
    const groups = {};
    for (const v of voters) {
      const key = keyFn(v.user);
      groups[key] ??= { up: 0, down: 0 };
      groups[key][v.value === 1 ? 'up' : 'down'] += 1;
    }
    return Object.entries(groups).map(([label, c]) => ({ label, ...c })).sort((a, b) => b.up + b.down - (a.up + a.down));
  };
  res.json({
    available: true,
    voters: voters.length,
    byAge: tally((u) => band(u.age)),
    byLocation: tally((u) => u.location.trim().toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())),
    byGender: tally((u) => u.gender),
  });
}

// GET /api/ideas/dashboard/me — totals for the profile page
export async function myDashboard(req, res) {
  const ideas = await Idea.find({ user: req.user._id });
  const up = ideas.reduce((s, i) => s + i.upvotes, 0);
  const down = ideas.reduce((s, i) => s + i.downvotes, 0);
  const best = [...ideas].sort((a, b) => b.upvotes - b.downvotes - (a.upvotes - a.downvotes))[0];
  res.json({ ideas: ideas.length, upvotes: up, downvotes: down, validation: up + down ? Math.round((up / (up + down)) * 100) : null, bestIdea: best ? { _id: best._id, title: best.title } : null });
}
