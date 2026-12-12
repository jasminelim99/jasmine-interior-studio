/*
 * CoolAir Pro: business details
 * ------------------------------------------------------------------
 * This is the ONLY file you need to edit to update contact details.
 * Every page (header, footer, contact page, WhatsApp buttons) reads
 * from here. Leave a value as "" until you have the real detail:
 * the site will show "To be updated" instead of inventing one.
 */
window.COOLAIR_CONFIG = {
  brandName: "CoolAir Pro",
  category: "Aircond Services",
  tagline: "Breathe Better. Stay Cool.",
  location: "Miri, Sarawak, Malaysia",
  serviceArea: "Miri, Sarawak",

  contact: {
    // Display format, e.g. "012-345 6789"
    phone: "",
    // WhatsApp number in international format, digits only, no "+".
    // e.g. "60123456789" for 012-345 6789
    whatsapp: "",
    email: "",
    // Optional street address. Leave "" to show the service area only.
    address: ""
  },

  // One line per entry, e.g. ["Mon – Sat: 9:00 am – 6:00 pm", "Sun: Closed"]
  businessHours: [],

  /*
   * Online enquiry form
   * ------------------------------------------------------------------
   * The site has no backend of its own. To receive form submissions,
   * paste the endpoint URL of a form service here (for example a free
   * Formspree or Web3Forms form). Until this is set, the form does NOT
   * send anything: it tells the customer so and offers WhatsApp instead.
   */
  enquiryForm: {
    endpoint: "",
    // Extra hidden fields some services need, e.g. { access_key: "..." } for Web3Forms
    extraFields: {}
  },

  // Shows a thin "preview" notice at the top of every page while
  // contact details or the form endpoint are missing. Set to false
  // once everything above is filled in.
  showSetupBanner: true
};
