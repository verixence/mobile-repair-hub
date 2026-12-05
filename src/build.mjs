import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { I } from "./icons.mjs";
import { BRANDS, PROBLEMS, ACCESSORY_SEED } from "../server/schema.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public");
const HOST = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://mobile-repair-hub.vercel.app")).replace(/\/$/, "");
const GA = /^G-[A-Z0-9]{4,16}$/.test(process.env.GA4_MEASUREMENT_ID || "") ? process.env.GA4_MEASUREMENT_ID : "";
const PARENT = "https://a-midnight-orbit.vercel.app";
const INSTA = "https://www.instagram.com/amersphere/";
const WA = "https://wa.me/919652981462";
const PHONES = [["+91 96529 81462", "+919652981462"], ["+91 90634 44782", "+919063444782"]];
const MAPS_EMBED = "https://www.google.com/maps?q=Hyderabad,+Telangana,+India&z=11&output=embed";
const MAPS_LINK = "https://www.google.com/maps/search/?api=1&query=Hyderabad%2C+Telangana%2C+India";
const V = Date.now().toString(36);
const MEDIA = JSON.parse(fs.readFileSync(path.join(ROOT, "src/media/media.json"), "utf8")).slots;
// Media slot → <figure>. Images render through the WebGL FX layer (liquid hover + RGB shift); videos play muted inline.
function media(id, cls = "", sizes = "(max-width: 899px) 92vw, 46vw", eager = false) {
  const m = MEDIA[id]; if (!m) return "";
  const [w, h] = m.size || [1400, 1400];
  if (m.type === "video") return `<figure class="media media--v ${cls}"><video src="/assets/media/${m.file}" ${m.poster ? `poster="/assets/media/${m.poster}"` : ""} muted loop playsinline autoplay preload="none" aria-label="${esc(m.alt || "")}"></video></figure>`;
  const f = m.file || `${id}.webp`, f7 = m.file720 || (m.file ? "" : `${id}-720.webp`);
  return `<figure class="fx media ${cls}"${m.alt ? "" : ' aria-hidden="true"'}><img src="/assets/media/${f}"${f7 ? ` srcset="/assets/media/${f7} 720w, /assets/media/${f} ${w}w" sizes="${sizes}"` : ""} width="${w}" height="${h}" alt="${esc(m.alt || "")}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></figure>`;
}
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const NAV = [
  ["/", "Home"], ["/apple-repairs", "Apple Repairs"], ["/mobile-repairs", "Mobile Repairs"],
  ["/it-equipment-rentals", "IT Equipment Rentals"], ["/emergency-phone-rentals", "Emergency Phone Rentals"], ["/scanner-rentals", "Scanner Rentals"],
  ["/accessories", "Accessories Store"], ["/corporate-solutions", "Corporate Solutions"], ["/about", "About Us"], ["/contact", "Contact Us"],
];
const RENTALS = NAV.slice(3, 6);

const APPLE = [
  ["iphone", "Apple iPhone", I.iphone, ["Screen and display replacement", "Battery replacement", "Charging port repair", "Motherboard repair", "Water damage repair", "Camera repair", "Speaker and microphone repair", "Software troubleshooting", "Data recovery", "Device diagnostics"]],
  ["macbook-air", "MacBook Air", I.macbook, ["Screen and display replacement", "Battery replacement", "Charging port repair", "Motherboard repair", "Water damage repair", "Keyboard and trackpad repair", "Storage upgrades", "Software troubleshooting", "Data recovery", "Device diagnostics"]],
  ["macbook-pro", "MacBook Pro", I.macbookpro, ["Screen and display replacement", "Battery replacement", "Charging port repair", "Motherboard repair", "Water damage repair", "Keyboard and trackpad repair", "Storage upgrades", "Speaker and microphone repair", "Software troubleshooting", "Data recovery", "Device diagnostics"]],
  ["ipad", "iPad", I.ipad, ["Screen and display replacement", "Battery replacement", "Charging port repair", "Motherboard repair", "Water damage repair", "Camera repair", "Speaker and microphone repair", "Software troubleshooting", "Data recovery", "Device diagnostics"]],
  ["imac", "iMac", I.imac, ["Screen and display replacement", "Motherboard repair", "Storage upgrades", "Speaker and microphone repair", "Software troubleshooting", "Data recovery", "Device diagnostics"]],
  ["apple-watch", "Apple Watch", I.watch, ["Screen and display replacement", "Battery replacement", "Water damage repair", "Software troubleshooting", "Device diagnostics"]],
  ["airpods", "AirPods", I.airpods, ["Battery replacement", "Charging port repair", "Speaker and microphone repair", "Device diagnostics"]],
];
const SVC_ICON = {
  "Screen and display replacement": I.screen, "Battery replacement": I.battery, "Charging port repair": I.port, "Motherboard repair": I.chip,
  "Water damage repair": I.water, "Camera repair": I.camera, "Speaker and microphone repair": I.speaker, "Software troubleshooting": I.code,
  "Data recovery": I.data, "Keyboard and trackpad repair": I.keyboard, "Storage upgrades": I.storage, "Device diagnostics": I.diag,
};
const SERVICES = Object.keys(SVC_ICON);
const ANDROID = ["Samsung", "OnePlus", "Google Pixel", "Xiaomi", "Oppo", "Vivo", "Realme", "Motorola", "Other Android devices"];
const EQUIP = [
  ["Laptops", I.laptop], ["MacBooks", I.macbook], ["Desktop computers", I.desktop], ["Computer monitors", I.monitor], ["Mobile phones", I.android], ["Tablets", I.tablet],
  ["External hard disks", I.drive], ["External SSDs", I.ssd], ["High-speed document scanners", I.scanner], ["Printers", I.printer], ["Projectors", I.projector], ["Keyboards and mouse", I.keyboard],
  ["Laptop chargers", I.plug], ["Mobile chargers", I.plug], ["HDMI cables", I.cable], ["USB cables", I.cable], ["LAN cables", I.network], ["Extension cords", I.plug],
  ["Power adapters", I.plug], ["USB hubs", I.hub], ["Docking stations", I.hub], ["Network equipment", I.network], ["Other IT and office essentials", I.spark],
];
const PLANS = ["Daily rental", "Weekly rental", "Monthly rental", "Long-term corporate rental", "Bulk equipment rental"];
const CORP = [
  ["Bulk laptop rentals", I.laptop], ["Employee onboarding equipment", I.users], ["Temporary office IT setup", I.building], ["Corporate device repair", I.wrench],
  ["IT accessories supply", I.bag], ["Emergency equipment replacement", I.swap], ["Annual maintenance enquiries", I.calendar], ["Short-term project equipment", I.clock], ["Corporate document scanner rentals", I.scanner],
];

/* ---------- shared fragments ---------- */
const tick = (t) => `<li>${I.check}<span>${esc(t)}</span></li>`;
const telLinks = (cls = "") => PHONES.map(([d, t]) => `<a class="${cls}" href="tel:${t}">${d}</a>`).join("");
const ctaWA = (label = "WhatsApp Us", cls = "btn btn--wa") => `<a class="${cls}" href="${WA}" target="_blank" rel="noopener" data-wa>${I.whatsapp}<span>${label}</span></a>`;

function header(cur) {
  const isRent = RENTALS.some(([h]) => h === cur);
  const link = ([h, t]) => `<a href="${h}"${h === cur ? ' aria-current="page"' : ""}>${t}</a>`;
  return `<a class="skip" href="#main">Skip to content</a>
<header class="hdr" id="hdr"><div class="wrap hdr__in">
  <div class="brand"><a class="brand__mark" href="/" aria-hidden="true" tabindex="-1">${I.logo}</a><span class="brand__txt"><a class="brand__name" href="/" aria-label="Mobile Repair Hub home">Mobile Repair Hub</a><span class="brand__by">Powered by <a href="${PARENT}" target="_blank" rel="noopener">Amersphere</a></span></span></div>
  <nav class="nav" aria-label="Main">
    ${link(NAV[0])}${link(NAV[1])}${link(NAV[2])}
    <div class="nav__drop${isRent ? " is-current" : ""}"><button type="button" aria-expanded="false" aria-haspopup="true">Rentals ${I.chev}</button>
      <div class="nav__menu">${RENTALS.map(link).join("")}</div></div>
    ${NAV.slice(6).map(link).join("")}
  </nav>
  <div class="hdr__cta"><a class="btn btn--ghost btn--sm" href="/track-repair">Track repair</a><a class="btn btn--iris btn--sm" href="/book-repair">Book a Repair</a></div>
  <button class="burger" type="button" aria-controls="mnav" aria-expanded="false" aria-label="Open menu">${I.menu}</button>
</div></header>
<div class="mnav" id="mnav" role="dialog" aria-modal="true" aria-label="Menu" hidden>
  <div class="mnav__top"><span class="brand__name">Menu</span><button class="mnav__close" type="button" aria-label="Close menu">${I.close}</button></div>
  <ul>${NAV.map(([h, t]) => `<li><a href="${h}"${h === cur ? ' aria-current="page"' : ""}>${t}${I.arrow}</a></li>`).join("")}<li><a href="/track-repair"${cur === "/track-repair" ? ' aria-current="page"' : ""}>Track your repair${I.arrow}</a></li></ul>
  <div class="mnav__ctas"><a class="btn btn--iris" href="/book-repair">Book a Repair</a>${ctaWA()}</div>
  <p class="mnav__by">Mobile Repair Hub is powered by <a class="link" href="${PARENT}" target="_blank" rel="noopener">Amersphere</a>.</p>
</div>`;
}

function footer() {
  return `<footer class="ftr"><div class="wrap">
  <div class="ftr__grid">
    <div>
      <a class="brand" href="/"><span class="brand__mark">${I.logo}</span><span class="brand__txt"><span class="brand__name">Mobile Repair Hub</span></span></a>
      <p class="ftr__tag">Repair. Rent. Connect.</p>
      <p class="small">Apple and Android repairs, IT equipment rentals, emergency phone rentals and accessories — Hyderabad, India.</p>
      <div class="socials"><a href="${WA}" target="_blank" rel="noopener" aria-label="WhatsApp">${I.whatsapp}</a><a href="${INSTA}" target="_blank" rel="noopener" aria-label="Instagram">${I.insta}</a></div>
    </div>
    <div><h2 class="ftr__h">Repairs</h2><ul><li><a href="/apple-repairs">Apple Repairs</a></li><li><a href="/mobile-repairs">Samsung &amp; Android</a></li><li><a href="/book-repair">Book a Repair</a></li><li><a href="/track-repair">Track your repair</a></li></ul></div>
    <div><h2 class="ftr__h">Rentals &amp; store</h2><ul><li><a href="/it-equipment-rentals">IT Equipment Rentals</a></li><li><a href="/emergency-phone-rentals">Emergency Phone Rentals</a></li><li><a href="/scanner-rentals">Scanner Rentals</a></li><li><a href="/accessories">Accessories Store</a></li><li><a href="/corporate-solutions">Corporate Solutions</a></li></ul></div>
    <div><h2 class="ftr__h">Contact</h2><ul>${PHONES.map(([d, t]) => `<li><a href="tel:${t}">${d}</a></li>`).join("")}<li><a href="${WA}" target="_blank" rel="noopener">WhatsApp</a></li><li><a href="${INSTA}" target="_blank" rel="noopener">Instagram</a></li><li>Hyderabad, India</li><li><a href="/about">About Us</a> · <a href="/contact">Contact Us</a></li></ul></div>
  </div>
  <div class="ftr__bottom"><span>© <span data-year>2026</span> Mobile Repair Hub. All rights reserved.</span><span>Powered by <a href="${PARENT}" target="_blank" rel="noopener">Amersphere</a></span></div>
</div></footer>
<a class="wa-fab" href="${WA}" target="_blank" rel="noopener" aria-label="Chat with Mobile Repair Hub on WhatsApp" data-wa>${I.whatsapp}</a>`;
}

const ORG = {
  "@type": "LocalBusiness", "@id": `${HOST}/#business`, name: "Mobile Repair Hub", alternateName: "Mobile Repair Hub – Powered by Amersphere",
  slogan: "Repair. Rent. Connect.", url: `${HOST}/`, image: `${HOST}/assets/img/og.png`, logo: `${HOST}/assets/img/icon-512.png`,
  telephone: "+91-96529-81462", contactPoint: PHONES.map(([, t]) => ({ "@type": "ContactPoint", telephone: t, contactType: "customer service", areaServed: "IN", availableLanguage: ["English"] })),
  address: { "@type": "PostalAddress", addressLocality: "Hyderabad", addressRegion: "Telangana", addressCountry: "IN" },
  areaServed: { "@type": "City", name: "Hyderabad" }, sameAs: [INSTA],
  parentOrganization: { "@type": "Organization", name: "Amersphere", url: PARENT },
};

function page({ file, url, title, desc, body, cur = url, ld = [], crumbs, robots = "index,follow", scripts = "" }) {
  const canon = `${HOST}${url === "/" ? "/" : url}`;
  const graph = [ORG, ...ld];
  if (url === "/") graph.push({ "@type": "WebSite", "@id": `${HOST}/#site`, url: `${HOST}/`, name: "Mobile Repair Hub", publisher: { "@id": `${HOST}/#business` } });
  if (crumbs) graph.push({ "@type": "BreadcrumbList", itemListElement: [["Home", "/"], ...crumbs].map(([n, u], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: `${HOST}${u}` })) });
  const ga = GA ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","${GA}",{anonymize_ip:true});</script>` : "";
  const html = `<!doctype html>
<html lang="en-IN" class="no-js" data-v="${V}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="${robots}">
<link rel="canonical" href="${canon}">
<meta name="theme-color" content="#0b0c10">
<meta property="og:type" content="website"><meta property="og:site_name" content="Mobile Repair Hub"><meta property="og:locale" content="en_IN">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${canon}">
<meta property="og:image" content="${HOST}/assets/img/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Mobile Repair Hub – Repair. Rent. Connect.">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${HOST}/assets/img/og.png">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/assets/img/icon-32.png" sizes="32x32" type="image/png"><link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/assets/fonts/sora.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css?v=${V}"><link rel="stylesheet" href="/assets/css/app.css?v=${V}">
<link rel="modulepreload" href="/assets/js/app/app.js?v=${V}">
<script>document.documentElement.classList.remove("no-js");try{if(sessionStorage.getItem("mrh_pl"))document.documentElement.classList.add("pl-seen")}catch(e){}</script>
${ga}
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph })}</script>
</head>
<body>
<div class="pl" aria-hidden="true"><div class="pl__in"><div class="pl__hud"><span>MRH//SYS</span><span>HYD · IN</span></div><div class="pl__word">Repair. Rent. Connect.</div><div class="pl__meta"><span class="pl__n">000</span><span class="pl__bar"><i></i></span><span>Mobile Repair Hub</span></div></div></div>
<div class="pt" hidden aria-hidden="true"><div class="pt__layer pt__layer--a"></div><div class="pt__layer pt__layer--b"><div class="pt__grid"></div><div class="pt__brand">Mobile Repair Hub</div><div class="pt__label"></div></div></div>
<div class="progress" aria-hidden="true"><i></i></div>
${header(cur)}
<main id="main" tabindex="-1" data-page="${esc(url === "/" ? "home" : url.slice(1))}">
${body}
${scripts}
</main>
${footer()}
<script type="module" src="/assets/js/app/app.js?v=${V}"></script>
<noscript><style>.pl{display:none}</style></noscript>
</body>
</html>
`;
  fs.mkdirSync(path.dirname(path.join(OUT, file)), { recursive: true });
  fs.writeFileSync(path.join(OUT, file), html);
  return { url, robots };
}

const PHERO_MEDIA = { "/apple-repairs": "svc-apple", "/mobile-repairs": "svc-android", "/it-equipment-rentals": "svc-rentals", "/emergency-phone-rentals": "svc-emergency", "/scanner-rentals": "svc-scanner", "/accessories": "svc-accessories", "/corporate-solutions": "svc-corporate", "/about": "page-about", "/contact": "page-contact", "/book-repair": "svc-laptop", "/track-repair": "page-track" };
const phero = (eyebrow, h1, lede, crumbs, extra = "", night = false) => { const mid = PHERO_MEDIA[crumbs[crumbs.length - 1][1]]; return `<section class="phero phero--x${mid ? " phero--media" : ""}"><div class="phero__grid" aria-hidden="true"></div><span class="phero__orb" aria-hidden="true"></span><span class="phero__orb phero__orb--b" aria-hidden="true"></span>
<div class="wrap phero__in"><div class="phero__copy">
<ol class="crumbs hero-fade" aria-label="Breadcrumb"><li><a href="/">Home</a></li>${crumbs.map(([n, u], i) => i === crumbs.length - 1 ? `<li aria-current="page">${esc(n)}</li>` : `<li><a href="${u}">${esc(n)}</a></li>`).join("")}</ol>
<p class="eyebrow hud-eyebrow hero-fade"><i></i>${eyebrow}</p><h1 data-split>${h1}</h1><p class="lede hero-fade">${lede}</p>${extra ? `<div class="hero-fade">${extra}</div>` : ""}</div>
${mid ? `<div class="phero__media" data-parallax="-8"><span class="hud-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></span>${media(mid, "phero__fig", "(max-width: 899px) 92vw, 42vw", true)}<span class="phero__tagline" aria-hidden="true">REPAIR · RENT · CONNECT</span></div>` : ""}
</div><div class="phero__scan" aria-hidden="true"></div></section>`; };
const band = (h, p, ctas) => `<section class="sec--tight"><div class="wrap"><div class="band rv"><div><h2>${h}</h2><p>${p}</p></div><div class="ctas">${ctas}</div></div></div></section>`;
const priceNote = `<span class="price-note">${I.info}Pricing: contact for quote</span>`;

/* ---------- forms ---------- */
const fld = (id, label, input, opt = false, hint = "") => `<div class="fld"><label for="${id}">${label}${opt ? ' <span class="opt">(optional)</span>' : ""}</label>${input}${hint ? `<span class="hint">${hint}</span>` : ""}</div>`;
const inp = (id, name, type = "text", attrs = "") => `<input id="${id}" name="${name}" type="${type}" ${attrs}>`;
const mobileInp = (id) => inp(id, "mobile", "tel", 'inputmode="tel" autocomplete="tel" required pattern="^(\\+?91[\\s-]?)?[6-9][0-9\\s-]{9,12}$" placeholder="10-digit mobile number"');
const hp = `<div class="hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>`;
const formFoot = (btn) => `<div class="form__foot"><p class="form__msg" role="status" aria-live="polite"></p><button class="btn btn--iris" type="submit">${btn}${I.arrow}</button></div><p class="hint">Your details are used only to respond to this request. Submitting saves your request with us; you can also send it on WhatsApp afterwards.</p>`;

const repairForm = () => `<form class="form" data-form="repair" novalidate>
${hp}
<div class="row">${fld("r-name", "Customer name", inp("r-name", "name", "text", 'autocomplete="name" required maxlength="120"'))}${fld("r-mobile", "Mobile number", mobileInp("r-mobile"))}</div>
<div class="row">${fld("r-email", "Email address", inp("r-email", "email", "email", 'autocomplete="email" maxlength="200"'), true)}${fld("r-brand", "Device brand", `<select id="r-brand" name="brand" required>${BRANDS.map((b) => `<option>${b}</option>`).join("")}</select>`)}</div>
<div class="row">${fld("r-model", "Device model", inp("r-model", "model", "text", 'required maxlength="120" list="r-models" placeholder="e.g. iPhone 13, MacBook Air M1"') + `<datalist id="r-models"></datalist>`)}${fld("r-type", "Type of problem", `<select id="r-type" name="problemType" required>${PROBLEMS.map((p) => `<option>${p}</option>`).join("")}</select>`)}</div>
${fld("r-desc", "Problem description", `<textarea id="r-desc" name="description" required maxlength="3000" placeholder="What happened? Any error messages, drops or liquid contact?"></textarea>`)}
<div class="fld"><span class="lbl">Upload device photographs <span class="opt">(optional, up to 4)</span></span>
  <div class="drop" data-drop>${I.upload}<b>Add photos</b><div class="hint">Tap to choose or drop images here. Photos are resized on your phone before upload.</div><input type="file" name="photos" accept="image/*" multiple aria-label="Upload device photographs"></div>
  <div class="thumbs" data-thumbs></div></div>
<div class="row">
<label class="toggle"><input type="checkbox" name="pickup" value="yes"><span class="sw" aria-hidden="true"></span><span><b>Pickup requirement</b><span class="t">I'd like my device picked up from my location.</span></span></label>
<label class="toggle"><input type="checkbox" name="rentalPhone" value="yes"><span class="sw" aria-hidden="true"></span><span><b>Temporary rental phone</b><span class="t">I need a phone while mine is being repaired (subject to availability).</span></span></label>
</div>
<div class="row">${fld("r-date", "Preferred date", inp("r-date", "preferredDate", "date", ""), true)}${fld("r-loc", "Location", inp("r-loc", "location", "text", 'autocomplete="address-level2" maxlength="300" placeholder="Area / locality in Hyderabad"'), false, "Add your pickup address here if you need pickup.")}</div>
${formFoot("Book repair")}
</form>`;

const rentalForm = (preset = "", plan = true) => `<form class="form" data-form="rental" novalidate>
${hp}
<div class="row">${fld("e-org", "Individual or company name", inp("e-org", "orgName", "text", 'required maxlength="160" autocomplete="organization"'))}${fld("e-contact", "Contact person", inp("e-contact", "contactPerson", "text", 'maxlength="120" autocomplete="name"'), true)}</div>
<div class="row">${fld("e-mobile", "Mobile number", mobileInp("e-mobile"))}${fld("e-email", "Email address", inp("e-email", "email", "email", 'maxlength="200" autocomplete="email"'), true)}</div>
${fld("e-equip", "Equipment required", `<textarea id="e-equip" name="equipment" required maxlength="1500" placeholder="e.g. 10 laptops (i5, 16GB), 2 projectors, HDMI cables">${esc(preset)}</textarea>`)}
<div class="row">${fld("e-qty", "Quantity", inp("e-qty", "quantity", "text", 'maxlength="60" placeholder="e.g. 10"'))}${plan ? fld("e-plan", "Rental option", `<select id="e-plan" name="rentalPlan"><option value="">Choose an option</option>${PLANS.map((p) => `<option>${p}</option>`).join("")}</select>`, true) : '<div></div>'}</div>
<div class="row">${fld("e-start", "Rental start date", inp("e-start", "startDate", "date"))}${fld("e-end", "Rental end date", inp("e-end", "endDate", "date"))}</div>
${fld("e-loc", "Delivery location", inp("e-loc", "deliveryLocation", "text", 'maxlength="300" placeholder="Area / office address in Hyderabad"'))}
${fld("e-add", "Additional requirements", `<textarea id="e-add" name="additional" maxlength="3000" placeholder="Specifications, software, setup support, timings…"></textarea>`, true)}
${formFoot("Request quotation")}
</form>`;

const corpForm = () => `<form class="form" data-form="corporate" novalidate>
${hp}
<div class="row">${fld("b-co", "Company name", inp("b-co", "company", "text", 'required maxlength="160" autocomplete="organization"'))}${fld("b-cp", "Contact person", inp("b-cp", "contactPerson", "text", 'required maxlength="120" autocomplete="name"'))}</div>
<div class="row">${fld("b-mobile", "Mobile number", mobileInp("b-mobile"))}${fld("b-email", "Work email", inp("b-email", "email", "email", 'maxlength="200" autocomplete="email"'), true)}</div>
<fieldset class="fld" style="border:0;padding:0;margin:0"><legend class="lbl" style="margin-bottom:8px">Requirements</legend><div class="checks">${CORP.map(([t]) => `<label class="check"><input type="checkbox" name="requirements" value="${esc(t)}">${esc(t)}</label>`).join("")}</div></fieldset>
<div class="row">${fld("b-qty", "Approx. quantity / team size", inp("b-qty", "quantity", "text", 'maxlength="80" placeholder="e.g. 25 employees"'), true)}${fld("b-time", "Timeline", inp("b-time", "timeline", "text", 'maxlength="120" placeholder="e.g. from 1 Jan, for 3 months"'), true)}</div>
${fld("b-det", "Requirement details", `<textarea id="b-det" name="details" maxlength="3000" placeholder="Tell us about your project, devices, locations and timelines."></textarea>`, true)}
${formFoot("Get Corporate Quotation")}
</form>`;

const feedbackForm = () => `<form class="form" data-form="feedback" novalidate>
${hp}
<div class="row">${fld("f-name", "Name", inp("f-name", "name", "text", 'required maxlength="120" autocomplete="name"'))}${fld("f-mobile", "Mobile number", inp("f-mobile", "mobile", "tel", 'inputmode="tel" maxlength="20" autocomplete="tel"'), true)}</div>
<div class="row">${fld("f-ref", "Repair / rental reference", inp("f-ref", "linkedRef", "text", 'maxlength="40" placeholder="MRH-…"'), true)}${fld("f-rating", "Your rating", `<select id="f-rating" name="rating"><option value="">Choose</option><option value="5">5 – Excellent</option><option value="4">4 – Good</option><option value="3">3 – Okay</option><option value="2">2 – Poor</option><option value="1">1 – Very poor</option></select>`, true)}</div>
${fld("f-msg", "Your feedback", `<textarea id="f-msg" name="message" required maxlength="3000"></textarea>`)}
${formFoot("Send feedback")}
</form>`;

/* ---------- hero illustration ---------- */
const heroArt = `<div class="stage" aria-hidden="true"><div class="stage__glow"></div>
<svg class="dev dev--mac" viewBox="0 0 520 330" fill="none"><defs><linearGradient id="scr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b1d26"/><stop offset="1" stop-color="#0b0c10"/></linearGradient><linearGradient id="scan" x1="0" x2="1"><stop offset="0" stop-color="#7a62ff" stop-opacity="0"/><stop offset=".5" stop-color="#9d8bff"/><stop offset="1" stop-color="#7a62ff" stop-opacity="0"/></linearGradient></defs>
<rect x="60" y="10" width="400" height="262" rx="16" fill="#0e1014"/><rect x="72" y="22" width="376" height="238" rx="8" fill="url(#scr)"/>
<g opacity=".9"><rect x="96" y="48" width="120" height="10" rx="5" fill="#2a2e39"/><rect x="96" y="70" width="210" height="18" rx="6" fill="#ece8ff" opacity=".9"/><rect x="96" y="98" width="170" height="8" rx="4" fill="#2a2e39"/><rect x="96" y="114" width="190" height="8" rx="4" fill="#2a2e39"/>
<rect x="96" y="146" width="92" height="30" rx="15" fill="#5b3df5"/><rect x="198" y="146" width="80" height="30" rx="15" stroke="#3a3f4d"/>
<rect x="316" y="48" width="108" height="180" rx="12" fill="#15171e" stroke="#2a2e39"/><circle cx="370" cy="98" r="26" stroke="#5b3df5" stroke-width="5" stroke-dasharray="120 60" fill="none"/><rect x="334" y="146" width="72" height="8" rx="4" fill="#2a2e39"/><rect x="334" y="162" width="56" height="8" rx="4" fill="#2a2e39"/><rect x="334" y="190" width="72" height="20" rx="10" fill="#0fa97a" opacity=".9"/></g>
<rect class="scan" x="72" y="22" width="376" height="3" fill="url(#scan)"/>
<path d="M20 284h480l-18 22H38z" fill="#d3d6de"/><path d="M20 284h480v5H20z" fill="#e2e4ea"/><rect x="222" y="284" width="76" height="6" rx="3" fill="#b9bdc8"/></svg>
<svg class="dev dev--phone" viewBox="0 0 180 360" fill="none"><rect x="4" y="4" width="172" height="352" rx="36" fill="#0e1014"/><rect x="14" y="14" width="152" height="332" rx="28" fill="#f8f9fb"/><rect x="62" y="24" width="56" height="16" rx="8" fill="#0e1014"/>
<rect x="30" y="66" width="70" height="8" rx="4" fill="#d3d6de"/><rect x="30" y="84" width="118" height="16" rx="6" fill="#0e1014"/><rect x="30" y="122" width="120" height="96" rx="16" fill="#eeebff"/><path d="m62 176 18 18 34-38" stroke="#5b3df5" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="30" y="236" width="120" height="10" rx="5" fill="#e2e4ea"/><rect x="30" y="254" width="90" height="10" rx="5" fill="#e2e4ea"/><rect x="30" y="290" width="120" height="34" rx="17" fill="#5b3df5"/></svg>
<div class="chip chip--a"><i>${I.battery}</i><span>Battery replacement<small>MacBook Pro · Diagnosing</small></span></div>
<div class="chip chip--b"><i>${I.check}</i><span>Ready for pickup<small>iPhone · Screen replacement</small></span></div>
</div>`;

/* ---------- device picker + 3D showcase ---------- */
const PICKS = [
  ["iphone", "iPhone", "Apple", "iPhone", I.iphone], ["macbook", "MacBook", "Apple", "MacBook", I.macbook], ["ipad", "iPad", "Apple", "iPad", I.ipad], ["imac", "iMac", "Apple", "iMac", I.imac],
  ["watch", "Apple Watch", "Apple", "Apple Watch", I.watch], ["airpods", "AirPods", "Apple", "AirPods", I.airpods], ["samsung", "Samsung", "Samsung", "", I.android], ["pixel", "Google Pixel", "Google Pixel", "Pixel", I.android],
  ["oneplus", "OnePlus", "OnePlus", "", I.android], ["android", "Other Android", "Other", "Android phone", I.android], ["laptop", "Windows laptop", "Other", "Laptop", I.laptop],
];
const picker = () => `<div class="picker" data-picker role="group" aria-label="Choose your device">${PICKS.map(([id, label, brand, model, ic], i) => `<button type="button" class="pick rv" data-pick data-id="${id}" data-label="${esc(label)}" data-brand="${esc(brand)}" data-model="${esc(model)}" aria-pressed="false" data-cursor="Pick"><span class="pick__n" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span><span class="pick__ico" aria-hidden="true">${ic}</span><b>${label}</b><span class="pick__go" aria-hidden="true">${I.arrow}</span></button>`).join("")}</div>`;
const SHOW = [["laptop", "Laptops & MacBooks", "Laptops"], ["monitor", "Computer monitors", "Computer monitors"], ["projector", "Projectors", "Projectors"], ["scanner", "High-speed document scanners", "High-speed document scanners"], ["printer", "Printers", "Printers"], ["ssd", "External SSDs & hard disks", "External SSDs"], ["router", "Network equipment", "Network equipment"], ["tablet", "Tablets", "Tablets"]];
const showcase = (onRentals = false) => `<section class="sec showcase" data-showcase data-items='${JSON.stringify(SHOW).replace(/'/g, "&#39;")}' aria-labelledby="sc-h"><div class="wrap showcase__in">
  <div class="sc-stage">${media("svc-rentals", "sc-poster", "(max-width: 899px) 92vw, 56vw").replace('class="fx media', 'class="media')}<canvas aria-label="3D rental equipment showcase. Drag to rotate." role="img"></canvas><span class="hud-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="sc-hint" aria-hidden="true">Drag to rotate</span></div>
  <div class="sc-info"><p class="hud-eyebrow rv"><i></i>Rental showroom</p><h2 id="sc-h" data-split>${onRentals ? "Spin through the rental range." : "Equipment when you need it."}</h2>
    <p class="rv">Daily, weekly, monthly, long-term corporate and bulk rentals — with a customised quotation for every requirement.</p>
    <div class="sc-now rv"><span class="sc-idx">01 / 08</span><b class="sc-name" aria-live="polite">Laptops &amp; MacBooks</b></div>
    <div class="sc-ctrl rv"><button type="button" class="sc-prev round" aria-label="Previous item">${I.arrow}</button><div class="sc-dots">${SHOW.map((x, i) => `<button type="button" aria-label="${esc(x[1])}" aria-pressed="${i === 0}"></button>`).join("")}</div><button type="button" class="sc-next round" aria-label="Next item">${I.arrow}</button></div>
    <div class="ctas rv"><a class="btn btn--iris sc-enquire" href="/it-equipment-rentals?equip=Laptops#enquiry" data-equip="Laptops">Enquire for this</a>${onRentals ? "" : `<a class="btn btn--ghost" href="/it-equipment-rentals">All rentals</a>`}</div>
    <p class="muted small rv">Pricing: contact for quote. Availability depends on specification, quantity and duration.</p>
  </div></div></section>`;

/* ---------- pages ---------- */
const pages = [];
const CTA5 = `<a class="btn btn--iris" href="/book-repair">Book a Repair</a><a class="btn btn--ghost" href="/it-equipment-rentals#enquiry">Rent Equipment</a><a class="btn btn--ghost" href="/accessories">Shop Accessories</a><a class="btn btn--ghost" href="/corporate-solutions#quote">Get Corporate Quotation</a>${ctaWA("WhatsApp Us")}`;

pages.push(page({
  file: "index.html", url: "/",
  title: "Mobile Repair Hub – Apple & Mobile Repairs, IT Rentals in Hyderabad | Powered by Amersphere",
  desc: "iPhone, MacBook, iPad and Apple Watch repairs, Samsung & Android repairs, IT equipment rentals, emergency phone rentals, scanner rentals and accessories in Hyderabad.",
  body: `<section class="td" data-teardown aria-labelledby="hero-h">
<div class="td-pin">
  <div class="td-stage" aria-hidden="true">${media("home-teardown", "td-poster", "100vw", true).replace('class="fx media', 'class="media')}<canvas></canvas><div class="td-labels"></div><div class="td-scan"></div></div>
  <div class="td-hud" aria-hidden="true"><span class="hud-corners"><i></i><i></i><i></i><i></i></span><div class="td-hud__tl"><b>MRH//TEARDOWN</b><span>Hyderabad · IN</span></div><div class="td-hud__br"><span class="td-hud__n">000</span><span class="td-hud__bar"><i></i></span><span class="td-hud__ch"><em>Hero</em><em>Phone</em><em>Laptop</em><em>Ready</em></span></div></div>
  <div class="wrap td-copy">
    <div class="hero-copy">
      <span class="hero__tag hero-fade"><b>New</b>Repair. Rent. Connect.</span>
      <h1 id="hero-h" data-split>Your Complete Technology <span class="accent">Repair &amp; Rental</span> Destination</h1>
      <p class="lede hero-fade">From iPhone and MacBook repairs to emergency phone rentals, office equipment and IT accessories — everything you need, under one roof.</p>
      <div class="ctas hero-fade">${CTA5}</div>
      <div class="hero__meta hero-fade"><span>${I.pin}Hyderabad, India</span><span>${I.phone}${telLinks()}</span></div>
    </div>
    <div class="td-caps">
      <div class="td-cap td-cap--0"><span class="td-scroll" aria-hidden="true"><i></i>Scroll to take it apart</span></div>
      <div class="td-cap"><p class="hud-eyebrow"><i></i>01 · Phone teardown</p><h2>Screens, batteries, boards, cameras and charging ports.</h2><p>Every repair starts with knowing exactly what's inside. iPhone, Samsung and all major Android brands.</p><a class="link" href="/book-repair?brand=Apple&amp;model=iPhone">Book a phone repair ${I.arrow}</a></div>
      <div class="td-cap"><p class="hud-eyebrow"><i></i>02 · Laptop teardown</p><h2>Displays, keyboards, batteries, storage and logic boards.</h2><p>MacBook Air, MacBook Pro, iMac and Windows laptops — diagnosed, quoted, then repaired.</p><a class="link" href="/book-repair?brand=Apple&amp;model=MacBook">Book a laptop repair ${I.arrow}</a></div>
      <div class="td-cap"><p class="hud-eyebrow"><i></i>03 · Back in your hands</p><h2>Book with photos. Track every step.</h2><p>Request pickup, ask for a temporary phone while yours is repaired, and follow progress with your reference number.</p><a class="link" href="/track-repair">Track your repair ${I.arrow}</a></div>
    </div>
  </div>
</div>
</section>

<section class="mq-sec" aria-label="Repair. Rent. Connect.">
  <div class="mq" data-marquee data-speed="26"><div class="mq__track" aria-hidden="true">${"<span>Repair<b>.</b> Rent<b>.</b> Connect<b>.</b><i>✦</i></span>".repeat(6)}</div></div>
  <div class="mq mq--outline" data-marquee="rev" data-speed="34"><div class="mq__track" aria-hidden="true">${["iPhone", "MacBook", "iPad", "iMac", "Apple Watch", "AirPods", "Samsung", "OnePlus", "Pixel", "Laptops", "Scanners", "Projectors"].map((t) => `<span>${t}<i>✦</i></span>`).join("").repeat(2)}</div></div>
</section>

<section class="sec picker-sec" aria-labelledby="pick-h"><div class="wrap">
  <div class="sec__head"><div><p class="hud-eyebrow rv"><i></i>Start a repair</p><h2 id="pick-h" data-split>What needs fixing?</h2><p class="rv">Pick your device — we'll carry it straight into the booking form.</p></div><a class="link rv" href="/book-repair">Open the booking form ${I.arrow}</a></div>
  ${picker()}
</div></section>

<section class="hs" data-hscroll aria-labelledby="svc-h">
  <div class="wrap hs__head"><div><p class="hud-eyebrow rv"><i></i>Everything under one roof</p><h2 id="svc-h" data-split>Repairs, rentals and IT — in one place.</h2></div><div class="hs__meter" aria-hidden="true"><i></i></div></div>
  <div class="hs__track">
    ${[["01", "Apple repairs", "Primary focus: iPhone, MacBook Air, MacBook Pro, iPad, iMac, Apple Watch and AirPods.", "/apple-repairs", "Explore Apple repairs", "svc-apple"],
      ["02", "Samsung &amp; Android", "Samsung, OnePlus, Google Pixel, Xiaomi, Oppo, Vivo, Realme, Motorola and more.", "/mobile-repairs", "Mobile repairs", "svc-android"],
      ["03", "Laptop &amp; MacBook", "Screens, batteries, keyboards, charging ports, storage upgrades and motherboard repair.", "/book-repair?brand=Apple&amp;model=MacBook", "Book a laptop repair", "svc-laptop"],
      ["04", "IT equipment rentals", "Laptops, MacBooks, monitors, printers, projectors, storage, cables and networking.", "/it-equipment-rentals", "Rent equipment", "svc-rentals"],
      ["05", "Emergency phone rentals", "Phone under repair? Stay connected with a temporary phone, subject to availability.", "/emergency-phone-rentals", "Stay connected", "svc-emergency"],
      ["06", "High-speed scanner rentals", "For bulk document scanning, office digitisation and records projects.", "/scanner-rentals", "Scanner rentals", "svc-scanner"],
      ["07", "Accessories store", "Chargers, cables, power banks, SSDs, docking stations, hubs and LAN cables.", "/accessories", "Shop Accessories", "svc-accessories"],
      ["08", "Corporate IT support", "Bulk laptop rentals, onboarding equipment, temporary office setups and AMC enquiries.", "/corporate-solutions", "Corporate solutions", "svc-corporate"]]
      .map(([n, t, d, h, l, m]) => `<article class="hs__panel"><a class="hs__link" href="${h}" data-cursor="Open" aria-label="${t.replace("&amp;", "&")} — ${l}"></a><div class="hs__media">${media(m, "", "(max-width: 899px) 80vw, 34vw")}</div><div class="hs__body"><span class="hs__n">${n}</span><h3>${t}</h3><p>${d}</p><span class="link">${l} ${I.arrow}</span></div></article>`).join("")}
  </div>
</section>

${showcase()}

<section class="sec"><div class="wrap">
  <div class="sec__head"><div><p class="hud-eyebrow rv"><i></i>How a repair works</p><h2 data-split>Simple from booking to pickup.</h2><p class="rv">Book online or on WhatsApp, and track progress any time with your reference number and mobile number.</p></div><div class="ctas rv"><a class="btn btn--iris" href="/book-repair">Book a Repair</a><a class="btn btn--ghost" href="/track-repair">Track your repair</a></div></div>
  <ol class="process"><li class="process__line" aria-hidden="true"><i></i></li>${[["Book", "Share the device, problem and photos.", I.calendar], ["Diagnose", "Our technicians check the device.", I.diag], ["Quotation", "We share the quotation for your approval.", I.doc], ["Repair", "Status updates appear on the tracking page.", I.wrench], ["Collect", "Pick up, or request delivery where available.", I.check]].map(([b, t, ic], i) => `<li class="process__step"><span class="process__dot" aria-hidden="true">${ic}</span><small>STEP 0${i + 1}</small><b>${b}</b><span>${t}</span></li>`).join("")}</ol>
</div></section>

<section class="sec"><div class="wrap split split--duo">
  <a class="duo duo--iris rv" href="/corporate-solutions#quote" data-tilt><span class="hud-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></span><p class="hud-eyebrow"><i></i>Corporate IT support</p><h2>IT for teams, offices and projects.</h2><p>Bulk laptop rentals, onboarding equipment, temporary office setups, corporate device repair and annual maintenance enquiries.</p><span class="btn btn--light">Get Corporate Quotation ${I.arrow}</span></a>
  <a class="duo rv" href="/accessories" data-tilt><span class="hud-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></span><p class="hud-eyebrow"><i></i>Accessories store</p><h2>Accessories for phone, laptop and office.</h2><p>Chargers, cables, power banks, cases, SSDs, docking stations, hubs, LAN cables and more — enquire and we'll confirm availability and price.</p><span class="btn btn--ghost">Shop Accessories ${I.arrow}</span></a>
</div></section>

${band("Need help right now?", "Call or WhatsApp us — tell us the device and the problem, and we'll guide you.", `${ctaWA()}<a class="btn btn--line-light" href="tel:+919652981462">${I.phone}Call +91 96529 81462</a>`)}
`,
  ld: [{ "@type": "OfferCatalog", name: "Mobile Repair Hub services", itemListElement: ["Apple repairs", "Samsung & Android repairs", "IT equipment rentals", "Emergency phone rentals", "High-speed scanner rentals", "Accessories", "Corporate IT support"].map((n) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: n, areaServed: "Hyderabad" } })) }],
}));

const svcLD = (name, desc, url) => ({ "@type": "Service", name, description: desc, provider: { "@id": `${HOST}/#business` }, areaServed: { "@type": "City", name: "Hyderabad" }, url: `${HOST}${url}` });

pages.push(page({
  file: "apple-repairs.html", url: "/apple-repairs",
  title: "Apple Repairs in Hyderabad – iPhone, MacBook, iPad, iMac, Apple Watch, AirPods | Mobile Repair Hub",
  desc: "iPhone, MacBook Air, MacBook Pro, iPad, iMac, Apple Watch and AirPods repairs in Hyderabad: screen, battery, charging port, motherboard, water damage, data recovery and more.",
  crumbs: [["Apple Repairs", "/apple-repairs"]],
  ld: [svcLD("Apple device repair", "Repairs for iPhone, MacBook, iPad, iMac, Apple Watch and AirPods.", "/apple-repairs")],
  body: phero("Apple Repairs", "Apple repairs, done properly.", "Our primary focus: Apple iPhone, MacBook Air, MacBook Pro, iPad, iMac, Apple Watch and AirPods — from screens and batteries to motherboard and data recovery.", [["Apple Repairs", "/apple-repairs"]], `<div class="ctas" style="margin-top:22px"><a class="btn btn--iris" href="/book-repair?brand=Apple">Book an Apple repair</a>${ctaWA()}</div><nav class="anchor-nav" aria-label="Devices">${APPLE.map(([id, n]) => `<a href="#${id}">${n}</a>`).join("")}</nav>`, true)
  + `<section class="hs hs--rail" data-hscroll aria-label="Apple devices we repair"><div class="wrap hs__head"><div><p class="hud-eyebrow rv"><i></i>Device rail</p><h2 data-split>Seven devices. One specialist team.</h2></div><div class="hs__meter" aria-hidden="true"><i></i></div></div><div class="hs__track">${APPLE.map(([id, n, ic, sv], i) => `<article class="devsec devsec--panel" id="${id}"><div class="devsec__top"><span class="hs__n">${String(i + 1).padStart(2, "0")}</span><div class="devsec__ico">${ic}</div></div><h2>${n}</h2><p class="muted">Tell us your ${n} model and the issue — we'll diagnose it and share a quotation.</p>${priceNote}<ul class="svc-list">${sv.map((t) => `<li>${SVC_ICON[t]}${t}</li>`).join("")}</ul><div class="ctas"><a class="btn btn--iris btn--sm" href="/book-repair?brand=Apple&amp;model=${encodeURIComponent(n.replace("Apple ", ""))}">Book ${n} repair</a></div></article>`).join("")}</div></section>`
  + `<section class="sec--tight"><div class="wrap"><div class="card rv split" style="align-items:start"><div><span class="card__ico">${I.swap}</span><h3>Need a phone while your iPhone is repaired?</h3><p>If your repair needs three to four days, request a temporary rental phone when you book — subject to availability.</p></div><div class="ctas" style="justify-content:flex-start"><a class="btn btn--ghost" href="/emergency-phone-rentals">Emergency phone rentals</a><a class="btn btn--iris" href="/book-repair?brand=Apple&amp;rental=1">Book with rental phone</a></div></div></div></section>`
  + band("Not sure what's wrong?", "Choose Device diagnostics when you book, add a few photos, and we'll take it from there.", `<a class="btn btn--light" href="/book-repair?brand=Apple&amp;problem=Device%20diagnostics">Book diagnostics</a>${ctaWA()}`),
}));

pages.push(page({
  file: "mobile-repairs.html", url: "/mobile-repairs",
  title: "Samsung & Android Mobile Repairs in Hyderabad | Mobile Repair Hub",
  desc: "Repairs for Samsung, OnePlus, Google Pixel, Xiaomi, Oppo, Vivo, Realme, Motorola and other Android phones and tablets in Hyderabad.",
  crumbs: [["Mobile Repairs", "/mobile-repairs"]],
  ld: [svcLD("Samsung and Android phone repair", "Repairs for major Android mobile and tablet brands.", "/mobile-repairs")],
  body: phero("Samsung &amp; Android Repairs", "Repairs for every major Android brand.", "Mobile and tablet repairs for Samsung, OnePlus, Google Pixel, Xiaomi, Oppo, Vivo, Realme, Motorola and other Android devices.", [["Mobile Repairs", "/mobile-repairs"]], `<div class="ctas" style="margin-top:22px"><a class="btn btn--iris" href="/book-repair?brand=Samsung">Book a Repair</a>${ctaWA()}</div>`)
  + `<section class="sec--tight"><div class="wrap"><div class="grid g3">${ANDROID.map((b) => `<a class="card rv" href="/book-repair?brand=${encodeURIComponent(BRANDS.includes(b) ? b : "Other")}"><span class="card__ico">${I.android}</span><h3>${b}</h3><p>Phones and tablets. Share your model and the issue to get a quotation.</p><span class="link">Book ${b === "Other Android devices" ? "a repair" : b + " repair"} ${I.arrow}</span></a>`).join("")}</div></div></section>`
  + `<section class="sec sec--white"><div class="wrap split"><div class="rv"><p class="eyebrow">What you can book</p><h2>Tell us the problem</h2><p class="lede">Choose the closest problem type when you book — or pick Device diagnostics if you're not sure. ${priceNote}</p></div><ul class="svc-list rv">${SERVICES.filter((t) => t !== "Keyboard and trackpad repair" && t !== "Storage upgrades").map((t) => `<li>${SVC_ICON[t]}${t}</li>`).join("")}</ul></div></section>`
  + band("Phone in for repair? Stay connected.", "Request a temporary Android or iPhone rental when you book, subject to availability.", `<a class="btn btn--light" href="/book-repair?rental=1">Book with rental phone</a><a class="btn btn--line-light" href="/emergency-phone-rentals">Learn more</a>`),
}));

pages.push(page({
  file: "it-equipment-rentals.html", url: "/it-equipment-rentals",
  title: "IT Equipment & Office Rentals in Hyderabad – Laptops, MacBooks, Monitors, Projectors | Mobile Repair Hub",
  desc: "Rent laptops, MacBooks, desktops, monitors, phones, tablets, printers, projectors, scanners, storage, cables and networking in Hyderabad. Daily, weekly, monthly and corporate rentals.",
  crumbs: [["IT Equipment Rentals", "/it-equipment-rentals"]],
  ld: [svcLD("IT equipment and office rentals", "Laptops, MacBooks, desktops, monitors, printers, projectors and IT essentials on rent.", "/it-equipment-rentals")],
  body: phero("IT Equipment &amp; Office Rentals", "IT and office equipment, on rent.", "For individuals, IT companies, corporate offices, startups and temporary projects. Submit your requirement and receive a customised quotation.", [["IT Equipment Rentals", "/it-equipment-rentals"]], `<div class="ctas" style="margin-top:22px"><a class="btn btn--iris" href="#enquiry">Rent Equipment</a>${ctaWA()}</div>`)
  + showcase(true)
  + `<section class="sec--tight"><div class="wrap"><div class="sec__head rv"><div><h2>Equipment categories</h2><p>Availability and pricing depend on specification, quantity and duration.</p></div></div><div class="grid g4">${EQUIP.map(([n, ic]) => `<div class="prod rv"><span class="prod__ico">${ic}</span><h3>${n}</h3></div>`).join("")}</div></div></section>`
  + `<section class="sec sec--white"><div class="wrap"><div class="sec__head rv"><div><p class="eyebrow">Rental options</p><h2>Flexible durations</h2></div></div><div class="grid g3">${PLANS.map((p, i) => `<div class="card rv"><span class="card__ico">${[I.clock, I.calendar, I.calendar, I.building, I.users][i]}</span><h3>${p}</h3><p>Pricing: contact for quote.</p></div>`).join("")}<div class="card rv"><span class="card__ico">${I.users}</span><h3>Who we serve</h3><p>Individuals, IT companies, corporate offices, startups and temporary projects.</p></div></div></div></section>`
  + `<section class="sec" id="enquiry"><div class="wrap split" style="align-items:start"><div class="rv"><p class="eyebrow">Equipment rental enquiry</p><h2>Tell us what you need</h2><p class="lede">We'll come back with availability and a customised quotation.</p><ul class="ticks" style="margin-top:18px">${tick("Daily, weekly, monthly or long-term")}${tick("Bulk equipment for teams and events")}${tick("Delivery location of your choice")}</ul></div><div class="form-card rv">${rentalForm()}</div></div></section>`,
}));

pages.push(page({
  file: "emergency-phone-rentals.html", url: "/emergency-phone-rentals",
  title: "Emergency Phone Rentals During Repair – Temporary iPhone & Android | Mobile Repair Hub Hyderabad",
  desc: "Your phone is under repair? Stay connected. Temporary iPhone and Android phone rentals in Hyderabad, subject to availability.",
  crumbs: [["Emergency Phone Rentals", "/emergency-phone-rentals"]],
  ld: [svcLD("Emergency mobile phone rental", "Temporary iPhone and Android phones while your device is under repair, subject to availability.", "/emergency-phone-rentals")],
  body: phero("Emergency Mobile Phone Rentals", "Your phone is under repair? Stay connected.", "If your mobile phone needs three to four days for repair, we can provide a temporary mobile phone on rental, subject to availability.", [["Emergency Phone Rentals", "/emergency-phone-rentals"]], `<div class="ctas" style="margin-top:22px"><a class="btn btn--light" href="/book-repair?rental=1">Book a Repair + rental phone</a>${ctaWA()}</div>`, true)
  + `<section class="sec--tight"><div class="wrap"><div class="grid g3">${[["Temporary iPhone rental", I.iphone], ["Android phone rental", I.android], ["Emergency business phone rental", I.building], ["Short-term mobile rentals", I.clock], ["Temporary phones during device repairs", I.swap]].map(([t, ic]) => `<div class="card rv"><span class="card__ico">${ic}</span><h3>${t}</h3><p>Subject to availability. Pricing: contact for quote.</p></div>`).join("")}</div></div></section>`
  + `<section class="sec sec--white"><div class="wrap split" style="align-items:start"><div class="rv"><p class="eyebrow">Two ways to request</p><h2>With a repair, or on its own</h2><ul class="ticks" style="margin-top:14px">${tick("Booking a repair? Switch on “Temporary rental phone” in the repair form.")}${tick("Need a phone only? Send the short request here.")}${tick("We'll confirm availability before your device is handed over.")}</ul><div class="ctas" style="margin-top:22px"><a class="btn btn--iris" href="/book-repair?rental=1">Book repair with rental phone</a></div></div><div class="form-card rv"><h3 style="margin-bottom:14px">Phone rental request</h3>${rentalForm("Temporary mobile phone (iPhone / Android)", true)}</div></div></section>`,
}));

pages.push(page({
  file: "scanner-rentals.html", url: "/scanner-rentals",
  title: "High-Speed Document Scanner Rentals in Hyderabad | Mobile Repair Hub",
  desc: "Rent high-speed document scanners in Hyderabad for bulk scanning, office digitisation, old records, invoices, employee records, legal and property documents.",
  crumbs: [["Scanner Rentals", "/scanner-rentals"]],
  ld: [svcLD("High-speed document scanner rental", "High-speed document scanners on rent for bulk document scanning and digitisation.", "/scanner-rentals")],
  body: phero("High-Speed Document Scanner Rentals", "Digitise documents at speed.", "High-speed scanners that can process multiple pages rapidly, depending on the equipment specifications — for teams with large documentation requirements.", [["Scanner Rentals", "/scanner-rentals"]], `<div class="ctas" style="margin-top:22px"><a class="btn btn--iris" href="#enquiry">Request scanner quotation</a>${ctaWA()}</div>`)
  + `<section class="sec--tight"><div class="wrap grid g2"><div class="card rv"><span class="card__ico">${I.users}</span><h3>Who it's for</h3><ul class="ticks cols-2" style="display:block">${["Corporate offices", "Educational institutions", "Hospitals", "Lawyers", "Chartered accountants", "Real estate companies", "Government contractors", "Businesses with large documentation requirements"].map(tick).join("")}</ul></div><div class="card rv"><span class="card__ico">${I.doc}</span><h3>Applications</h3><ul class="ticks cols-2" style="display:block">${["Bulk document scanning", "Office digitization", "Old records digitization", "Invoice scanning", "Employee record scanning", "Legal document scanning", "Property document scanning"].map(tick).join("")}</ul></div></div></section>`
  + `<section class="sec sec--white" id="enquiry"><div class="wrap split" style="align-items:start"><div class="rv"><p class="eyebrow">Scanner rental enquiry</p><h2>Plan your scanning project</h2><p class="lede">Share the approximate volume, document types and duration. We'll suggest suitable equipment and send a quotation.</p>${priceNote}</div><div class="form-card rv">${rentalForm("High-speed document scanner")}</div></div></section>`,
}));

const accJson = ACCESSORY_SEED.flatMap(([g, items]) => items.map((n, i) => ({ id: `seed-${g.slice(0, 3)}-${i}`, name: n, group: g, description: "", price: "", inStock: null })));
pages.push(page({
  file: "accessories.html", url: "/accessories",
  title: "Mobile, Laptop & Office Accessories in Hyderabad | Mobile Repair Hub Store",
  desc: "Chargers, cables, power banks, cases, screen protectors, earphones, SSDs, docking stations, USB hubs, HDMI adapters, LAN cables and office tech accessories in Hyderabad.",
  crumbs: [["Accessories Store", "/accessories"]],
  ld: [{ "@type": "OfferCatalog", name: "Accessories", itemListElement: ACCESSORY_SEED.map(([g, items]) => ({ "@type": "OfferCatalog", name: g, itemListElement: items.map((n) => ({ "@type": "Offer", itemOffered: { "@type": "Product", name: n } })) })) }],
  body: phero("Accessories Store", "Accessories for phone, laptop and office.", "Browse the catalogue, add what you need to your enquiry, and we'll confirm price and availability. Online payment is coming later.", [["Accessories Store", "/accessories"]])
  + `<section class="sec--tight" style="padding-top:0"><div class="wrap">
<div class="cat-tools"><div class="search">${I.search}<label class="sr-only" for="cat-q">Search accessories</label><input id="cat-q" type="search" placeholder="Search chargers, SSDs, cables…" autocomplete="off"></div>
<div class="seg" role="group" aria-label="Filter by category"><button type="button" aria-pressed="true" data-g="">All</button>${ACCESSORY_SEED.map(([g]) => `<button type="button" aria-pressed="false" data-g="${esc(g)}">${esc(g.replace(" accessories", ""))}</button>`).join("")}</div></div>
<h2 class="sr-only">Product catalogue</h2><div class="grid g4" id="catalog" aria-live="polite"></div>
<p class="muted small" id="cat-empty" hidden>No matching items. Send us an enquiry anyway — we may be able to source it.</p>
<div class="tray" id="tray"><span><b id="tray-count">0 items</b> in your enquiry</span><a class="btn btn--light btn--sm" href="#enquiry">Send enquiry</a></div>
</div></section>
<section class="sec sec--white" id="enquiry"><div class="wrap split" style="align-items:start"><div class="rv"><p class="eyebrow">Sales enquiry</p><h2>Your enquiry list</h2><ul class="cart-list" id="cart-list"></ul><p class="muted small" id="cart-empty">No items yet — add products from the catalogue, or describe what you need below.</p></div>
<div class="form-card rv"><form class="form" data-form="sales" novalidate>${hp}
<div class="row">${fld("s-name", "Name", inp("s-name", "name", "text", 'required maxlength="120" autocomplete="name"'))}${fld("s-mobile", "Mobile number", mobileInp("s-mobile"))}</div>
${fld("s-email", "Email address", inp("s-email", "email", "email", 'maxlength="200" autocomplete="email"'), true)}
${fld("s-notes", "Anything else?", `<textarea id="s-notes" name="notes" maxlength="2000" placeholder="Brand, model compatibility, quantity, delivery…"></textarea>`, true)}
${formFoot("Send enquiry")}</form></div></div></section>`,
  scripts: `<script type="application/json" id="cat-seed">${JSON.stringify(accJson).replace(/</g, "\\u003c")}</script>`,
}));

pages.push(page({
  file: "corporate-solutions.html", url: "/corporate-solutions",
  title: "Corporate IT Support, Bulk Laptop Rentals & Device Repair in Hyderabad | Mobile Repair Hub",
  desc: "B2B IT support in Hyderabad: bulk laptop rentals, employee onboarding equipment, temporary office IT setup, corporate device repair, accessories supply and annual maintenance enquiries.",
  crumbs: [["Corporate Solutions", "/corporate-solutions"]],
  ld: [svcLD("Corporate IT support", "Bulk laptop rentals, onboarding equipment, temporary office IT setup and corporate device repair.", "/corporate-solutions")],
  body: phero("Corporate IT Support", "Technology support for your business.", "A dedicated B2B desk for corporate companies, startups and project teams — equipment, repairs and accessories, arranged together.", [["Corporate Solutions", "/corporate-solutions"]], `<div class="ctas" style="margin-top:22px"><a class="btn btn--light" href="#quote">Get Corporate Quotation</a>${ctaWA()}</div>`, true)
  + `<section class="sec--tight"><div class="wrap"><div class="grid g3">${CORP.map(([t, ic]) => `<div class="card rv"><span class="card__ico">${ic}</span><h3>${t}</h3></div>`).join("")}</div></div></section>`
  + `<section class="sec sec--white" id="quote"><div class="wrap split" style="align-items:start"><div class="rv"><p class="eyebrow">Corporate requirement</p><h2>Request a corporate quotation</h2><p class="lede">Select what you need and share a few details. Our team will contact you to understand the requirement and send a proposal.</p></div><div class="form-card rv">${corpForm()}</div></div></section>`,
}));

pages.push(page({
  file: "about.html", url: "/about",
  title: "About Mobile Repair Hub – A New Vertical by Amersphere | Hyderabad",
  desc: "Mobile Repair Hub is a new vertical in the Amersphere ecosystem, focused on Apple and Android repairs, IT equipment rentals and accessories in Hyderabad.",
  crumbs: [["About Us", "/about"]],
  body: phero("About Us", "Repair. Rent. Connect.", "Mobile Repair Hub is a new vertical in the Amersphere ecosystem — bringing technology repairs, IT equipment rentals and accessories together in Hyderabad.", [["About Us", "/about"]])
  + `<section class="sec--tight"><div class="wrap grid g3">
<div class="card rv"><span class="card__ico">${I.wrench}</span><h3>Repair</h3><p>Apple products first — iPhone, MacBook, iPad, iMac, Apple Watch and AirPods — plus Samsung and all major Android brands.</p><a class="link" href="/apple-repairs">Apple repairs ${I.arrow}</a></div>
<div class="card rv"><span class="card__ico">${I.laptop}</span><h3>Rent</h3><p>IT and office equipment, emergency phones during repairs, and high-speed document scanners — daily to long-term.</p><a class="link" href="/it-equipment-rentals">Rentals ${I.arrow}</a></div>
<div class="card rv"><span class="card__ico">${I.cable}</span><h3>Connect</h3><p>Mobile, laptop and office accessories, and a dedicated corporate desk for teams and businesses.</p><a class="link" href="/accessories">Accessories ${I.arrow}</a></div>
</div></section>
<section class="sec sec--white"><div class="wrap split"><div class="rv"><p class="eyebrow">Who we serve</p><h2>Built for people and teams who rely on their devices</h2></div><ul class="ticks rv">${["Individuals", "IT professionals", "Students", "Corporate companies", "Startups", "Business owners"].map(tick).join("")}</ul></div></section>
<section class="sec--tight"><div class="wrap"><div class="card rv split"><div><p class="eyebrow">Part of Amersphere</p><h3>Powered by Amersphere</h3><p>Mobile Repair Hub is part of the Amersphere ecosystem.</p></div><div class="ctas" style="justify-content:flex-start"><a class="btn btn--ghost" href="${PARENT}" target="_blank" rel="noopener">Visit Amersphere ${I.ext}</a><a class="btn btn--ghost" href="${INSTA}" target="_blank" rel="noopener">${I.insta}Instagram</a></div></div></div></section>`,
}));

pages.push(page({
  file: "contact.html", url: "/contact",
  title: "Contact Mobile Repair Hub – Call or WhatsApp | Hyderabad",
  desc: "Call or WhatsApp Mobile Repair Hub on +91 96529 81462 or +91 90634 44782. Repairs, rentals, accessories and corporate enquiries in Hyderabad.",
  crumbs: [["Contact Us", "/contact"]],
  body: phero("Contact Us", "Talk to Mobile Repair Hub.", "Call or WhatsApp us for repairs, rentals, accessories and corporate requirements across Hyderabad.", [["Contact Us", "/contact"]])
  + `<section class="sec--tight" style="padding-top:0"><div class="wrap grid g3 contact-cards">
<div class="card rv"><span class="card__ico">${I.phone}</span><h2 class="h3">Call</h2>${telLinks("big-link")}<p class="muted small" style="margin-top:8px">Phone / WhatsApp</p></div>
<div class="card rv"><span class="card__ico">${I.whatsapp}</span><h2 class="h3">WhatsApp</h2><p>Send device details and photos directly.</p>${ctaWA("Chat on WhatsApp", "btn btn--wa btn--sm")}</div>
<div class="card rv"><span class="card__ico">${I.pin}</span><h2 class="h3">Location</h2><p>Hyderabad, Telangana, India.</p><a class="link" href="${MAPS_LINK}" target="_blank" rel="noopener">Open in Google Maps ${I.ext}</a></div>
</div></section>
<section class="sec--tight" style="padding-top:0"><div class="wrap"><div class="map rv"><iframe src="${MAPS_EMBED}" title="Map of Hyderabad" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div><div class="note rv" style="margin-top:14px">${I.info}<span>Exact store address and visiting hours will be published soon. Please call or WhatsApp before visiting.</span></div></div></section>
<section class="sec sec--white"><div class="wrap split" style="align-items:start"><div class="rv"><p class="eyebrow">Quick links</p><h2>What do you need?</h2><div class="grid" style="margin-top:18px"><a class="btn btn--iris" href="/book-repair">Book a Repair</a><a class="btn btn--ghost" href="/it-equipment-rentals#enquiry">Rent Equipment</a><a class="btn btn--ghost" href="/accessories">Shop Accessories</a><a class="btn btn--ghost" href="/corporate-solutions#quote">Get Corporate Quotation</a><a class="btn btn--ghost" href="/track-repair">Track your repair</a><a class="btn btn--ghost" href="${INSTA}" target="_blank" rel="noopener">${I.insta}Instagram</a></div></div>
<div class="form-card rv" id="feedback"><p class="eyebrow">Customer feedback</p><h3 style="margin:10px 0 14px">Tell us how we did</h3>${feedbackForm()}</div></div></section>`,
}));

pages.push(page({
  file: "book-repair.html", url: "/book-repair", cur: "/book-repair",
  title: "Book a Repair Online – Apple, Samsung & Android | Mobile Repair Hub Hyderabad",
  desc: "Book an iPhone, MacBook, iPad, Apple Watch, AirPods, Samsung or Android repair online. Upload photos, request pickup and a temporary rental phone.",
  crumbs: [["Book a Repair", "/book-repair"]],
  body: phero("Online Repair Booking", "Book a Repair", "Share your device details and a few photos. You'll get a reference number to track your repair.", [["Book a Repair", "/book-repair"]])
  + `<section class="sec--tight picker-sec" style="padding-top:0" aria-labelledby="pk-h"><div class="wrap"><p class="hud-eyebrow"><i></i>Step 1</p><h2 id="pk-h" class="h3" style="margin:6px 0 18px">Pick your device</h2>${picker()}</div></section>
<section class="sec--tight" style="padding-top:0"><div class="wrap split split--form" style="align-items:start"><div class="form-card"><div class="form-card__head"><p class="hud-eyebrow"><i></i>Step 2 · Repair details</p><div class="picked" hidden><span class="picked__ico" aria-hidden="true"></span><span><small>Selected device</small><b class="picked__name"></b></span></div></div>${repairForm()}</div>
<aside class="rv" style="display:grid;gap:14px"><div class="card"><span class="card__ico">${I.truck}</span><h3>Pickup</h3><p>Switch on pickup and add your address in Location.</p></div><div class="card"><span class="card__ico">${I.swap}</span><h3>Rental phone</h3><p>Need a phone during a 3–4 day repair? Request one — subject to availability.</p></div><div class="card"><span class="card__ico">${I.whatsapp}</span><h3>Prefer WhatsApp?</h3><p>Send the details on <a class="link" href="${WA}" target="_blank" rel="noopener" data-wa>WhatsApp</a> or call <a class="link" href="tel:+919652981462">+91 96529 81462</a>.</p></div></aside></div></section>`,
}));

pages.push(page({
  file: "track-repair.html", url: "/track-repair", cur: "/track-repair",
  title: "Track Your Repair – Mobile Repair Hub",
  desc: "Check the status of your repair with your Mobile Repair Hub reference number and mobile number.",
  crumbs: [["Track your repair", "/track-repair"]],
  body: phero("Repair status", "Track your repair", "Enter the reference number you received when booking, and the mobile number you booked with.", [["Track your repair", "/track-repair"]])
  + `<section class="sec--tight" style="padding-top:0"><div class="wrap" style="max-width:760px"><div class="form-card"><form class="form" id="track-form" novalidate>
<div class="row">${fld("t-ref", "Reference number", inp("t-ref", "ref", "text", 'required maxlength="40" autocapitalize="characters" spellcheck="false" placeholder="MRH-R…"'))}${fld("t-mobile", "Mobile number", mobileInp("t-mobile"))}</div>
<div class="form__foot"><p class="form__msg" role="status" aria-live="polite"></p><button class="btn btn--iris" type="submit">Check status ${I.arrow}</button></div></form>
<div class="track-res" id="track-res" hidden></div></div></div></section>`,
}));

page({
  file: "404.html", url: "/404", robots: "noindex",
  title: "Page not found – Mobile Repair Hub", desc: "The page you're looking for isn't here.",
  body: `<section class="sec err-page"><div class="wrap"><p class="eyebrow">404</p><h1>Page not found</h1><p class="lede" style="margin:0 auto 24px">Let's get you back on track.</p><div class="ctas" style="justify-content:center"><a class="btn btn--iris" href="/">Home</a><a class="btn btn--ghost" href="/book-repair">Book a Repair</a></div></div></section>`,
});

/* ---------- static extras ---------- */
fs.cpSync(path.join(ROOT, "src/assets"), path.join(OUT, "assets"), { recursive: true });
fs.copyFileSync(path.join(ROOT, "src/admin.html"), path.join(OUT, "admin.html"));
fs.copyFileSync(path.join(ROOT, "src/assets/img/favicon.svg"), path.join(OUT, "favicon.svg"));
fs.copyFileSync(path.join(ROOT, "src/assets/img/favicon.ico"), path.join(OUT, "favicon.ico"));
fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${HOST}/sitemap.xml\n`);
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => p.robots.startsWith("index")).map((p) => `  <url><loc>${HOST}${p.url}</loc><lastmod>${today}</lastmod><priority>${p.url === "/" ? "1.0" : p.url === "/apple-repairs" ? "0.9" : "0.7"}</priority></url>`).join("\n")}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, "site.webmanifest"), JSON.stringify({ name: "Mobile Repair Hub", short_name: "Repair Hub", start_url: "/", display: "standalone", background_color: "#f2f3f6", theme_color: "#0e1014", icons: [{ src: "/assets/img/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/assets/img/icon-512.png", sizes: "512x512", type: "image/png" }] }, null, 2));
console.log(`built ${pages.length} indexable pages for ${HOST}${GA ? ` with GA4 ${GA}` : " (GA4 off)"}`);
