import path from 'node:path';
import { createApp } from './app.js';
import { openDb } from './db.js';

const PORT = Number(process.env.PORT ?? 3001);
let adminPassword = process.env.ADMIN_PASSWORD ?? '';
const isProduction = process.env.NODE_ENV === 'production';
if (isProduction && adminPassword.length < 12) {
  console.error('[melle] ADMIN_PASSWORD must be set to at least 12 characters in production. Refusing to start.');
  process.exit(1);
}
if (!adminPassword) {
  adminPassword = 'melle-admin';
  console.warn('[melle] ADMIN_PASSWORD is not set — using the demo password "melle-admin". Set it before going live.');
}

const db = openDb();
const app = createApp({
  db,
  adminPassword,
  uploadDir: process.env.UPLOAD_DIR ?? path.resolve('data', 'uploads'),
  staticDir: isProduction ? path.resolve('dist') : undefined,
});

app.listen(PORT, () => console.log(`[melle] API listening on http://localhost:${PORT}`));
