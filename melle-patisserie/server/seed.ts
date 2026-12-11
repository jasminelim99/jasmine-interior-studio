// Resets the product catalogue to server/catalog.ts. Orders are left untouched.
import { openDb, seedProducts } from './db.js';

const db = openDb();
seedProducts(db, process.argv.includes('--reset'));
const n = (db.prepare('SELECT COUNT(*) AS n FROM products').get() as { n: number }).n;
console.log(`[melle] Catalogue seeded: ${n} products.`);
