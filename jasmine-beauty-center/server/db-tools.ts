// Database tasks, run from your computer against the database in DATABASE_URL:
//   npm run db:setup           create the tables and add the 13 treatments and 8 demo products (safe to repeat)
//   npm run db:clear-activity  remove all bookings, orders and customers (keeps treatments, products, settings, photos)
//   npm run db:reset           delete everything and start again with the catalogue only
import { clearActivity, openDb, seedCatalogue } from './db.js';

const task = process.argv[2];
const db = await openDb(undefined, { max: 2 }); // also creates tables and the catalogue on a new database
try {
  if (task === 'clear-activity') {
    await clearActivity(db);
    console.log('[jasmine] Removed all bookings, orders and customers.');
  } else if (task === 'reset') {
    await seedCatalogue(db, true);
    console.log('[jasmine] Database reset: 13 treatments and 8 demo products, no bookings or orders.');
  } else if (task === 'setup') {
    const r = await db.one<{ t: number; p: number; a: number; o: number }>(
      'SELECT (SELECT COUNT(*) FROM treatments WHERE active = 1) AS t, (SELECT COUNT(*) FROM products) AS p, (SELECT COUNT(*) FROM appointments) AS a, (SELECT COUNT(*) FROM orders) AS o');
    console.log(`[jasmine] Database ready: ${r!.t} active treatments, ${r!.p} products, ${r!.a} bookings, ${r!.o} orders.`);
  } else {
    console.error('Usage: tsx server/db-tools.ts setup | clear-activity | reset');
    process.exitCode = 1;
  }
} finally {
  await db.close();
}
