/*
 * CoolAir Pro: shared site script
 * Renders the reusable header/footer, fills contact details from
 * js/config.js and builds every WhatsApp booking link.
 * Bookings are WhatsApp-only (no online form, backend or database).
 * No dependencies.
 */
(function () {
  "use strict";

  var CFG = window.COOLAIR_CONFIG || {};
  var C = CFG.contact || {};
  var MSG = CFG.whatsappMessages || {};
  var BRAND = CFG.brandName || "CoolAir Pro";
  var AREA = CFG.serviceArea || "Miri, Sarawak";
  var ICONS = "assets/icons.svg";
  var PLACEHOLDER = "To be updated";

  /* ---------- helpers ---------- */
  function icon(id, cls) {
    return '<svg class="icon ' + (cls || "") + '" aria-hidden="true" focusable="false"><use href="' + ICONS + "#" + id + '"></use></svg>';
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function digits(s) { return String(s || "").replace(/\D/g, ""); }
  var WA = digits(C.whatsapp);
  function hasWhatsApp() { return /^\d{8,15}$/.test(WA); }
  function telHref(p) { return "tel:" + String(p).replace(/[^\d+]/g, ""); }

  // WhatsApp number as people read it: reuse the phone display if it is the same number.
  function whatsappDisplay() {
    var local = WA.indexOf("60") === 0 ? "0" + WA.slice(2) : WA;
    if (C.phone && digits(C.phone) === local) return C.phone;
    return "+" + WA;
  }

  // Pre-filled WhatsApp messages
  function bookingText(service) {
    var tpl = MSG.booking || "Hi, I'm interested in booking {service} service in Miri. May I know your availability and pricing?";
    var name = service || "an aircond";
    if (service) name = (/^[aeiou]/i.test(service) ? "an " : "a ") + service;
    return tpl.replace("{service}", name);
  }
  function generalText() { return MSG.general || "Hi, I'd like to enquire about your aircond services in Miri."; }
  function waLink(text) { return "https://wa.me/" + WA + (text ? "?text=" + encodeURIComponent(text) : ""); }

  var toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-visible"); }, 3500);
  }

  var LOGO =
    '<svg class="brand-mark" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#17365D"/>' +
    '<g fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><rect x="12" y="16" width="40" height="18" rx="4"/><path d="M19 27h26"/></g>' +
    '<g fill="none" stroke="#7FB8E3" stroke-width="3.6" stroke-linecap="round"><path d="M22 41c0 3 2 4 2 7M32 41c0 3 2 4 2 7M42 41c0 3 2 4 2 7"/></g></svg>';

  var NAV = [
    { id: "home", label: "Home", href: "index.html" },
    { id: "services", label: "Services", href: "services.html" },
    { id: "about", label: "About Us", href: "about.html" },
    { id: "contact", label: "Contact", href: "contact.html" }
  ];
  // "Book a Service" opens WhatsApp; contact.html is the fallback before the script runs.
  var BOOK_ATTRS = 'href="contact.html" data-whatsapp data-book';

  /* ---------- setup banner ---------- */
  function renderSetupBanner() {
    if (!CFG.showSetupBanner) return;
    var missing = [];
    if (!C.phone) missing.push("phone number");
    if (!hasWhatsApp()) missing.push("WhatsApp number");
    if (!C.email) missing.push("email");
    if (!missing.length) return;
    var el = document.createElement("div");
    el.className = "setup-banner";
    el.setAttribute("role", "note");
    el.innerHTML = '<div class="container">' + icon("i-info") +
      "<span><strong>Website preview:</strong> still to be set up: " + esc(missing.join(", ")) + ".</span></div>";
    document.body.insertBefore(el, document.body.firstChild);
  }

  /* ---------- header ---------- */
  function renderHeader() {
    var host = document.getElementById("site-header");
    if (!host) return;
    var page = document.body.getAttribute("data-page");
    var links = NAV.map(function (n) {
      return '<li><a class="nav-link" href="' + n.href + '"' + (n.id === page ? ' aria-current="page"' : "") + ">" + n.label + "</a></li>";
    }).join("");

    host.className = "site-header";
    host.innerHTML =
      '<a class="skip-link" href="#main">Skip to content</a>' +
      '<div class="container nav-wrap">' +
        '<a class="brand" href="index.html" aria-label="' + esc(BRAND) + ' home">' + LOGO +
          '<span class="brand-text"><span class="brand-name">' + esc(BRAND) + '</span><span class="brand-sub">' + esc(CFG.category || "Aircond Services") + "</span></span></a>" +
        '<a class="btn btn-primary btn-sm header-cta" ' + BOOK_ATTRS + ">Book a Service</a>" +
        '<button class="nav-toggle" type="button" aria-controls="primary-nav" aria-expanded="false">' +
          '<span class="sr-only">Menu</span>' + icon("i-menu", "i-open") + icon("i-close", "i-close") +
        "</button>" +
        '<nav id="primary-nav" class="primary-nav" aria-label="Main">' +
          "<ul>" + links + "</ul>" +
          '<a class="btn btn-primary nav-book" ' + BOOK_ATTRS + ">Book a Service</a>" +
        "</nav>" +
      "</div>";

    var toggle = host.querySelector(".nav-toggle");
    var nav = host.querySelector(".primary-nav");
    function setOpen(open) {
      toggle.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
    }
    toggle.addEventListener("click", function () { setOpen(toggle.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
    window.matchMedia("(min-width: 900px)").addEventListener("change", function () { setOpen(false); });
  }

  /* ---------- contact details (shared by footer and contact page) ---------- */
  function phoneHtml() { return C.phone ? '<a href="' + telHref(C.phone) + '">' + esc(C.phone) + "</a>" : '<span class="is-placeholder">' + PLACEHOLDER + "</span>"; }
  function whatsappHtml() { return hasWhatsApp() ? '<a data-whatsapp href="contact.html">' + esc(whatsappDisplay()) + "</a>" : '<span class="is-placeholder">' + PLACEHOLDER + "</span>"; }
  function emailHtml() { return C.email ? '<a href="mailto:' + esc(C.email) + '">' + esc(C.email) + "</a>" : '<span class="is-placeholder">' + PLACEHOLDER + "</span>"; }
  function areaHtml() { return esc(C.address && C.address !== AREA ? C.address + ", " + AREA : AREA); }
  function hoursHtml() {
    var h = CFG.businessHours || [];
    return h.length ? h.map(esc).join("<br>") : "";
  }

  /* ---------- footer ---------- */
  function renderFooter() {
    var host = document.getElementById("site-footer");
    if (!host) return;
    var line = function (ic, label, value) {
      return "<li>" + icon(ic) + '<span><span class="footer-label">' + label + ":</span> " + value + "</span></li>";
    };
    var hours = hoursHtml();
    host.className = "site-footer";
    host.innerHTML =
      '<div class="container">' +
        '<div class="footer-grid">' +
          '<div class="footer-brand">' +
            '<a class="brand" href="index.html">' + LOGO + '<span class="brand-text"><span class="brand-name">' + esc(BRAND) + '</span><span class="brand-sub">' + esc(CFG.category || "Aircond Services") + "</span></span></a>" +
            "<p>" + esc(CFG.tagline || "") + "</p>" +
            '<a class="btn btn-whatsapp btn-sm" data-whatsapp href="contact.html">' + icon("i-chat") + "WhatsApp Us</a>" +
          "</div>" +
          "<div><h4>Quick Links</h4><ul class=\"footer-links\">" +
            NAV.map(function (n) { return '<li><a href="' + n.href + '">' + n.label + "</a></li>"; }).join("") +
            "<li><a " + BOOK_ATTRS + ">Book a Service</a></li>" +
          "</ul></div>" +
          '<div><h4>Contact</h4><ul class="footer-info">' +
            line("i-phone", "Phone", phoneHtml()) +
            line("i-chat", "WhatsApp", whatsappHtml()) +
            line("i-mail", "Email", emailHtml()) +
            line("i-pin", "Service Area", areaHtml()) +
          "</ul></div>" +
          (hours ? '<div><h4>Business Hours</h4><ul class="footer-info"><li>' + icon("i-clock") + "<span>" + hours + "</span></li></ul></div>" : "") +
        "</div>" +
        '<div class="footer-bottom"><span>&copy; ' + new Date().getFullYear() + " " + esc(BRAND) + ". All rights reserved.</span><span>" +
          esc(CFG.category || "Aircond Services") + " &middot; " + esc(CFG.location || "Miri, Sarawak, Malaysia") + "</span></div>" +
      "</div>";
  }

  /* ---------- contact page bindings ---------- */
  function fillBindings() {
    var map = { phone: phoneHtml, whatsapp: whatsappHtml, email: emailHtml, area: areaHtml, hours: function () { return hoursHtml() || '<span class="is-placeholder">' + PLACEHOLDER + "</span>"; } };
    document.querySelectorAll("[data-bind]").forEach(function (el) {
      var fn = map[el.getAttribute("data-bind")];
      if (fn) el.innerHTML = fn();
    });
  }

  /* ---------- WhatsApp links ----------
   * data-whatsapp                    -> general enquiry message ("WhatsApp Us")
   * data-whatsapp data-book          -> booking message, no specific service
   * data-whatsapp data-service="..." -> booking message for that service
   */
  function wireWhatsApp(root) {
    (root || document).querySelectorAll("[data-whatsapp]").forEach(function (a) {
      if (a.dataset.waWired) return;
      a.dataset.waWired = "1";
      var service = a.getAttribute("data-service");
      var text = service ? bookingText(service) : a.hasAttribute("data-book") ? bookingText("") : generalText();
      if (hasWhatsApp()) {
        a.href = waLink(text);
        a.target = "_blank";
        a.rel = "noopener";
        if (!a.getAttribute("aria-label") && a.textContent.trim()) a.setAttribute("aria-label", a.textContent.trim() + " (opens WhatsApp)");
      } else {
        a.setAttribute("aria-disabled", "true");
        a.title = "WhatsApp number not added yet";
        a.addEventListener("click", function (e) {
          e.preventDefault();
          toast("Our WhatsApp number will be added soon.");
        });
      }
    });
  }

  /* ---------- init ---------- */
  renderSetupBanner();
  renderHeader();
  renderFooter();
  fillBindings();
  wireWhatsApp();
})();
