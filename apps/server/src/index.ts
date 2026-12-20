import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';
import { loadAssumptions } from './assumptionsLoader.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.resolve(__dirname, '../../../config/assumptions.2026-27.json');
const port = process.env.PORT ?? 3001;

const assumptions = loadAssumptions(configPath);
const app = createApp(assumptions);

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
