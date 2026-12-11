// API tests: run with `npm test`. Uses an in-memory SQLite database.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApp } from '../server/app.ts';
import { openDb } from '../server/db.ts';
import type { Order, Product } from '../shared/types.ts';

let server: Server;
let base = '';
let token = '';

const call = async (method: string, url: string, body?: unknown, auth = false) => {
  const res = await fetch(base + url, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(auth ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
};

const validOrder = (items: unknown[]) => ({
  customerName: 'Aisyah Tan', phone: '012-345 6789', orderType: 'pickup', items,
});

before(async () => {
  const app = createApp({
    db: openDb(':memory:'), adminPassword: 'test-pass',
    uploadDir: path.join(os.tmpdir(), `melle-test-uploads-${process.pid}`),
  });
  await new Promise<void>((r) => { server = app.listen(0, () => r()); });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => server.close());

describe('catalogue', () => {
  test('lists seeded products with prices in sen', async () => {
    const { status, data } = await call('GET', '/api/products');
    assert.equal(status, 200);
    assert.ok(data.length >= 30);
    const fraisier = data.find((p: Product) => p.slug === 'strawberry-fraisier');
    assert.equal(fraisier.price, 1890);
    assert.equal(fraisier.options[0].name, 'Size');
  });
  test('filters by category', async () => {
    const { data } = await call('GET', '/api/products?category=tiramisu');
    assert.ok(data.length > 0 && data.every((p: Product) => p.category === 'tiramisu'));
  });
  test('rejects unknown category and slug', async () => {
    assert.equal((await call('GET', '/api/products?category=pizza')).status, 400);
    assert.equal((await call('GET', '/api/products/nope')).status, 404);
  });
});

describe('orders', () => {
  let products: Product[];
  before(async () => { products = (await call('GET', '/api/products')).data; });
  const bySlug = (s: string) => products.find((p) => p.slug === s)!;

  test('calculates totals server-side, including options and delivery fee', async () => {
    const fraisier = bySlug('strawberry-fraisier');
    const latte = bySlug('cafe-latte');
    const { status, data } = await call('POST', '/api/orders', {
      ...validOrder([
        { productId: fraisier.id, quantity: 2, options: { Size: '6" Whole cake' } }, // (18.90+100)*2 = 237.80
        { productId: latte.id, quantity: 3, options: { Temperature: 'Iced', Milk: 'Oat milk' } }, // (12+1+2.5)*3 = 46.50
      ]),
      orderType: 'delivery', address: '12 Jalan Placeholder, 50000 Kuala Lumpur',
      // Client-sent prices must be ignored
      subtotal: 1, total: 1,
    });
    assert.equal(status, 201);
    const o = data as Order;
    assert.match(o.orderNumber, /^ML-\d{6}-[2-9A-HJKMNP-Z]{5}$/);
    assert.equal(o.subtotal, 23780 + 4650);
    assert.equal(o.deliveryFee, 800);
    assert.equal(o.total, 23780 + 4650 + 800);
    assert.equal(o.status, 'pending');
    assert.equal(o.items[0].unitPrice, 11890);
  });

  test('fills default options and charges no fee for pickup', async () => {
    const tiramisu = bySlug('classic-tiramisu');
    const { data } = await call('POST', '/api/orders', validOrder([{ productId: tiramisu.id, quantity: 1 }]));
    assert.deepEqual(data.items[0].options, { Size: 'Individual' });
    assert.equal(data.deliveryFee, 0);
    assert.equal(data.total, 1690);
    assert.equal(data.address, null);
  });

  test('order is persisted and retrievable by number', async () => {
    const created = (await call('POST', '/api/orders', validOrder([{ productId: bySlug('butter-croissant').id, quantity: 4 }]))).data;
    const { status, data } = await call('GET', `/api/orders/${created.orderNumber}`);
    assert.equal(status, 200);
    assert.equal(data.total, 3400);
  });

  test('order numbers are unique', async () => {
    const id = bySlug('butter-croissant').id;
    const numbers = new Set<string>();
    for (let i = 0; i < 25; i++) numbers.add((await call('POST', '/api/orders', validOrder([{ productId: id, quantity: 1 }]))).data.orderNumber);
    assert.equal(numbers.size, 25);
  });

  test('validates customer fields', async () => {
    const id = bySlug('butter-croissant').id;
    const r = await call('POST', '/api/orders', { customerName: '', phone: 'abc', orderType: 'delivery', address: '', items: [{ productId: id, quantity: 1 }] });
    assert.equal(r.status, 400);
    assert.deepEqual(Object.keys(r.data.fields).sort(), ['address', 'customerName', 'phone']);
  });

  test('rejects empty cart, bad quantities, bad options', async () => {
    const id = bySlug('strawberry-fraisier').id;
    assert.equal((await call('POST', '/api/orders', validOrder([]))).status, 400);
    assert.equal((await call('POST', '/api/orders', validOrder([{ productId: id, quantity: 0 }]))).status, 400);
    assert.equal((await call('POST', '/api/orders', validOrder([{ productId: id, quantity: 1.5 }]))).status, 400);
    assert.equal((await call('POST', '/api/orders', validOrder([{ productId: id, quantity: 1, options: { Size: 'Huge' } }]))).status, 400);
  });

  test('rejects sold-out products with 409', async () => {
    const soldOut = bySlug('hazelnut-praline-cake');
    assert.equal(soldOut.available, false);
    const r = await call('POST', '/api/orders', validOrder([{ productId: soldOut.id, quantity: 1 }]));
    assert.equal(r.status, 409);
    assert.match(r.data.error, /sold out/);
  });
});

describe('admin', () => {
  test('protects admin routes', async () => {
    assert.equal((await call('GET', '/api/admin/orders')).status, 401);
    assert.equal((await call('POST', '/api/admin/login', { password: 'wrong' })).status, 401);
  });

  test('logs in and lists orders', async () => {
    const r = await call('POST', '/api/admin/login', { password: 'test-pass' });
    assert.equal(r.status, 200);
    token = r.data.token;
    const orders = await call('GET', '/api/admin/orders', undefined, true);
    assert.equal(orders.status, 200);
    assert.ok(orders.data.length > 0);
    assert.ok(orders.data[0].items.length > 0);
  });

  test('updates order status', async () => {
    const [first] = (await call('GET', '/api/admin/orders', undefined, true)).data;
    const r = await call('PATCH', `/api/admin/orders/${first.id}`, { status: 'preparing' }, true);
    assert.equal(r.data.status, 'preparing');
    assert.equal((await call('PATCH', `/api/admin/orders/${first.id}`, { status: 'eaten' }, true)).status, 400);
    const filtered = (await call('GET', '/api/admin/orders?status=preparing', undefined, true)).data;
    assert.ok(filtered.some((o: Order) => o.id === first.id));
  });

  test('marks products sold out / available and blocks ordering', async () => {
    const products = (await call('GET', '/api/admin/products', undefined, true)).data as Product[];
    const croissant = products.find((p) => p.slug === 'butter-croissant')!;
    const off = await call('PUT', `/api/admin/products/${croissant.id}`, { available: false }, true);
    assert.equal(off.data.available, false);
    assert.equal((await call('POST', '/api/orders', validOrder([{ productId: croissant.id, quantity: 1 }]))).status, 409);
    await call('PUT', `/api/admin/products/${croissant.id}`, { available: true, price: 950 }, true);
    const ok = await call('POST', '/api/orders', validOrder([{ productId: croissant.id, quantity: 2 }]));
    assert.equal(ok.data.total, 1900);
  });

  test('creates and edits a product with options', async () => {
    const created = await call('POST', '/api/admin/products', {
      name: 'Pistachio Éclair', category: 'pastries', description: 'Choux, pistachio crème.', price: 1290,
      image: '/images/butter-croissant.jpg', available: true, featured: false,
      options: [{ name: 'Box', choices: [{ label: 'Single', priceDelta: 0 }, { label: 'Four', priceDelta: 3500 }] }],
    }, true);
    assert.equal(created.status, 201);
    assert.equal(created.data.slug, 'pistachio-eclair');
    const edited = await call('PUT', `/api/admin/products/${created.data.id}`, { image: 'https://images.unsplash.com/photo-x', price: 1390 }, true);
    assert.equal(edited.data.price, 1390);
    assert.equal((await call('GET', '/api/products/pistachio-eclair')).data.price, 1390);
    const bad = await call('POST', '/api/admin/products', { name: 'X', category: 'nope', price: -1, image: 'javascript:alert(1)' }, true);
    assert.equal(bad.status, 400);
    assert.ok(bad.data.fields.name && bad.data.fields.category && bad.data.fields.price && bad.data.fields.image);
  });

  test('accepts image uploads', async () => {
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
    const r = await call('POST', '/api/admin/uploads', { dataUrl: png }, true);
    assert.equal(r.status, 201);
    const img = await fetch(base + r.data.url);
    assert.equal(img.status, 200);
    assert.equal((await call('POST', '/api/admin/uploads', { dataUrl: 'data:text/html;base64,PGI+' }, true)).status, 400);
  });

  test('logout revokes the token', async () => {
    await call('POST', '/api/admin/logout', undefined, true);
    assert.equal((await call('GET', '/api/admin/orders', undefined, true)).status, 401);
  });
});
