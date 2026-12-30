// Runs when no route matched the request.
export function notFound(req, res) {
  res.status(404).json({ message: `Not found: ${req.method} ${req.originalUrl}` });
}

// Express knows this is an error handler because it has 4 parameters.
export function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body is not valid JSON' });
  }

  // A rule in the Bug model was broken, for example "Every bug must have an owner".
  if (err.name === 'ValidationError') {
    const errors = {};
    for (const [field, problem] of Object.entries(err.errors)) {
      errors[field] =
        problem.name === 'CastError' ? `${field} has an invalid value` : problem.message;
    }
    return res.status(400).json({ message: 'Please fix the marked fields', errors });
  }

  // The id in the URL does not look like a MongoDB id.
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Bug id is not valid' });
  }

  // Full details go to the server log only, never to the user.
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server' });
}
