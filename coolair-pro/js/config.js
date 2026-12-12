/*
 * CoolAir Pro: business details
 * ------------------------------------------------------------------
 * This is the ONLY file you need to edit to update contact details.
 * Every page (header, footer, contact page, WhatsApp buttons) reads
 * from here.
 */
window.COOLAIR_CONFIG = {
  brandName: "CoolAir Pro",
  category: "Aircond Services",
  tagline: "Breathe Better. Stay Cool.",
  location: "Miri, Sarawak, Malaysia",
  serviceArea: "Miri, Sarawak",

  contact: {
    // Display format
    phone: "018-204 4589",
    // WhatsApp number in international format, digits only, no "+".
    // 018-204 4589 -> 60182044589
    whatsapp: "60182044589",
    email: "Shopcjasmine@gmail.com",
    address: "Miri, Sarawak"
  },

  // One line per entry
  businessHours: ["Monday – Friday: 10:00 AM – 6:00 PM"],

  /*
   * Bookings (Phase 1): WhatsApp only.
   * Every "Book a Service", "Book Now", "Enquire Now" and "WhatsApp Us"
   * button opens WhatsApp with a pre-filled message. There is no online
   * form, backend or database.
   */
  whatsappMessages: {
    // {service} is replaced with the service name, e.g. "an Aircond Cleaning"
    booking: "Hi, I'm interested in booking {service} service in Miri. May I know your availability and pricing?",
    general: "Hi, I'd like to enquire about your aircond services in Miri."
  },

  // Shows a thin "preview" notice at the top of every page while
  // contact details are missing. Off: all details are filled in.
  showSetupBanner: false
};
