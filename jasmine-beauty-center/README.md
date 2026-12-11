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

## Catalogue

The treatment menu in `server/catalog.ts` is transcribed from the five Jasmine Beauty Center
catalogues: Facial (3), Acne Treatment (6), Skin Rejuvenation (4), Hair Removal (4) and Lash
(4 styles and 3 add-ons). The photos on the cards come from the same catalogues.

- Prices can be fixed (RM 128), a starting price (Bikini: From RM 98) or "Price on consultation"
  (the four lash styles, which have no price in the catalogue).
- Booking needs a duration to plan time slots. Where a catalogue gives none (Skin Rejuvenation,
  Hair Removal, Lash), an estimate is used and **hidden from customers**. Confirm them in
  Admin › Treatments and tick "Show duration on website" once correct.
- Acne Extraction is listed as 60–75 minutes; it books 75 minutes.
- A database created before this catalogue is upgraded automatically on start: the old demo
  treatments are disabled and the catalogue is added.

## Before going live

1. **Durations:** confirm the estimated durations above.
2. **Lash prices:** add prices for the four lash styles if you want them shown.
3. **Opening hours and social links:** the hours are placeholders and Instagram/Facebook are
   empty. Edit them in Admin › Settings. Location (Miri, Sarawak) and phone (012-345 6789)
   come from the catalogues; add a full street address there for the map.
4. **Products:** the products in `server/catalog.ts` are still demo entries. Replace them
   with the real product catalogue, or edit them in the admin.
5. **Hero photo:** to change it, upload a new wide photo (face on the right) in
   Admin › Settings › Homepage hero photo.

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
