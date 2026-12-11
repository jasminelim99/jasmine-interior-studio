# Jasmine Beauty Center

Website, appointment booking (manual approval), product ordering and admin dashboard for
Jasmine Beauty Center. Design: Modern Luxury × Champagne Beige (Warm Ivory `#F7F1E8`,
Champagne Beige `#E8D8C3`, Soft Champagne Gold `#C6A77B`, Warm Taupe `#8B7967`,
Deep Chocolate `#49392F`), Cormorant Garamond headings, Jost body text.

## Quick start

Requires Node.js 20+.

```bash
cd jasmine-beauty-center
npm install
npm run dev        # API on :3001, website on http://localhost:5173
npm test           # API tests
```

Production:

```bash
npm run build
ADMIN_PASSWORD=your-long-secret npm start   # site + API on http://localhost:3001
```

Admin: **/admin** (footer link "Staff"). In development the demo password is `jasmine-admin`.
In production the server refuses to start unless `ADMIN_PASSWORD` has 12+ characters.

## Before going live

1. **Hero photo:** save the model photo as `public/images/hero-model.jpg`, or upload it in
   Admin › Settings › Homepage hero photo. Until then the hero shows a placeholder.
2. **Catalogue:** the treatments and products in `server/catalog.ts` are demo entries.
   Replace them with the real catalogue (or edit them in the admin), then `npm run seed`
   to reset a database.
3. **Business details:** address, phone, WhatsApp, social links and hours are placeholders.
   Edit them in Admin › Settings.

## Pages

| Customer | Admin |
| --- | --- |
| `/` homepage: hero, 5 categories, 3 featured treatments, about band | Dashboard: totals and recent activity |
| `/treatments` filterable by category | Appointments: approve, decline, complete, cancel |
| `/products` filterable, add to cart | Orders: view and update status |
| `/book` → `/booking/:ref` | Treatments / Products: add, edit, prices, images, enable, sold out, featured |
| `/cart` → `/checkout` → `/order/:ref` | Customers: details with appointment and order history |
| `/about`, `/contact` (map, WhatsApp, social) | Settings: hours, slot interval, notice, closed dates, hero photo, business details |

The homepage shows the first three treatments marked **Featured**.

## How booking works

- Customers pick a treatment, date and time, then send a request. It is saved as **Pending**;
  the confirmation page says clearly that it is not yet confirmed.
- The owner approves it in Admin › Appointments, which makes it **Confirmed**. Then it can
  be marked **Completed** or **Cancelled** (declining a request also cancels it, with a reason).
- Times come from business hours, the slot interval and the treatment duration. Only
  confirmed appointments block a time, including overlaps from longer treatments. Approving
  a request that overlaps a confirmed one is refused, so confirmed slots never double-book.
- Closed weekdays, unavailable dates, the booking window and minimum notice are enforced on
  the server, in the center's time zone (Asia/Kuala_Lumpur).

## How ordering works

- The cart lives in the browser. The server recalculates prices, rejects sold-out or hidden
  products, requires an address for delivery and adds the RM 10 delivery fee.
- Orders get a reference like `JO-7KQ2MX` and start as **Pending**. No online payment:
  "Pay at store" or "Pay on delivery".

## Privacy and safety

- Admin API routes need a session token (12-hour expiry; login is rate limited).
- Public confirmation pages show only the customer's first name: no phone number or address.
- Duplicate submissions (double clicks, retries) return the original booking or order.

## Stack

React 19 + Vite + React Router, Express 5 (`tsx`), SQLite (`better-sqlite3`, `data/jasmine.db`).

```
shared/types.ts   types, statuses, slot and validation rules used by site and server
server/catalog.ts demo catalogue and default settings
server/db.ts      schema and queries
server/app.ts     REST API and validation
server/demo.ts    demo appointments, orders and customers
src/              website and admin (src/pages/admin)
tests/            API tests
```
