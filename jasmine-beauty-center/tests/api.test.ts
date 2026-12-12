import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApp } from '../server/app.ts';
import { clearActivity, openDb, type DB } from '../server/db.ts';
import { addDays, dayOfWeek, nowAtCenter } from '../shared/types.ts';

// Tests use their own throwaway database (never DATABASE_URL), wiped before each run.
const TEST_URL = process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/jasmine_test';
if (!/test/.test(new URL(TEST_URL).pathname)) throw new Error('TEST_DATABASE_URL must name a database containing "test".');

let server: Server;
let base = '';
let token = '';
let db: DB;
let tid = 0; // Deep Cleansing Acne Facial, 75 minutes

// A future Tuesday (open 10:00–18:00, like every day, in the default settings).
let day = addDays(nowAtCenter().date, 7);
while (dayOfWeek(day) !== 2) day = addDays(day, 1);

async function call(method: string, url: string, body?: unknown, auth = false) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  return { status: res.status, body: text && res.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text, res };
}

before(async () => {
  const admin = new pg.Client({ connectionString: TEST_URL });
  await admin.connect();
  await admin.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  await admin.end();
  db = await openDb(TEST_URL);
  const app = createApp({ db, adminPassword: 'test-password-123' });
  await new Promise<void>((r) => { server = app.listen(0, () => r()); });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  token = (await call('POST', '/api/admin/login', { password: 'test-password-123' })).body.token;
  tid = (await db.one<{ id: number }>("SELECT id FROM treatments WHERE slug = 'deep-cleansing-acne-facial'"))!.id;
});
after(async () => {
  server.close();
  await db.close();
});

test('a new database has the catalogue and no bookings, orders or customers', async () => {
  const n = await db.one<Record<string, number>>(`SELECT
    (SELECT COUNT(*) FROM treatments) AS treatments, (SELECT COUNT(*) FROM products) AS products,
    (SELECT COUNT(*) FROM appointments) AS appointments, (SELECT COUNT(*) FROM orders) AS orders, (SELECT COUNT(*) FROM customers) AS customers`);
  assert.deepEqual(n, { treatments: 13, products: 8, appointments: 0, orders: 0, customers: 0 });
  const stats = (await call('GET', '/api/admin/dashboard', undefined, true)).body;
  assert.equal(stats.totalAppointments, 0);
  assert.equal(stats.totalOrders, 0);
});

test('catalogue offers only facial, acne and skin rejuvenation treatments', async () => {
  const r = await call('GET', '/api/treatments');
  assert.equal(r.status, 200);
  const cats = new Set(r.body.map((t: { category: string }) => t.category));
  assert.deepEqual([...cats].sort(), ['acne', 'facial', 'skin']);
  assert.equal(r.body.length, 13);
  const featured = r.body.filter((t: { featured: boolean }) => t.featured);
  assert.deepEqual(featured.map((t: { category: string }) => t.category).sort(), ['acne', 'facial', 'skin']);
  const extraction = r.body.find((t: { slug: string }) => t.slug === 'acne-extraction-treatment');
  assert.equal(extraction.duration, 75);
  const booster = r.body.find((t: { slug: string }) => t.slug === 'skin-booster');
  assert.equal(booster.duration, 60);
  assert.equal(booster.showDuration, false);
  assert.equal((await call('GET', '/api/treatments?category=lash')).status, 400);
  assert.equal((await call('GET', '/api/treatments?category=hair-removal')).status, 400);
});

test('open Monday to Sunday, 10:00 AM to 6:00 PM', async () => {
  const site = await call('GET', '/api/site');
  assert.equal(site.body.hours.length, 7);
  for (const h of site.body.hours) assert.deepEqual(h, { closed: false, open: '10:00', close: '18:00' });
  const r = await call('GET', `/api/availability?treatmentId=${tid}&date=${day}`);
  const times = r.body.slots.map((s: { time: string }) => s.time);
  assert.equal(times[0], '10:00');
  assert.equal(times.at(-1), '16:30'); // a 75 min treatment must end by 18:00
});

test('booking starts as pending and does not expose the phone number', async () => {
  const r = await call('POST', '/api/appointments', {
    treatmentId: tid, date: day, time: '14:00', customerName: 'Aina Test', phone: '012-111 2222', clientRef: 'c-1',
  });
  assert.equal(r.status, 201);
  assert.equal(r.body.status, 'pending');
  assert.equal(r.body.firstName, 'Aina');
  assert.equal(r.body.phone, undefined);
  const again = await call('GET', `/api/appointments/${r.body.ref}`);
  assert.equal(again.body.phone, undefined);
});

test('the same submission sent twice creates one appointment', async () => {
  const body = { treatmentId: tid, date: day, time: '16:00', customerName: 'Dup Test', phone: '012-999 0000', clientRef: 'c-dup' };
  const a = await call('POST', '/api/appointments', body);
  const b = await call('POST', '/api/appointments', body);
  assert.equal(a.status, 201);
  assert.equal(b.status, 200);
  assert.equal(a.body.ref, b.body.ref);
});

test('pending requests do not block a slot; approving blocks overlapping times; a second overlapping approval is refused', async () => {
  const first = await call('POST', '/api/appointments', { treatmentId: tid, date: day, time: '11:00', customerName: 'One', phone: '0123000001' });
  const second = await call('POST', '/api/appointments', { treatmentId: tid, date: day, time: '11:30', customerName: 'Two', phone: '0123000002' });
  assert.equal(first.status, 201);
  assert.equal(second.status, 201, 'pending request should not block another request');

  const list = (await call('GET', '/api/admin/appointments', undefined, true)).body as { id: number; ref: string }[];
  const id1 = list.find((a) => a.ref === first.body.ref)!.id;
  const id2 = list.find((a) => a.ref === second.body.ref)!.id;

  const ok = await call('PATCH', `/api/admin/appointments/${id1}`, { status: 'confirmed' }, true);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.status, 'confirmed');

  const clash = await call('PATCH', `/api/admin/appointments/${id2}`, { status: 'confirmed' }, true);
  assert.equal(clash.status, 409);

  const avail = await call('GET', `/api/availability?treatmentId=${tid}&date=${day}`);
  const slot = (t: string) => avail.body.slots.find((s: { time: string }) => s.time === t);
  assert.equal(slot('11:00').available, false);
  assert.equal(slot('12:00').available, false); // 75-minute treatment from 11:00 runs to 12:15
  assert.equal(slot('12:30').available, true);

  const late = await call('POST', '/api/appointments', { treatmentId: tid, date: day, time: '12:00', customerName: 'Three', phone: '0123000003' });
  assert.equal(late.status, 409);

  // Cancelling frees the time again.
  await call('PATCH', `/api/admin/appointments/${id1}`, { status: 'cancelled' }, true);
  const after = await call('GET', `/api/availability?treatmentId=${tid}&date=${day}`);
  assert.equal(after.body.slots.find((s: { time: string }) => s.time === '11:00').available, true);
});

test('closed days and unavailable dates cannot be booked', async () => {
  let monday = day;
  while (dayOfWeek(monday) !== 1) monday = addDays(monday, 1);
  const settings = (await call('GET', '/api/admin/settings', undefined, true)).body;
  const hours = settings.hours.map((h: object, i: number) => (i === 1 ? { ...h, closed: true } : h));
  await call('PUT', '/api/admin/settings', { ...settings, hours }, true);
  const r = await call('GET', `/api/availability?treatmentId=${tid}&date=${monday}`);
  assert.match(r.body.closedReason, /closed/i);

  const holiday = addDays(day, 1);
  const saved = await call('PUT', '/api/admin/settings', { ...settings, unavailableDates: [holiday] }, true);
  assert.equal(saved.status, 200);
  const blocked = await call('POST', '/api/appointments', { treatmentId: tid, date: holiday, time: '12:00', customerName: 'Holiday', phone: '0123000004' });
  assert.equal(blocked.status, 409);
});

test('booking validates name and phone', async () => {
  const r = await call('POST', '/api/appointments', { treatmentId: tid, date: day, time: '15:00', customerName: 'A', phone: 'abc' });
  assert.equal(r.status, 400);
  assert.ok(r.body.fields.customerName);
  assert.ok(r.body.fields.phone);
});

test('orders use server prices, need an address for delivery, reject sold-out items and start pending', async () => {
  const products = (await call('GET', '/api/products')).body as { id: number; price: number; available: boolean }[];
  const inStock = products.find((p) => p.available)!;
  const soldOut = products.find((p) => !p.available)!;

  const noAddr = await call('POST', '/api/orders', { customerName: 'Ord', phone: '0124445555', fulfilment: 'delivery', items: [{ productId: inStock.id, quantity: 1 }] });
  assert.equal(noAddr.status, 400);
  assert.ok(noAddr.body.fields.address);

  const so = await call('POST', '/api/orders', { customerName: 'Ord', phone: '0124445555', fulfilment: 'pickup', items: [{ productId: soldOut.id, quantity: 1 }] });
  assert.equal(so.status, 409);

  const body = { clientRef: 'o-1', customerName: 'Ord Test', phone: '0124445555', fulfilment: 'delivery', address: '1 Jalan Test, 47300 Petaling Jaya', items: [{ productId: inStock.id, quantity: 2, price: 1 }] };
  const ok = await call('POST', '/api/orders', body);
  assert.equal(ok.status, 201);
  assert.equal(ok.body.status, 'pending');
  assert.equal(ok.body.subtotal, inStock.price * 2);
  assert.equal(ok.body.total, inStock.price * 2 + 1000);
  assert.equal(ok.body.address, undefined);
  assert.equal(ok.body.phone, undefined);
  const dup = await call('POST', '/api/orders', body);
  assert.equal(dup.body.ref, ok.body.ref);
});

test('admin routes require a valid session', async () => {
  for (const url of ['/api/admin/appointments', '/api/admin/orders', '/api/admin/customers', '/api/admin/settings', '/api/admin/dashboard']) {
    assert.equal((await call('GET', url)).status, 401, url);
  }
  assert.equal((await call('POST', '/api/admin/login', { password: 'wrong' })).status, 401);
});

test('admin changes show on the public site', async () => {
  const list = (await call('GET', '/api/admin/treatments', undefined, true)).body as { id: number; slug: string }[];
  const t = list.find((x) => x.slug === 'collagen-rejuvenation')!;
  await call('PUT', `/api/admin/treatments/${t.id}`, { active: false, price: 20500 }, true);
  const pub = (await call('GET', '/api/treatments')).body as { slug: string }[];
  assert.ok(!pub.some((x) => x.slug === 'collagen-rejuvenation'));
  const stats = (await call('GET', '/api/admin/dashboard', undefined, true)).body;
  assert.ok(stats.totalAppointments >= 4);
  const customers = (await call('GET', '/api/admin/customers', undefined, true)).body as { name: string; appointmentCount: number }[];
  assert.ok(customers.some((c) => c.name === 'Aina Test' && c.appointmentCount === 1));
});

test('two approvals for overlapping times at the same moment: only one succeeds', async () => {
  const d = addDays(day, 2);
  const a = await call('POST', '/api/appointments', { treatmentId: tid, date: d, time: '13:00', customerName: 'Race One', phone: '0123100001' });
  const b = await call('POST', '/api/appointments', { treatmentId: tid, date: d, time: '13:30', customerName: 'Race Two', phone: '0123100002' });
  const list = (await call('GET', `/api/admin/appointments?date=${d}`, undefined, true)).body as { id: number; ref: string }[];
  const ids = [a.body.ref, b.body.ref].map((ref) => list.find((x) => x.ref === ref)!.id);
  const results = await Promise.all(ids.map((id) => call('PATCH', `/api/admin/appointments/${id}`, { status: 'confirmed' }, true)));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
});

test('the same order sent twice at the same moment creates one order', async () => {
  const products = (await call('GET', '/api/products')).body as { id: number; available: boolean }[];
  const p = products.find((x) => x.available)!;
  const body = { clientRef: 'o-race', customerName: 'Race Order', phone: '0123200001', fulfilment: 'pickup', items: [{ productId: p.id, quantity: 1 }] };
  const [x, y] = await Promise.all([call('POST', '/api/orders', body), call('POST', '/api/orders', body)]);
  assert.equal(x.body.ref, y.body.ref);
  assert.deepEqual([x.status, y.status].sort(), [200, 201]);
  assert.equal((await db.one<{ n: number }>("SELECT COUNT(*) AS n FROM orders WHERE client_ref = 'o-race'"))!.n, 1);
});

test('store pickup orders are free and paid at the store', async () => {
  const products = (await call('GET', '/api/products')).body as { id: number; price: number; available: boolean }[];
  const p = products.find((x) => x.available)!;
  const r = await call('POST', '/api/orders', { customerName: 'Pick Up', phone: '0123300001', fulfilment: 'pickup', items: [{ productId: p.id, quantity: 3 }] });
  assert.equal(r.status, 201);
  assert.equal(r.body.deliveryFee, 0);
  assert.equal(r.body.total, p.price * 3);
  assert.equal(r.body.paymentMethod, 'Pay at store');
  const order = (await call('GET', '/api/admin/orders', undefined, true)).body.find((o: { ref: string }) => o.ref === r.body.ref);
  const upd = await call('PATCH', `/api/admin/orders/${order.id}`, { status: 'ready' }, true);
  assert.equal(upd.body.status, 'ready');
  assert.equal((await call('GET', `/api/orders/${r.body.ref}`)).body.status, 'ready');
});

test('admin photo uploads are stored in the database and served back', async () => {
  // A 1x1 JPEG.
  const jpeg = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==';
  const noAuth = await call('POST', '/api/admin/uploads', { dataUrl: `data:image/jpeg;base64,${jpeg}` });
  assert.equal(noAuth.status, 401);
  const up = await call('POST', '/api/admin/uploads', { dataUrl: `data:image/jpeg;base64,${jpeg}` }, true);
  assert.equal(up.status, 201);
  assert.match(up.body.url, /^\/uploads\/[a-f0-9]{16}\.jpg$/);
  const img = await fetch(base + up.body.url);
  assert.equal(img.status, 200);
  assert.equal(img.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(Buffer.from(await img.arrayBuffer()), Buffer.from(jpeg, 'base64'));
  assert.equal((await fetch(base + '/uploads/0000000000000000.jpg')).status, 404);
  assert.equal((await fetch(base + '/uploads/..%2Fsecret')).status, 404);
  const bad = await call('POST', '/api/admin/uploads', { dataUrl: 'data:text/html;base64,PGgxPg==' }, true);
  assert.equal(bad.status, 400);

  // The uploaded photo can be used on a product.
  const products = (await call('GET', '/api/admin/products', undefined, true)).body as { id: number }[];
  const saved = await call('PUT', `/api/admin/products/${products[0].id}`, { image: up.body.url }, true);
  assert.equal(saved.body.image, up.body.url);
});

test('sign-in is limited to 10 wrong passwords per 15 minutes, kept in the database', async () => {
  for (let i = 0; i < 10; i++) await call('POST', '/api/admin/login', { password: `wrong-${i}` });
  const blocked = await call('POST', '/api/admin/login', { password: 'test-password-123' });
  assert.equal(blocked.status, 429);
  await db.q('DELETE FROM login_attempts');
  assert.equal((await call('POST', '/api/admin/login', { password: 'test-password-123' })).status, 200);
});

test('clearing activity removes bookings, orders and customers but keeps the catalogue', async () => {
  await clearActivity(db);
  const n = await db.one<Record<string, number>>(`SELECT
    (SELECT COUNT(*) FROM treatments) AS treatments, (SELECT COUNT(*) FROM products) AS products,
    (SELECT COUNT(*) FROM appointments) AS appointments, (SELECT COUNT(*) FROM orders) AS orders,
    (SELECT COUNT(*) FROM customers) AS customers, (SELECT COUNT(*) FROM uploads) AS uploads`);
  assert.deepEqual(n, { treatments: 13, products: 8, appointments: 0, orders: 0, customers: 0, uploads: 1 });
});

test('if the database cannot be reached, visitors get a clear "temporarily unavailable" message', async () => {
  const offline = createApp({ db: async () => { throw Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:1'), { code: 'ECONNREFUSED' }); }, adminPassword: 'test-password-123' });
  const quota = createApp({ db: async () => { throw new Error('Your account or project has exceeded the compute time quota. Upgrade your plan to increase limits.'); }, adminPassword: 'test-password-123' });
  for (const app of [offline, quota]) {
    const s = await new Promise<Server>((r) => { const x = app.listen(0, () => r(x)); });
    const res = await fetch(`http://127.0.0.1:${(s.address() as AddressInfo).port}/api/treatments`);
    const body = await res.json();
    assert.equal(res.status, 503);
    assert.match(body.error, /temporarily unavailable/);
    assert.doesNotMatch(body.error, /upgrade|plan|quota/i); // customers never see upgrade prompts
    s.close();
  }
});
