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
| `contact.html` | Contact details, WhatsApp, and the service enquiry / booking form |

"Book a Service" buttons link to `contact.html#enquiry`. Service buttons add `?service=cleaning`, `chemical-cleaning`, `repair` or `installation` to pre-select the service.

## Before going live: what you need to fill in

All business details live in **one file: `js/config.js`**. The header, footer, contact page and every WhatsApp button read from it.

1. **Phone**: `contact.phone`, e.g. `"012-345 6789"`
2. **WhatsApp**: `contact.whatsapp`, international format, digits only, e.g. `"60123456789"`
3. **Email**: `contact.email`
4. **Address** (optional): `contact.address`. If left empty, only "Miri, Sarawak, Malaysia" is shown.
5. **Business hours** (optional): `businessHours`, e.g. `["Mon – Sat: 9:00 am – 6:00 pm", "Sun: Closed"]`. They appear in the footer only once filled in.
6. **Form endpoint**: see below.
7. When everything is filled in, set `showSetupBanner: false` to remove the yellow "Website preview" bar.
8. **About page story** (optional): a hidden comment in `about.html` marks where one or two sentences can go.
9. **Review the service wording** in `services.html` and make sure it matches what you actually offer.

Until a value is filled in, the site shows "To be updated". It never shows a made-up detail.

## The enquiry form: what works now and what still needs connecting

**Works now:** all fields, validation with clear error messages, past-date blocking, phone format check, a spam trap, and the success, "not sent" and error screens.

**Not connected yet:** this is a static site with **no backend or database**, so nothing is stored on the website itself. Submissions only reach you once you connect a form service:

- **Without an endpoint (current state):** after the customer fills in the form, the site clearly says *"these details have not been sent"* and offers a **Send via WhatsApp** button with the enquiry pre-filled (once your WhatsApp number is set). Nothing pretends to be saved.
- **With an endpoint:** the form sends the enquiry and shows *"Enquiry received … your appointment is not confirmed until we get in touch with you."* If sending fails, the customer sees an error and can retry or use WhatsApp.

To connect a free form service (both have free tiers; check their current limits):

- **Formspree**: create a form at formspree.io, then set
  `enquiryForm.endpoint: "https://formspree.io/f/your-form-id"`
- **Web3Forms**: get an access key at web3forms.com, then set
  `enquiryForm.endpoint: "https://api.web3forms.com/submit"` and
  `enquiryForm.extraFields: { access_key: "your-access-key" }`

Enquiries are then emailed to you. Send a test enquiry after setting this up.

## Run locally

```bash
cd coolair-pro
python3 -m http.server 8000
# open http://localhost:8000
```

(Opening the HTML files directly from disk mostly works, but icons load more reliably through a local server.)

## Deploy

Upload the contents of `coolair-pro/` to any static host, such as Netlify, Vercel, GitHub Pages or Cloudflare Pages (all have free plans). If you host it at the repository level, set the project's root/output directory to `coolair-pro`.

After choosing a domain, you can add `<link rel="canonical">` tags and a `sitemap.xml` with the final URLs.

## Structure

```
coolair-pro/
├── index.html, services.html, about.html, contact.html
├── css/styles.css        # design system: colours, type, components
├── js/config.js          # business details (edit this)
├── js/main.js            # header/footer components, WhatsApp links, enquiry form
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
