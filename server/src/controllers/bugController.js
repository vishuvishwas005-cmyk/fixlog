import Bug from '../models/Bug.js';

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
