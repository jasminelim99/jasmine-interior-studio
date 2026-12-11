import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApp } from '../server/app.ts';
import { openDb } from '../server/db.ts';
import { addDays, dayOfWeek, nowAtCenter } from '../shared/types.ts';

let server: Server;
let base = '';
let token = '';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'jasmine-test-'));
const db = openDb(':memory:');

// A future Tuesday (open 10:00–18:00, like every day, in the default settings).
let day = addDays(nowAtCenter().date, 7);
while (dayOfWeek(day) !== 2) day = addDays(day, 1);

async function call(method: string, url: string, body?: unknown, auth = false) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: res.status, body: await res.json() };
}

before(async () => {
  const app = createApp({ db, adminPassword: 'test-password-123', uploadDir: tmp });
  await new Promise<void>((r) => { server = app.listen(0, () => r()); });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  token = (await call('POST', '/api/admin/login', { password: 'test-password-123' })).body.token;
});
after(() => server.close());

const treatmentId = () => (db.prepare("SELECT id FROM treatments WHERE slug = 'deep-cleansing-acne-facial'").get() as { id: number }).id;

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
  const r = await call('GET', `/api/availability?treatmentId=${treatmentId()}&date=${day}`);
  const times = r.body.slots.map((s: { time: string }) => s.time);
  assert.equal(times[0], '10:00');
  assert.equal(times.at(-1), '16:30'); // a 75 min treatment must end by 18:00
});

test('booking starts as pending and does not expose the phone number', async () => {
  const r = await call('POST', '/api/appointments', {
    treatmentId: treatmentId(), date: day, time: '14:00', customerName: 'Aina Test', phone: '012-111 2222', clientRef: 'c-1',
  });
  assert.equal(r.status, 201);
  assert.equal(r.body.status, 'pending');
  assert.equal(r.body.firstName, 'Aina');
  assert.equal(r.body.phone, undefined);
  const again = await call('GET', `/api/appointments/${r.body.ref}`);
  assert.equal(again.body.phone, undefined);
});

test('the same submission sent twice creates one appointment', async () => {
  const body = { treatmentId: treatmentId(), date: day, time: '16:00', customerName: 'Dup Test', phone: '012-999 0000', clientRef: 'c-dup' };
  const a = await call('POST', '/api/appointments', body);
  const b = await call('POST', '/api/appointments', body);
  assert.equal(a.status, 201);
  assert.equal(b.status, 200);
  assert.equal(a.body.ref, b.body.ref);
});

test('pending requests do not block a slot; approving blocks overlapping times; a second overlapping approval is refused', async () => {
  const first = await call('POST', '/api/appointments', { treatmentId: treatmentId(), date: day, time: '11:00', customerName: 'One', phone: '0123000001' });
  const second = await call('POST', '/api/appointments', { treatmentId: treatmentId(), date: day, time: '11:30', customerName: 'Two', phone: '0123000002' });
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

  const avail = await call('GET', `/api/availability?treatmentId=${treatmentId()}&date=${day}`);
  const slot = (t: string) => avail.body.slots.find((s: { time: string }) => s.time === t);
  assert.equal(slot('11:00').available, false);
  assert.equal(slot('12:00').available, false); // 75-minute treatment from 11:00 runs to 12:15
  assert.equal(slot('12:30').available, true);

  const late = await call('POST', '/api/appointments', { treatmentId: treatmentId(), date: day, time: '12:00', customerName: 'Three', phone: '0123000003' });
  assert.equal(late.status, 409);

  // Cancelling frees the time again.
  await call('PATCH', `/api/admin/appointments/${id1}`, { status: 'cancelled' }, true);
  const after = await call('GET', `/api/availability?treatmentId=${treatmentId()}&date=${day}`);
  assert.equal(after.body.slots.find((s: { time: string }) => s.time === '11:00').available, true);
});

test('closed days and unavailable dates cannot be booked', async () => {
  let monday = day;
  while (dayOfWeek(monday) !== 1) monday = addDays(monday, 1);
  const settings = (await call('GET', '/api/admin/settings', undefined, true)).body;
  const hours = settings.hours.map((h: object, i: number) => (i === 1 ? { ...h, closed: true } : h));
  await call('PUT', '/api/admin/settings', { ...settings, hours }, true);
  const r = await call('GET', `/api/availability?treatmentId=${treatmentId()}&date=${monday}`);
  assert.match(r.body.closedReason, /closed/i);

  const holiday = addDays(day, 1);
  const saved = await call('PUT', '/api/admin/settings', { ...settings, unavailableDates: [holiday] }, true);
  assert.equal(saved.status, 200);
  const blocked = await call('POST', '/api/appointments', { treatmentId: treatmentId(), date: holiday, time: '12:00', customerName: 'Holiday', phone: '0123000004' });
  assert.equal(blocked.status, 409);
});

test('booking validates name and phone', async () => {
  const r = await call('POST', '/api/appointments', { treatmentId: treatmentId(), date: day, time: '15:00', customerName: 'A', phone: 'abc' });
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
