import express from 'express';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

// Turn JSON request bodies into JavaScript objects (req.body).
app.use(express.json());

// Quick check that the server is running.
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// These two must stay last: they run only when no route above answered.
app.use(notFound);
app.use(errorHandler);

export default app;
