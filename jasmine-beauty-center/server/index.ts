import path from 'node:path';
import { createApp } from './app.js';
import { openDb } from './db.js';
import { seedDemoActivity } from './demo.js';

const PORT = Number(process.env.PORT ?? 3001);
const isProduction = process.env.NODE_ENV === 'production';
let adminPassword = process.env.ADMIN_PASSWORD ?? '';
if (isProduction && adminPassword.length < 12) {
  console.error('[jasmine] ADMIN_PASSWORD must be set to at least 12 characters in production. Refusing to start.');
  process.exit(1);
}
if (!adminPassword) {
  adminPassword = 'jasmine-admin';
  console.warn('[jasmine] ADMIN_PASSWORD is not set: using the demo password "jasmine-admin". Set it before going live.');
}

const db = openDb();
const flag = db.prepare("SELECT 1 FROM settings WHERE key = 'demo_seeded'").get();
const empty = (db.prepare('SELECT COUNT(*) AS n FROM customers').get() as { n: number }).n === 0;
if (!flag && empty && process.env.SEED_DEMO !== '0') {
  seedDemoActivity(db);
  console.log('[jasmine] Added demo appointments and orders.');
}
db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('demo_seeded', '1')").run();

const app = createApp({
  db,
  adminPassword,
  uploadDir: process.env.UPLOAD_DIR ?? path.resolve('data', 'uploads'),
  staticDir: isProduction ? path.resolve('dist') : undefined,
});

app.listen(PORT, () => console.log(`[jasmine] API listening on http://localhost:${PORT}`));
