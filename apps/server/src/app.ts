import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Express } from 'express';
import type { AssumptionsConfig } from 'shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp(assumptions: AssumptionsConfig): Express {
  const app = express();

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/assumptions', (_req, res) => {
    res.set('Cache-Control', 'public, max-age=3600');
    res.json(assumptions);
  });

  if (process.env.NODE_ENV === 'production') {
    const webDist = path.join(__dirname, '../../web/dist');
    app.use(express.static(webDist));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(webDist, 'index.html'));
    });
  }

  return app;
}
