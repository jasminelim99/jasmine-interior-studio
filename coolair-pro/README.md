# CoolAir Pro Website

Website for **CoolAir Pro**, Aircond Services in Miri, Sarawak, Malaysia.
*Breathe Better. Stay Cool.*

Plain HTML, CSS and JavaScript. There's no framework, no build step and no paid services, and it runs on any static host.

## Pages

| File | Page |
| --- | --- |
| `index.html` | Home: hero, services, why choose us, how it works, call to action |
| `services.html` | Aircond Cleaning, Repair and Installation details |
| `about.html` | About CoolAir Pro (includes a placeholder for your story) |
| `contact.html` | Contact details, WhatsApp, and the service enquiry / booking form |

"Book a Service" buttons link to `contact.html#enquiry`. Service buttons add `?service=cleaning`, `repair` or `installation` to pre-select the service.

## Before going live: what you need to fill in

All business details live in **one file: `js/config.js`**. The header, footer, contact page and every WhatsApp button read from it.

1. **Phone**: `contact.phone`, e.g. `"012-345 6789"`
2. **WhatsApp**: `contact.whatsapp`, international format, digits only, e.g. `"60123456789"`
3. **Email**: `contact.email`
4. **Address** (optional): `contact.address`. If left empty, only "Miri, Sarawak, Malaysia" is shown.
5. **Business hours**: `businessHours`, e.g. `["Mon – Sat: 9:00 am – 6:00 pm", "Sun: Closed"]`
6. **Form endpoint**: see below.
7. When everything is filled in, set `showSetupBanner: false` to remove the yellow "Website preview" bar.
8. **About page story**: replace the dashed placeholder box in `about.html` (search for `EDIT ME`).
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
    └── images/           # optimised WebP photos + og-image.jpg for social sharing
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

## Photo credits

Stock photos from [Pexels](https://www.pexels.com/license/), free for commercial use. Attribution is not required but appreciated. Replace them with photos of your own work whenever you can.

- Hero: [Wall-mounted air conditioner in modern interior](https://www.pexels.com/photo/wall-mounted-air-conditioner-in-modern-interior-38788452/)
- Cleaning: [A Minimalistic White Room](https://www.pexels.com/photo/a-minimalistic-white-room-7587368/)
- Repair: [Technician Performing Air Conditioning Maintenance](https://www.pexels.com/photo/technician-performing-air-conditioning-maintenance-32588555/)
- Installation: [Air Conditioning Unit on Residential Wall](https://www.pexels.com/photo/air-conditioning-unit-on-residential-wall-41253532/)
- About: [Minimalist Outdoor Air Conditioner Unit Against Blue Sky](https://www.pexels.com/photo/minimalist-outdoor-air-conditioner-unit-against-blue-sky-39318564/)
