// npm run seed: reset the database to the demo catalogue and demo activity.
import { openDb, seedCatalogue } from './db.js';
import { seedDemoActivity } from './demo.js';

const db = openDb();
seedCatalogue(db, process.argv.includes('--reset'));
seedDemoActivity(db);
db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('demo_seeded', '1')").run();
console.log('[jasmine] Database reset with demo catalogue and activity.');
