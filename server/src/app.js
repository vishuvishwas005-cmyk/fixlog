import path from 'node:path';
import express from 'express';
import bugRoutes from './routes/bugRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

// Turn JSON request bodies into JavaScript objects (req.body).
app.use(express.json());

// Quick check that the server is running.
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/bugs', bugRoutes);
app.use('/api/stats', statsRoutes);

// In production this server also sends the built React website.
if (process.env.NODE_ENV === 'production') {
  const websiteFolder = path.join(import.meta.dirname, '../../client/dist');

  // Unknown /api addresses must get a JSON 404, not the website.
  app.use('/api', notFound);
  app.use(express.static(websiteFolder));

  // Any other address opens the website, so refreshing a page works.
  app.get('/{*page}', (req, res) => {
    res.sendFile(path.join(websiteFolder, 'index.html'));
  });
}

// These two must stay last: they run only when no route above answered.
app.use(notFound);
app.use(errorHandler);

export default app;
