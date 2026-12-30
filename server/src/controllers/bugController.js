import Bug from '../models/Bug.js';
import { getSimilarity } from '../utils/similarity.js';

// Only these fields can be set by the user. Anything else is ignored.
const EDITABLE_FIELDS = [
  'title',
  'description',
  'project',
  'severity',
  'owner',
  'status',
  'cause',
  'fix',
];

function pickEditableFields(body = {}) {
  const data = {};
  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  return data;
}

function sendBugNotFound(res) {
  res.status(404).json({ message: 'Bug not found' });
}

// POST /api/bugs
export async function createBug(req, res) {
  const bug = await Bug.create(pickEditableFields(req.body));
  res.status(201).json(bug);
}

// GET /api/bugs
export async function listBugs(req, res) {
  const bugs = await Bug.find().sort({ createdAt: -1 });
  res.json(bugs);
}

// GET /api/bugs/similar?title=...
// Finds resolved bugs with a similar title, so an old fix can be used again.
export async function listSimilarBugs(req, res) {
  const { title } = req.query;
  if (typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ message: 'Title is required' });
  }

  const resolvedBugs = await Bug.find({ status: 'Resolved' })
    .select('title project severity owner cause fix resolvedAt')
    .lean();

  const similarBugs = resolvedBugs
    .map((bug) => ({ bug, similarity: getSimilarity(title, bug.title) }))
    .filter((match) => match.similarity >= 0.5)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 3)
    .map((match) => match.bug);

  res.json(similarBugs);
}

// GET /api/bugs/:id
export async function getBug(req, res) {
  const bug = await Bug.findById(req.params.id);
  if (!bug) return sendBugNotFound(res);
  res.json(bug);
}

// PUT /api/bugs/:id
export async function updateBug(req, res) {
  const bug = await Bug.findById(req.params.id);
  if (!bug) return sendBugNotFound(res);

  // save() runs all the rules in the Bug model before writing.
  bug.set(pickEditableFields(req.body));
  await bug.save();
  res.json(bug);
}

// DELETE /api/bugs/:id
export async function deleteBug(req, res) {
  const bug = await Bug.findByIdAndDelete(req.params.id);
  if (!bug) return sendBugNotFound(res);
  res.status(204).end();
}
