# Jasmine Beauty Center

Website, appointment booking (manual approval), product ordering and admin dashboard for
Jasmine Beauty Center. Design: Modern Luxury × Champagne Beige (Warm Ivory `#F7F1E8`,
Champagne Beige `#E8D8C3`, Soft Champagne Gold `#C6A77B`, Warm Taupe `#8B7967`,
Deep Chocolate `#49392F`), Cormorant Garamond headings, Jost body text.

## Hosting: Vercel (Hobby, free) + Neon (Free plan)

The website is served by Vercel; bookings, orders, customers, settings and uploaded photos are
stored in a Neon PostgreSQL database. Both run on free plans, no payment details needed.
There is no online payment: customers pay at the store or on delivery.

### One-time setup (in your browser)

1. **Vercel project:** import this GitHub repository, and set
   *Settings › General › Root Directory* to `jasmine-beauty-center`.
   Framework, build command and output folder are read from `vercel.json`.
2. **Neon database:** in the Vercel project open *Storage › Create Database › Neon*, choose the
   **Free** plan, and connect it to the project (all environments). This adds `DATABASE_URL`.
   For the fastest pages, pick the same region as your Vercel Functions (default: Washington,
   D.C. `iad1` ↔ Neon *AWS US East 1*; or Singapore `sin1` ↔ Neon *AWS Asia Pacific 1*,
   set under *Settings › Functions*).
3. **Admin password:** in *Settings › Environment Variables* add `ADMIN_PASSWORD`
   (12+ characters) for Production and Preview.
4. Deploy. On the first request the tables are created and the 13 treatments and 8 demo
   products are added. There are no bookings, orders or customers yet.

If a setting is missing, the pages still load and the booking/shop/admin show
"The site is not set up yet: …" naming what to add.

### Environment variables

| Name | Where | Value |
| --- | --- | --- |
| `DATABASE_URL` | Vercel (added by the Neon integration) | Neon connection string (pooled, `sslmode=require`) |
| `ADMIN_PASSWORD` | Vercel, added by you | admin dashboard password, 12+ characters |

Nothing needs to be set in Neon itself. `POSTGRES_URL` is also accepted instead of `DATABASE_URL`.

### Before a demonstration

From your computer, with `DATABASE_URL` in `jasmine-beauty-center/.env` (copy it from
Vercel › Storage › your database › `.env.local` tab):

```bash
npm run db:clear-activity   # remove all bookings, orders and customers; keeps catalogue, settings, photos
npm run db:reset            # start over completely: catalogue only, default settings, no photos
npm run db:setup            # check the connection and show what is in the database
```

Neon's free database sleeps after 5 idle minutes; the first page after that takes a
few seconds while it wakes. Open the site once before presenting.

## Local development

Requires Node.js 22.9+ and a PostgreSQL database (local Postgres, or a Neon branch).

```bash
cd jasmine-beauty-center
cp .env.example .env   # set DATABASE_URL (and ADMIN_PASSWORD if you like)
npm install
npm run dev            # API on :3001, website on http://localhost:5173
npm test               # API tests: use TEST_DATABASE_URL (a database whose name contains "test"; it is wiped)
```

Admin: **/admin** (footer link "Staff"). Locally without `ADMIN_PASSWORD` the password is
`jasmine-admin`; on Vercel the admin is unavailable until `ADMIN_PASSWORD` (12+ characters) is set.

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

- Admin API routes need a session token (12-hour expiry). Sign-in allows 10 wrong passwords per
  15 minutes per visitor; sessions and the limit are kept in the database.
- Booking and approving are locked per date, so two overlapping appointments can never both be
  confirmed, even when two requests arrive at the same moment.
- Public confirmation pages show only the customer's first name: no phone number or address.
- Duplicate submissions (double clicks, retries) return the original booking or order.

## Stack

React 19 + Vite + React Router; Express 5 API running as one Vercel Function (`api/index.ts`);
PostgreSQL on Neon via `pg`. Uploaded photos are resized in the browser (max 2000 px) and stored
in the database, served from `/uploads/…`.

```
shared/types.ts     types, statuses, slot and validation rules used by site and server
server/catalog.ts   treatment catalogue, demo products and default settings
server/db.ts        schema, setup and queries (PostgreSQL)
server/app.ts       REST API and validation
server/config.ts    environment settings
server/db-tools.ts  db:setup, db:clear-activity, db:reset
server/index.ts     local server (npm run dev / npm start)
api/index.ts        Vercel Function entry
vercel.json         Vercel build and routing
src/                website and admin (src/pages/admin)
tests/              API tests
```
