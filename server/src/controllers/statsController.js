import Bug from '../models/Bug.js';

const HOUR = 60 * 60 * 1000;

// MongoDB works out the average, so we don't have to load every bug.
// Returns null when no Resolved bug has a resolvedAt date.
async function getAverageFixHours() {
  const [result] = await Bug.aggregate([
    { $match: { status: 'Resolved', resolvedAt: { $ne: null } } },
    // Subtracting two dates gives milliseconds.
    { $group: { _id: null, averageMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } } } },
  ]);
  if (!result) return null;

  // Multiplying and dividing by 10 keeps 1 decimal.
  return Math.round((result.averageMs / HOUR) * 10) / 10;
}

// GET /api/stats
export async function getStats(req, res) {
  const notResolved = { status: { $ne: 'Resolved' } };

  // The three questions don't depend on each other, so ask them together.
  const [openBugs, criticalOpenBugs, averageFixHours] = await Promise.all([
    Bug.countDocuments(notResolved),
    Bug.countDocuments({ ...notResolved, severity: 'Critical' }),
    getAverageFixHours(),
  ]);

  res.json({ openBugs, criticalOpenBugs, averageFixHours });
}
