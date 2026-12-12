/*
 * CoolAir Pro: shared site script
 * Renders the reusable header/footer, fills contact details from
 * js/config.js, builds WhatsApp links and runs the enquiry form.
 * No dependencies.
 */
(function () {
  "use strict";

  var CFG = window.COOLAIR_CONFIG || {};
  var C = CFG.contact || {};
  var BRAND = CFG.brandName || "CoolAir Pro";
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
  function hasWhatsApp() { return /^\d{8,15}$/.test(String(C.whatsapp || "").replace(/\D/g, "")); }
  function waLink(text) {
    var num = String(C.whatsapp || "").replace(/\D/g, "");
    return "https://wa.me/" + num + (text ? "?text=" + encodeURIComponent(text) : "");
  }
  function telHref(p) { return "tel:" + String(p).replace(/[^\d+]/g, ""); }
  var DEFAULT_WA_TEXT = "Hi " + BRAND + ", I would like to enquire about your aircond services.";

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
  var BOOK_HREF = "contact.html#enquiry";

  /* ---------- setup banner ---------- */
  function renderSetupBanner() {
    if (!CFG.showSetupBanner) return;
    var missing = [];
    if (!C.phone) missing.push("phone number");
    if (!hasWhatsApp()) missing.push("WhatsApp number");
    if (!C.email) missing.push("email");
    if (!(CFG.enquiryForm && CFG.enquiryForm.endpoint)) missing.push("online form connection");
    if (!missing.length) return;
    var el = document.createElement("div");
    el.className = "setup-banner";
    el.setAttribute("role", "note");
    el.innerHTML = '<div class="container">' + icon("info") +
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
        '<a class="btn btn-primary btn-sm header-cta" href="' + BOOK_HREF + '">Book a Service</a>' +
        '<button class="nav-toggle" type="button" aria-controls="primary-nav" aria-expanded="false">' +
          '<span class="sr-only">Menu</span>' + icon("i-menu", "i-open") + icon("i-close", "i-close") +
        "</button>" +
        '<nav id="primary-nav" class="primary-nav" aria-label="Main">' +
          "<ul>" + links + "</ul>" +
          '<a class="btn btn-primary nav-book" href="' + BOOK_HREF + '">Book a Service</a>' +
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

  /* ---------- footer ---------- */
  function contactLines() {
    var phone = C.phone
      ? '<a href="' + telHref(C.phone) + '">' + esc(C.phone) + "</a>"
      : '<span class="is-placeholder">Phone: ' + PLACEHOLDER + "</span>";
    var wa = hasWhatsApp()
      ? '<a data-whatsapp href="#">WhatsApp</a>'
      : '<span class="is-placeholder">WhatsApp: ' + PLACEHOLDER + "</span>";
    var email = C.email
      ? '<a href="mailto:' + esc(C.email) + '">' + esc(C.email) + "</a>"
      : '<span class="is-placeholder">Email: ' + PLACEHOLDER + "</span>";
    return [
      "<li>" + icon("i-phone") + phone + "</li>",
      "<li>" + icon("i-chat") + wa + "</li>",
      "<li>" + icon("i-mail") + email + "</li>",
      "<li>" + icon("i-pin") + "<span>" + esc(C.address || CFG.serviceArea || "Miri, Sarawak") + "</span></li>"
    ].join("");
  }
  // Business hours appear in the footer only once they are filled in (js/config.js).
  function hoursHtml() {
    var h = CFG.businessHours || [];
    if (!h.length) return "";
    return h.map(function (line, i) { return "<li>" + (i === 0 ? icon("i-clock") : '<span class="icon"></span>') + "<span>" + esc(line) + "</span></li>"; }).join("");
  }

  function renderFooter() {
    var host = document.getElementById("site-footer");
    if (!host) return;
    host.className = "site-footer";
    host.innerHTML =
      '<div class="container">' +
        '<div class="footer-grid">' +
          '<div class="footer-brand">' +
            '<a class="brand" href="index.html">' + LOGO + '<span class="brand-text"><span class="brand-name">' + esc(BRAND) + '</span><span class="brand-sub">' + esc(CFG.category || "Aircond Services") + "</span></span></a>" +
            "<p>" + esc(CFG.tagline || "") + "</p>" +
            '<a class="btn btn-whatsapp btn-sm" data-whatsapp href="#">' + icon("i-chat") + "WhatsApp Us</a>" +
          "</div>" +
          "<div><h4>Quick Links</h4><ul class=\"footer-links\">" +
            NAV.map(function (n) { return '<li><a href="' + n.href + '">' + n.label + "</a></li>"; }).join("") +
            '<li><a href="' + BOOK_HREF + '">Book a Service</a></li>' +
          "</ul></div>" +
          '<div><h4>Contact</h4><ul class="footer-info">' + contactLines() + "</ul></div>" +
          (hoursHtml() ? '<div><h4>Business Hours</h4><ul class="footer-info">' + hoursHtml() + "</ul></div>" : "") +
        "</div>" +
        '<div class="footer-bottom"><span>&copy; ' + new Date().getFullYear() + " " + esc(BRAND) + ". All rights reserved.</span><span>" +
          esc(CFG.category || "Aircond Services") + " &middot; " + esc(CFG.location || "Miri, Sarawak, Malaysia") + "</span></div>" +
      "</div>";
  }

  /* ---------- contact bindings (contact page etc.) ---------- */
  function fillBindings() {
    document.querySelectorAll("[data-bind]").forEach(function (el) {
      var key = el.getAttribute("data-bind");
      var html;
      if (key === "phone") html = C.phone ? '<a href="' + telHref(C.phone) + '">' + esc(C.phone) + "</a>" : '<span class="is-placeholder">' + PLACEHOLDER + "</span>";
      else if (key === "email") html = C.email ? '<a href="mailto:' + esc(C.email) + '">' + esc(C.email) + "</a>" : '<span class="is-placeholder">' + PLACEHOLDER + "</span>";
      else if (key === "whatsapp") html = hasWhatsApp() ? '<a data-whatsapp href="#">Chat on WhatsApp</a>' : '<span class="is-placeholder">' + PLACEHOLDER + "</span>";
      else if (key === "hours") html = (CFG.businessHours && CFG.businessHours.length) ? CFG.businessHours.map(esc).join("<br>") : '<span class="is-placeholder">' + PLACEHOLDER + "</span>";
      else if (key === "address") html = C.address ? esc(C.address) : "";
      if (html != null) el.innerHTML = html;
    });
  }

  /* ---------- WhatsApp links ---------- */
  function wireWhatsApp(root) {
    (root || document).querySelectorAll("[data-whatsapp]").forEach(function (a) {
      if (a.dataset.waWired) return;
      a.dataset.waWired = "1";
      var text = a.getAttribute("data-whatsapp-text") || DEFAULT_WA_TEXT;
      if (hasWhatsApp()) {
        a.href = waLink(text);
        a.target = "_blank";
        a.rel = "noopener";
      } else {
        a.href = "#";
        a.setAttribute("aria-disabled", "true");
        a.title = "WhatsApp number not added yet";
        a.addEventListener("click", function (e) {
          e.preventDefault();
          toast("Our WhatsApp number will be added soon. Please use the enquiry form for now.");
        });
      }
    });
  }

  /* ---------- Enquiry form ---------- */
  var SERVICE_PARAM = { cleaning: "Aircond Cleaning", "chemical-cleaning": "Aircond Chemical Cleaning", repair: "Aircond Repair", installation: "Aircond Installation" };

  function todayISO() {
    var d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }
  function formatDate(iso) {
    if (!iso) return "";
    var p = iso.split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString("en-MY", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  }

  // Short reference so the customer and CoolAir Pro can match an enquiry,
  // e.g. CAP-261213-7KQ4. Generated in the browser; it is not stored anywhere
  // except in what is sent (form service email or WhatsApp message).
  function makeReference() {
    var d = new Date();
    var ymd = String(d.getFullYear()).slice(2) + ("0" + (d.getMonth() + 1)).slice(-2) + ("0" + d.getDate()).slice(-2);
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", rnd = "";
    var buf = window.crypto && crypto.getRandomValues ? crypto.getRandomValues(new Uint8Array(4)) : null;
    for (var i = 0; i < 4; i++) rnd += chars[(buf ? buf[i] : Math.floor(Math.random() * 256)) % chars.length];
    return "CAP-" + ymd + "-" + rnd;
  }

  var RULES = {
    name: function (v) {
      if (!v) return "Please enter your name.";
      if (v.length < 2) return "Please enter your full name.";
      return "";
    },
    phone: function (v) {
      if (!v) return "Please enter your phone number.";
      var digits = v.replace(/[\s\-().]/g, "");
      if (!/^\+?\d{9,15}$/.test(digits)) return "Please enter a valid phone number, e.g. 012-345 6789.";
      return "";
    },
    service: function (v) { return v ? "" : "Please choose a service type."; },
    date: function (v) {
      if (!v) return "Please choose a preferred date.";
      if (v < todayISO()) return "Please choose today or a future date.";
      return "";
    },
    time: function (v) { return v ? "" : "Please choose a preferred time."; },
    area: function (v) {
      if (!v) return "Please enter your address or area.";
      if (v.length < 3) return "Please add a little more detail about your location.";
      return "";
    },
    remarks: function (v) { return v.length > 1000 ? "Please keep remarks under 1000 characters." : ""; }
  };

  function initEnquiryForm() {
    var form = document.getElementById("enquiry-form");
    if (!form) return;
    var F = form.elements;
    var wrap = document.getElementById("enquiry-wrap");
    var alertBox = form.querySelector("[data-form-alert]");
    var submitBtn = form.querySelector('button[type="submit"]');
    var endpoint = CFG.enquiryForm && CFG.enquiryForm.endpoint;

    F.date.min = todayISO();

    // Preselect service from ?service=cleaning|repair|installation
    var param = new URLSearchParams(location.search).get("service");
    if (param && SERVICE_PARAM[param]) F.service.value = SERVICE_PARAM[param];

    function val(name) { return (F[name].value || "").trim(); }
    function setError(name, msg) {
      var field = F[name].closest(".field");
      var errEl = field.querySelector(".error-text");
      field.classList.toggle("has-error", !!msg);
      F[name].setAttribute("aria-invalid", msg ? "true" : "false");
      if (errEl) errEl.textContent = msg;
    }
    function validate(name) { var msg = RULES[name](val(name)); setError(name, msg); return !msg; }

    Object.keys(RULES).forEach(function (name) {
      var el = F[name];
      el.addEventListener("blur", function () { if (val(name) || el.closest(".has-error")) validate(name); });
      el.addEventListener("input", function () { if (el.closest(".has-error")) validate(name); });
      el.addEventListener("change", function () { if (el.closest(".has-error")) validate(name); });
    });

    function showAlert(title, msg) {
      alertBox.innerHTML = '<div class="alert alert-error" role="alert">' + icon("i-alert") + "<div><strong>" + esc(title) + "</strong><p>" + msg + "</p></div></div>";
      alertBox.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    function clearAlert() { alertBox.innerHTML = ""; }

    function collect() {
      return {
        name: val("name"), phone: val("phone"), service: val("service"),
        date: val("date"), time: val("time"), area: val("area"), remarks: val("remarks")
      };
    }
    function waMessage(d) {
      return [
        "Hi " + BRAND + ", I would like to make a service enquiry.",
        "",
        "Reference: " + d.reference,
        "Name: " + d.name,
        "Phone: " + d.phone,
        "Service: " + d.service,
        "Preferred date: " + formatDate(d.date),
        "Preferred time: " + d.time,
        "Address / Area: " + d.area,
        d.remarks ? "Remarks: " + d.remarks : ""
      ].filter(function (l, i, arr) { return l !== "" || i === 1; }).join("\n");
    }
    function summary(d, status) {
      var rows = [["Reference", d.reference], ["Status", status], ["Service", d.service], ["Preferred date", formatDate(d.date)], ["Preferred time", d.time], ["Area", d.area], ["Phone", d.phone]];
      return '<div class="result-summary"><dl>' + rows.map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("") + "</dl></div>";
    }

    function showResult(kind, d) {
      var panel = document.createElement("div");
      panel.className = "result-panel " + (kind === "sent" ? "is-success" : "is-pending");
      panel.setAttribute("tabindex", "-1");
      var waBtn = '<a class="btn btn-whatsapp" data-whatsapp data-whatsapp-text="' + esc(waMessage(d)) + '" href="#">' + icon("i-chat") + (kind === "sent" ? "Message us on WhatsApp" : "Send via WhatsApp") + "</a>";
      var again = '<button type="button" class="btn btn-secondary" data-new-enquiry>Submit another enquiry</button>';

      if (kind === "sent") {
        panel.innerHTML =
          '<div class="result-icon">' + icon("i-check-circle") + "</div>" +
          '<h2 tabindex="-1">Enquiry received</h2>' +
          "<p>Thank you, " + esc(d.name.split(" ")[0]) + ". We have received your enquiry and will contact you on <strong>" + esc(d.phone) + "</strong> to confirm availability.</p>" +
          "<p><strong>Please note:</strong> your appointment is not confirmed until we get in touch with you.</p>" +
          summary(d, "Pending confirmation") +
          '<div class="btn-row">' + again + "</div>";
      } else {
        panel.innerHTML =
          '<div class="result-icon">' + icon("i-chat") + "</div>" +
          '<h2 tabindex="-1">Your enquiry is ready to send</h2>' +
          "<p>Online form submission isn't connected yet, so <strong>these details have not been sent</strong>. " +
            (hasWhatsApp() ? "Please send them to us on WhatsApp. We will reply to confirm availability." : "Please contact us directly to arrange your service.") + "</p>" +
          summary(d, "Not sent yet") +
          '<div class="btn-row">' + (hasWhatsApp() ? waBtn : "") + again + "</div>";
      }
      form.hidden = true;
      wrap.appendChild(panel);
      wireWhatsApp(panel);
      panel.querySelector("[data-new-enquiry]").addEventListener("click", function () {
        panel.remove();
        form.reset();
        form.hidden = false;
        F.name.focus();
      });
      panel.scrollIntoView({ behavior: "smooth", block: "start" });
      panel.querySelector("h2").focus({ preventScroll: true });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      clearAlert();

      // Honeypot: bots fill hidden fields, people don't.
      if (F.company && F.company.value) return;

      var firstInvalid = null;
      Object.keys(RULES).forEach(function (name) {
        if (!validate(name) && !firstInvalid) firstInvalid = F[name];
      });
      if (firstInvalid) {
        showAlert("Please check the highlighted fields.", "Some details are missing or need correcting.");
        firstInvalid.focus();
        return;
      }

      var data = collect();
      data.reference = makeReference();

      if (!endpoint) {
        showResult("not-sent", data);
        return;
      }

      var fd = new FormData();
      Object.keys(data).forEach(function (k) { fd.append(k, k === "date" ? data.date + " (" + formatDate(data.date) + ")" : data[k]); });
      fd.append("_subject", "New " + BRAND + " enquiry " + data.reference + ": " + data.service);
      var extra = (CFG.enquiryForm && CFG.enquiryForm.extraFields) || {};
      Object.keys(extra).forEach(function (k) { fd.append(k, extra[k]); });

      var original = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending…";

      var ctrl = "AbortController" in window ? new AbortController() : null;
      var timer = ctrl && setTimeout(function () { ctrl.abort(); }, 15000);

      fetch(endpoint, { method: "POST", body: fd, headers: { Accept: "application/json" }, signal: ctrl ? ctrl.signal : undefined })
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          showResult("sent", data);
        })
        .catch(function () {
          showAlert(
            "Sorry, your enquiry could not be sent.",
            "Please check your internet connection and try again" + (hasWhatsApp() ? ', or <a data-whatsapp href="#" data-whatsapp-text="' + esc(waMessage(data)) + '">send it to us on WhatsApp</a>.' : ".")
          );
          wireWhatsApp(alertBox);
        })
        .then(function () {
          if (timer) clearTimeout(timer);
          submitBtn.disabled = false;
          submitBtn.innerHTML = original;
        });
    });
  }

  /* ---------- init ---------- */
  renderSetupBanner();
  renderHeader();
  renderFooter();
  fillBindings();
  initEnquiryForm();
  wireWhatsApp();
})();
