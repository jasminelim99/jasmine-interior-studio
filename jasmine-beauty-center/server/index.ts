// Local server: `npm run dev` (with Vite) or `npm start` (serves the built site from dist/).
import path from 'node:path';
import { createApp } from './app.js';
import { adminPasswordFromEnv } from './config.js';
import { getDb } from './db.js';

const PORT = Number(process.env.PORT ?? 3001);
const isProduction = process.env.NODE_ENV === 'production';
const { password, error } = adminPasswordFromEnv(isProduction);
if (error) {
  console.error(`[jasmine] ${error} Refusing to start.`);
  process.exit(1);
}

await getDb(); // connect, create tables and add the catalogue if needed
const app = createApp({ db: getDb, adminPassword: password, staticDir: isProduction ? path.resolve('dist') : undefined });
app.listen(PORT, () => console.log(`[jasmine] API listening on http://localhost:${PORT}`));
