// Runs when no route matched the request.
export function notFound(req, res) {
  res.status(404).json({ message: `Not found: ${req.method} ${req.path}` });
}

// Express knows this is an error handler because it has 4 parameters.
export function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body is not valid JSON' });
  }

  // Full details go to the server log only, never to the user.
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server' });
}
