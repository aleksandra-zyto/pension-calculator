import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = process.env.PORT ?? 3001;

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// GET /api/assumptions is added in the next step (F1): it serves the
// versioned, Zod-validated assumptions config. No endpoint accepts user
// data, and request bodies/inputs are never logged.

if (process.env.NODE_ENV === 'production') {
  const webDist = path.join(__dirname, '../../web/dist');
  app.use(express.static(webDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(webDist, 'index.html'));
  });
}

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
