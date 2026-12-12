# CoolAir Pro Website

Website for **CoolAir Pro**, Aircond Services in Miri, Sarawak, Malaysia.
*Breathe Better. Stay Cool.*

Plain HTML, CSS and JavaScript. There's no framework, no build step and no paid services, and it runs on any static host.

## Pages

| File | Page |
| --- | --- |
| `index.html` | Home: hero, What We Do, Why Choose CoolAir Pro, How It Works, call to action |
| `services.html` | Aircond Cleaning (incl. Chemical Cleaning), Repair & Troubleshooting, and Installation details |
| `about.html` | About Us: Your Local Aircond Service Team |
| `contact.html` | Contact details (phone, WhatsApp, email, service area, hours) and WhatsApp booking buttons |

"Book a Service", "Book Now", "Enquire Now" and "WhatsApp Us" all open WhatsApp (see below).

## Business details and booking

All business details live in **one file: `js/config.js`**. The header, footer, contact page and every WhatsApp button read from it.

| Field | Current value |
| --- | --- |
| `contact.phone` | 018-204 4589 |
| `contact.whatsapp` | 60182044589 (international format, digits only) |
| `contact.email` | Shopcjasmine@gmail.com |
| `contact.address` / `serviceArea` | Miri, Sarawak |
| `businessHours` | Monday – Friday: 10:00 AM – 6:00 PM |
| `showSetupBanner` | false |

### Booking: WhatsApp only (Phase 1)

There is **no online form, backend or database**. Every booking button opens WhatsApp with a pre-filled message:

| Button | Message |
| --- | --- |
| Book Now / Enquire Now on a service | "Hi, I'm interested in booking an Aircond Cleaning service in Miri. May I know your availability and pricing?" (with that button's service: Aircond Cleaning, Chemical Cleaning, Aircond Repair or Aircond Installation) |
| Book a Service | Same message for "an aircond service" |
| WhatsApp Us | "Hi, I'd like to enquire about your aircond services in Miri." |

Edit the wording in `whatsappMessages` in `js/config.js`. In HTML, a button gets its service from `data-service="..."`. `data-book` makes it a general booking, and plain `data-whatsapp` makes it a general enquiry.

## Run locally

```bash
cd coolair-pro
python3 -m http.server 8000
# open http://localhost:8000
```

(Opening the HTML files directly from disk mostly works, but icons load more reliably through a local server.)

## Deploy

Static site with **no build step, no install step and no environment variables**.

**Vercel:** import the GitHub repo, set **Root Directory** to `coolair-pro` and **Framework Preset** to `Other`, and leave the Build, Output and Install commands empty. `vercel.json` adds basic security headers.
Note: Vercel's free Hobby plan is for personal, non-commercial use only. Check Vercel's terms before hosting a business site on it.

**Cloudflare Pages** (free plan allows commercial use): connect the repo, set Framework preset to `None` and Root directory to `coolair-pro`, and leave the build command empty with output directory `/`. `_headers` adds the same security headers on Cloudflare.

This README lives in `coolair-pro-docs/`, outside the deployed `coolair-pro/` folder, so it is never published on the website.

After the first deploy, add the live URL so link previews work: make `og:image` an absolute URL, and add `<link rel="canonical">` and a `sitemap.xml`.

## Structure

```
coolair-pro/
├── index.html, services.html, about.html, contact.html
├── css/styles.css        # design system: colours, type, components
├── js/config.js          # business details (edit this)
├── js/main.js            # header/footer components, contact details, WhatsApp links
├── _headers              # Cloudflare Pages: security headers
├── vercel.json           # Vercel: no build, security headers
├── .vercelignore         # Vercel ignore list
└── assets/
    ├── icons.svg         # icon sprite
    ├── favicon.svg
    └── images/           # CoolAir Pro photos (WebP) + og-image.jpg for social sharing
```

### Brand colours

| Use | Colour |
| --- | --- |
| Primary Navy (headings) | `#17365D` |
| Professional Blue (buttons, icons) | `#2878B5` |
| Soft Ice Blue (soft sections) | `#EAF3FA` |
| Light Background | `#F7FAFC` |
| Dark Text | `#263445` |
| Secondary Text | `#64748B` |
| Light Border | `#DCE7F1` |

## Photos

All website photos come from the CoolAir Pro six-photo collage you supplied. Each panel was cropped out individually (white dividers removed) and saved at its original resolution as WebP in `assets/images/`:

| File | Photo | Used in |
| --- | --- | --- |
| `homepage-hero.webp` | Technician inspecting an aircond unit | Homepage hero |
| `general-cleaning.webp` | Technician washing an aircond filter | Aircond Cleaning (home card + Services page) |
| `chemical-cleaning.webp` | Chemical cleaning with a blue cleaning bag | Chemical Cleaning sub-section, Services page |
| `aircond-repair.webp` | Checking internal electrical components with a multimeter | Aircond Repair (home card + Services page) |
| `aircond-installation.webp` | Two technicians installing a wall-mounted unit | Aircond Installation (home card + Services page) |
| `about-technician.webp` | Technician portrait in CoolAir Pro uniform | About Us page |
| `og-image.jpg` | Crop of the hero photo | Social-media link preview |

Each source panel is about 500 × 500 px. Pages crop them to fit each layout using CSS `object-fit` with a focal point per photo (the `.fp-*` classes in `css/styles.css`). If you get larger originals of these photos, replace the files with the same names for sharper images on large screens.
