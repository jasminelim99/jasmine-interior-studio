// Vercel Function: every /api/* and /uploads/* request is handled by the Express app.
import { createApp } from '../server/app.js';
import { adminPasswordFromEnv } from '../server/config.js';
import { getDb } from '../server/db.js';

const { password, error } = adminPasswordFromEnv(true);

export default createApp({
  db: getDb,
  adminPassword: password || crypto.randomUUID(), // unusable placeholder; configError blocks the API anyway
  configError: error ?? (process.env.DATABASE_URL || process.env.POSTGRES_URL ? undefined
    : 'The site is not set up yet: connect the Neon database so DATABASE_URL is set.'),
  trustProxy: true,
});
