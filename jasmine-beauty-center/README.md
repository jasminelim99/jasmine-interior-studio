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

The treatment menu in `server/catalog.ts` is transcribed from the Jasmine Beauty Center
catalogues. The center focuses on facial and skincare, with three categories:
Facial Treatment (3), Acne Treatment (6) and Skin Rejuvenation (4). The photos on the cards
come from the same catalogues.

- Every treatment's duration can be changed in Admin › Treatments. Durations plan the booking
  slots; untick "Show duration on website" to keep one private.
- Acne Extraction books 75 minutes.
- Skin Rejuvenation uses 60 minutes as an internal estimate, **hidden from customers** until
  you confirm it and tick "Show duration on website".
- Older databases are upgraded automatically on start: treatments from retired categories
  (Hair Removal, Lash) are switched off and hidden everywhere, including booking and the admin.
  Featured treatments and opening hours are reset once to the new defaults.

## Before going live

1. **Durations:** confirm the Skin Rejuvenation durations and each facial's duration.
2. **Address:** the location is Miri, Sarawak. Add the full street address in Admin › Settings
   (it is also used for the map).
3. **Social links:** Instagram and Facebook stay hidden until you add their URLs in
   Admin › Settings.
4. **Products:** the products are demo entries, not the final catalogue. Replace them in
   Admin › Products (or in `server/catalog.ts`) when the real product list is ready.
5. **Hero photo:** to change it, upload a new wide photo (face on the right) in
   Admin › Settings › Homepage hero photo.

Opening hours are Monday to Sunday, 10:00 AM – 6:00 PM (editable in Admin › Settings).

## Pages

| Customer | Admin |
| --- | --- |
| `/` homepage: hero, 3 categories, 3 featured treatments, about band | Dashboard: totals and recent activity |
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
