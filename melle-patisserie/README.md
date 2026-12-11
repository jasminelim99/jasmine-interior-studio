# MELLE PÂTISSERIE

*French-Inspired Cakes & Desserts.*

Website and online ordering system for MELLE PÂTISSERIE, a modern French dessert café.
Customers browse the menu, choose sizes/flavours and quantities, check out for pickup or
delivery, and receive an order number. Staff manage orders and the menu from a protected
admin dashboard.

## Quick start

Requires Node.js 20+.

```bash
cd melle-patisserie
npm install
npm run dev          # API on :3001, website on http://localhost:5173
```

Production:

```bash
npm run build
ADMIN_PASSWORD=your-secret npm start    # serves site + API on http://localhost:3001
```

Admin dashboard: **/admin** (also linked as "Staff login" in the footer).
In development, without `ADMIN_PASSWORD`, the demo password is `melle-admin` and a warning is printed. In production (`npm start`) the server refuses to start unless `ADMIN_PASSWORD` is set to 12+ characters.

## Stack

| Layer | Choice |
| --- | --- |
| Frontend | React 19 + TypeScript, Vite, React Router, plain CSS design tokens |
| Backend | Express 5 (TypeScript via `tsx`) |
| Database | SQLite (`better-sqlite3`), file at `data/melle.db` |
| Fonts | Cormorant Garamond (headings), Jost (UI/body), self-hosted via Fontsource |

```
shared/types.ts      types, categories, pricing helpers used by client AND server
server/catalog.ts    seed menu (edit this to change the default catalogue)
server/db.ts         schema, queries, order numbers, admin sessions
server/app.ts        REST API + validation
src/                 React site (pages/, components/, lib/cart.tsx, styles.css)
tests/               API tests (node:test) and Playwright end-to-end journey
```

## How ordering works

- The cart lives in the browser (localStorage) and is re-checked against the live menu on
  the cart and checkout pages, so price changes and sold-out items are shown before paying.
- **Submitted orders are stored in SQLite.** The server ignores client prices and
  recalculates every line from the database (base price + option surcharges), adds the
  RM 8.00 delivery fee when applicable, and rejects sold-out items (HTTP 409).
- Order numbers look like `ML-261211-HCJEW` (date + 5 unambiguous random characters,
  unique in the database).
- No payment gateway: payment is collected on pickup/delivery (demo scope).
- Header search (magnifier icon) shows live matches; Enter opens `/menu?q=…`.
- The account icon opens **Track your order** (`/track`): look up an order number, or pick
  one of the last five orders placed on that device. There are no customer accounts.

## Managing the menu

- **Live:** Admin → Menu Management — add/edit products, prices, descriptions, images
  (upload or https URL), options, “Signature” flag, and Available / Sold out toggle.
- **Options format** in the admin form, one group per line:
  `Size: Slice | 6" Whole cake +100 | 8" Whole cake +150`
- Keep descriptions to one short sentence; cards show two lines at most.
- **Reset to the seed catalogue:** edit `server/catalog.ts`, then `npm run seed`
  (replaces products; orders are kept).

## API

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/products[?category=]` | Public menu |
| GET | `/api/products/:slug` | Product details |
| POST | `/api/orders` | Place order (validated, priced server-side) |
| GET | `/api/orders/:orderNumber` | Confirmation page data |
| POST | `/api/admin/login` | `{ password }` → `{ token }` (rate-limited) |
| GET | `/api/admin/orders[?status=]` | Bearer token required |
| PATCH | `/api/admin/orders/:id` | `{ status: pending \| preparing \| ready \| completed }` |
| GET/POST/PUT | `/api/admin/products[/:id]` | Menu management |
| POST | `/api/admin/uploads` | `{ dataUrl }` image upload (JPG/PNG/WebP, ≤ 4 MB) |

## Testing

```bash
npm test                         # 17 API tests against an in-memory database
npm run build && npm start &     # then, with Playwright installed:
npm run test:e2e                 # full journey + search + order tracking on desktop (1440), iPad (820), mobile (390)
```

The e2e suite walks Home → Menu → Product Details → quantity/options → Cart → Checkout →
Confirmation, then the admin flow (login, order details, status update, sold-out toggle,
price edit), and asserts no horizontal scrolling on every page. Screenshots are written
to `test-results/`. Playwright is not a project dependency; install it with
`npm i -D playwright && npx playwright install chromium` if needed.

## Before going live

- Replace the placeholder address, phone, email and social links
  (`src/pages/Home.tsx`, `src/components/Footer.tsx`).
- Set a strong `ADMIN_PASSWORD`.
- Host somewhere with a persistent disk for `data/` (SQLite + uploads), e.g. a VPS,
  Railway/Render/Fly.io with a volume. Serverless hosts without a disk will lose orders.
- Photography credits: `public/images/CREDITS.md`.
