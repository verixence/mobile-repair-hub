// End-to-end test. BASE=https://… PIN=… node tests/e2e.mjs
import fs from "node:fs";
import sharp from "sharp";
import { webkit, chromium, devices } from "playwright";
// Safety: write tests refuse to run against a non-local (production) deployment unless ALLOW_PROD_WRITES=1 is set explicitly.
{ const __b = String(process.env.BASE || "http://127.0.0.1:4321" || ""); let __h = ""; try { __h = new URL(__b).hostname; } catch {} if (__b && !/^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/.test(__h) && process.env.ALLOW_PROD_WRITES !== "1") { console.error("Refusing to run write tests against " + __b + ". Set ALLOW_PROD_WRITES=1 to override, or run against a local server."); process.exit(2); } }
const BASE = (process.env.BASE || "http://127.0.0.1:4321").replace(/\/$/, "");
const PIN = process.env.PIN || (fs.existsSync("../ADMIN-CREDENTIAL.txt") ? /Admin PIN: (\S+)/.exec(fs.readFileSync("../ADMIN-CREDENTIAL.txt", "utf8"))[1] : "13572468");
const T = "ZZTEST Playwright";
const results = []; const ok = (name, cond, extra = "") => { results.push([cond ? "PASS" : "FAIL", name, extra]); console.log(cond ? "PASS" : "FAIL", name, extra); };
const PAGES = ["/", "/apple-repairs", "/mobile-repairs", "/it-equipment-rentals", "/emergency-phone-rentals", "/scanner-rentals", "/accessories", "/corporate-solutions", "/about", "/contact", "/book-repair", "/track-repair", "/admin", "/nope-404"];
const imgs = [];
for (const [i, c] of [[1, "#5b3df5"], [2, "#0fa97a"]].entries()) { const f = `/tmp/mrh-test-${i}.jpg`; await sharp({ create: { width: 900, height: 700, channels: 3, background: c[1] } }).jpeg().toFile(f); imgs.push(f); }

const wk = await webkit.launch();
const cr = await chromium.launch();
const phone = await wk.newContext({ ...devices["iPhone 14"], viewport: { width: 375, height: 812 } });
const desk = await cr.newContext({ viewport: { width: 1366, height: 900 } });
const refs = {};

async function overflow(ctx, label, width) {
  const p = await ctx.newPage(); const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  for (const u of PAGES) {
    const r = await p.goto(BASE + u, { waitUntil: "load" });
    await p.waitForTimeout(150);
    const info = await p.evaluate((w) => {
      const sw = document.documentElement.scrollWidth;
      const off = []; for (const el of document.querySelectorAll("body *")) { const cs = getComputedStyle(el); if (cs.position === "fixed" || el.closest(".mnav,[hidden],.hp,.skip,.sr-only,.anchor-nav,.tbl-wrap")) continue; const b = el.getBoundingClientRect(); if (!(b.width && b.right > w + 1)) continue; let clipped = false; for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (/(hidden|clip)/.test(s.overflowX) && a.getBoundingClientRect().right <= w + 1) { clipped = true; break; } } if (!clipped) off.push(el.tagName + "." + el.className); }
      const skip = document.querySelector(".skip"); const sl = skip ? getComputedStyle(skip).left : "";
      return { sw, off: off.slice(0, 3), skipLeft: sl };
    }, width);
    ok(`${label} ${u} status`, r.status() === (u === "/nope-404" ? 404 : 200), String(r.status()));
    ok(`${label} ${u} no horizontal overflow`, info.sw <= width && info.off.length === 0, JSON.stringify(info));
  }
  ok(`${label} no JS errors`, errs.length === 0, errs.join(" | "));
  await p.close();
}
await overflow(phone, "iPhone375", 375);
await overflow(desk, "Desktop", 1366);

// mobile menu on iPhone
{ const p = await phone.newPage(); await p.goto(BASE + "/"); await p.click(".burger"); await p.waitForTimeout(350);
  const n = await p.locator("#mnav li a").count(); const vis = await p.locator("#mnav").isVisible();
  ok("Mobile menu opens with all nav links", vis && n >= 10, `links=${n}`); await p.close(); }

async function submitted(p, kind) { const r = await p.locator(`#done-${kind} [data-ref]`).textContent({ timeout: 30000 }); return r.trim(); }

// 1) Repair booking with photos (iPhone WebKit)
{ const p = await phone.newPage(); await p.goto(BASE + "/book-repair?brand=Apple");
  await p.fill("#r-name", T); await p.fill("#r-mobile", "9000000001"); await p.fill("#r-email", "zztest@example.com");
  await p.fill("#r-model", "iPhone 13"); await p.selectOption("#r-type", "Battery replacement");
  await p.fill("#r-desc", "Automated test – battery drains fast. Please ignore."); 
  await p.setInputFiles('input[type=file][name=photos]', imgs); await p.waitForFunction(() => document.querySelectorAll("[data-thumbs] img").length === 2, null, { timeout: 15000 });
  await p.click('label.toggle:has(input[name=pickup])'); await p.click('label.toggle:has(input[name=rentalPhone])');
  await p.fill("#r-loc", "Test area, Hyderabad");
  await p.click('form[data-form=repair] button[type=submit]');
  refs.repair = await submitted(p, "repair"); ok("Repair booking (with 2 photos, pickup + rental phone) submitted", /^MRH-R\d{6}-[A-Z0-9]{5}$/.test(refs.repair), refs.repair);
  const wa = await p.locator("#done-repair a.btn--wa").getAttribute("href"); ok("Repair WhatsApp handoff link", wa.startsWith("https://wa.me/919652981462?text=") && wa.includes(encodeURIComponent(refs.repair)));
  await p.close(); }

// 2) Rental enquiry (desktop) + scanner rental (iPhone)
{ const p = await desk.newPage(); await p.goto(BASE + "/it-equipment-rentals");
  await p.fill("#e-org", T); await p.fill("#e-contact", "Tester"); await p.fill("#e-mobile", "9000000002"); await p.fill("#e-email", "zztest@example.com");
  await p.fill("#e-equip", "5 laptops (test)"); await p.fill("#e-qty", "5"); await p.selectOption("#e-plan", "Weekly rental");
  await p.fill("#e-start", "2026-12-20"); await p.fill("#e-end", "2026-12-27"); await p.fill("#e-loc", "Test office"); await p.fill("#e-add", "Automated test");
  await p.click('form[data-form=rental] button[type=submit]'); refs.rental = await submitted(p, "rental"); ok("IT equipment rental enquiry submitted", /^MRH-E/.test(refs.rental), refs.rental); await p.close(); }
{ const p = await phone.newPage(); await p.goto(BASE + "/scanner-rentals");
  await p.fill("#e-org", T); await p.fill("#e-mobile", "9000000002"); await p.click('form[data-form=rental] button[type=submit]');
  refs.scanner = await submitted(p, "rental"); ok("Scanner rental enquiry submitted (iPhone)", /^MRH-E/.test(refs.scanner), refs.scanner); await p.close(); }

// 3) Corporate (desktop)
{ const p = await desk.newPage(); await p.goto(BASE + "/corporate-solutions#quote");
  await p.fill("#b-co", T); await p.fill("#b-cp", "Tester"); await p.fill("#b-mobile", "9000000003"); await p.fill("#b-email", "zztest@example.com");
  await p.check('input[value="Bulk laptop rentals"]'); await p.check('input[value="Corporate device repair"]'); await p.fill("#b-det", "Automated test");
  await p.click('form[data-form=corporate] button[type=submit]'); refs.corporate = await submitted(p, "corporate"); ok("Corporate requirement submitted", /^MRH-B/.test(refs.corporate), refs.corporate); await p.close(); }

// 4) Accessories enquiry (iPhone)
{ const p = await phone.newPage(); await p.goto(BASE + "/accessories");
  await p.fill("#cat-q", "power"); await p.waitForTimeout(200); await p.click('[data-add="Power banks"]');
  await p.fill("#cat-q", ""); await p.click('.seg button[data-g="Laptop & computer accessories"]'); await p.click('[data-add="SSDs"]'); await p.click('[data-add="SSDs"]');
  const n = await p.locator("#cart-list li").count(); ok("Catalogue search/filter + enquiry list", n === 2, `items=${n}`);
  await p.fill("#s-name", T); await p.fill("#s-mobile", "9000000004"); await p.fill("#s-notes", "Automated test");
  await p.click('form[data-form=sales] button[type=submit]'); refs.sales = await submitted(p, "sales"); ok("Accessories sales enquiry submitted", /^MRH-S/.test(refs.sales), refs.sales); await p.close(); }

// 5) Feedback (desktop)
{ const p = await desk.newPage(); await p.goto(BASE + "/contact");
  await p.fill("#f-name", T); await p.fill("#f-mobile", "9000000005"); await p.selectOption("#f-rating", "5"); await p.fill("#f-msg", "Automated test feedback");
  await p.click('form[data-form=feedback] button[type=submit]'); refs.feedback = await submitted(p, "feedback"); ok("Feedback submitted", /^MRH-F/.test(refs.feedback), refs.feedback);
  ok("Map embed present", (await p.locator(".map iframe").count()) === 1); await p.close(); }

// 6) Validation: bad mobile rejected client + server
{ const r = await desk.request.post(BASE + "/api/submit/repair", { data: { name: T, mobile: "12345", model: "x", description: "x" } }); ok("Server rejects invalid mobile", r.status() === 400, String(r.status())); }

// 7) Unauthenticated API calls rejected
{ const anon = await cr.newContext();
  for (const [m, u] of [["get", "/api/admin/c/repairs"], ["get", "/api/admin/overview"], ["get", "/api/admin/schema"], ["get", "/api/admin/export/customers"], ["get", "/api/admin/photo?p=mrh/uploads/MRH-R000000-AAAAA/x.jpg"], ["patch", `/api/admin/c/repairs/${refs.repair}`], ["delete", `/api/admin/c/repairs/${refs.repair}`], ["post", "/api/admin/c/accessories"]]) {
    const r = await anon.request[m](BASE + u, m === "get" ? {} : { data: { status: "delivered" } }); ok(`Unauthenticated ${m.toUpperCase()} ${u.split("?")[0]} → 401`, r.status() === 401, String(r.status()));
  }
  const forged = await anon.request.get(BASE + "/api/admin/c/repairs", { headers: { cookie: "mrh_admin=eyJ2IjoxLCJleHAiOjk5OTk5OTk5OTk5OTl9.forged" } }); ok("Forged session cookie rejected", forged.status() === 401, String(forged.status()));
  await anon.close(); }

// 8) Admin: wrong PIN, then login, update status (desktop)
const ap = await desk.newPage();
await ap.goto(BASE + "/admin"); await ap.waitForSelector("#login:not([hidden])");
await ap.fill("#pin", "00000000"); await ap.click("#login-form button[type=submit]");
await ap.waitForFunction(() => document.querySelector("#login-msg").textContent.length > 0);
{ const m = await ap.locator("#login-msg").textContent(); const hid = await ap.locator("#app").isHidden(); ok("Wrong PIN rejected", m.includes("Wrong PIN") && hid, `${m} hidden=${hid}`); }
await ap.fill("#pin", PIN); await ap.click("#login-form button[type=submit]");
await ap.waitForSelector("#app:not([hidden])", { timeout: 20000 }); ok("Admin login with correct PIN", true);
const ck = (await desk.cookies()).find((c) => c.name === "mrh_admin"); ok("Session cookie is httpOnly + SameSite=Strict" + (BASE.startsWith("https") ? " + Secure" : ""), ck && ck.httpOnly && ck.sameSite === "Strict" && (!BASE.startsWith("https") || ck.secure));
await ap.waitForSelector(".kpi-card"); ok("Overview renders", (await ap.locator(".kpi-card").count()) >= 6);
await ap.goto(BASE + "/admin#repairs"); await ap.waitForSelector(`tr[data-id="${refs.repair}"]`, { timeout: 20000 });
await ap.click(`tr[data-id="${refs.repair}"]`); await ap.waitForSelector("#drawer:not([hidden]) #rec-form");
await ap.waitForFunction(() => { const im = document.querySelectorAll(".photos img"); return im.length === 2 && [...im].every((i) => i.complete && i.naturalWidth > 0); }, null, { timeout: 20000 }).then(() => ok("Admin shows both uploaded photos (private blob proxy)", true)).catch(() => ok("Admin shows both uploaded photos (private blob proxy)", false));
const pickupOn = await ap.locator('#rec-form input[name=pickup]').isChecked(); const rentOn = await ap.locator('#rec-form input[name=rentalPhone]').isChecked(); ok("Pickup + rental phone toggles stored", pickupOn && rentOn);
await ap.click("#rec-form [name=technician]").catch(() => {});
await ap.selectOption("#f-status", "in_repair"); await ap.fill("#f-publicNote", "Battery part fitted; testing now."); await ap.fill("#f-quoteAmount", "TEST"); await ap.selectOption("#f-quoteStatus", "Sent");
await ap.click("#rec-form button[type=submit]"); await ap.waitForSelector("#drawer[hidden]", { state: "attached" });
await ap.waitForSelector(`tr[data-id="${refs.repair}"] .pill:has-text("Repair in progress")`, { timeout: 15000 }).then(() => ok("Admin status update saved", true)).catch(() => ok("Admin status update saved", false));
for (const [col, ref] of [["rentals", refs.rental], ["corporate", refs.corporate], ["sales", refs.sales], ["feedback", refs.feedback]]) {
  const r = await ap.request.get(`${BASE}/api/admin/c/${col}`); const items = (await r.json()).items; ok(`Admin ${col} contains test record`, items.some((x) => x.id === ref), ref);
}
{ const r = await ap.request.get(`${BASE}/api/admin/c/customers`); const items = (await r.json()).items; ok("Customer database auto-populated", items.filter((x) => x.name === T).length >= 4, String(items.filter((x) => x.name === T).length)); }
{ const r = await ap.request.get(`${BASE}/api/admin/export/repairs`); ok("CSV export works when signed in", r.status() === 200 && (await r.text()).includes(refs.repair)); }

// 9) Tracking (iPhone)
{ const p = await phone.newPage(); await p.goto(BASE + "/track-repair");
  await p.fill("#t-ref", refs.repair.toLowerCase()); await p.fill("#t-mobile", "+91 90000 00001"); await p.click("#track-form button[type=submit]");
  await p.waitForSelector("#track-res:not([hidden]) [data-status]", { timeout: 15000 });
  const st = await p.locator("[data-status]").textContent(); const note = await p.locator("#track-res").textContent();
  ok("Tracking shows admin status by ref + mobile", st.includes("Repair in progress") && note.includes("Battery part fitted"), st);
  await p.fill("#t-mobile", "9000000009"); await p.click("#track-form button[type=submit]"); await p.waitForTimeout(1500);
  const err = await p.locator("#track-form .form__msg").textContent(); ok("Tracking rejects wrong mobile", err.includes("couldn't find") && await p.locator("#track-res").isHidden(), err);
  await p.close(); }

// 10) Cleanup: delete every test record + photos
const photoPaths = ((await (await ap.request.get(`${BASE}/api/admin/c/repairs`)).json()).items.find((x) => x.id === refs.repair) || { photos: [] }).photos.map((x) => x.pathname);
let deleted = 0;
for (const col of ["repairs", "rentals", "corporate", "sales", "feedback", "customers"]) {
  const items = (await (await ap.request.get(`${BASE}/api/admin/c/${col}`)).json()).items;
  for (const it of items.filter((x) => [x.name, x.orgName, x.company].includes(T))) { const r = await ap.request.delete(`${BASE}/api/admin/c/${col}/${encodeURIComponent(it.id)}`); if (r.ok()) deleted++; }
}
let left = 0;
for (const col of ["repairs", "rentals", "corporate", "sales", "feedback", "customers"]) { const items = (await (await ap.request.get(`${BASE}/api/admin/c/${col}`)).json()).items; left += items.filter((x) => JSON.stringify(x).includes("ZZTEST")).length; }
ok("All test records deleted", left === 0 && deleted >= 10, `deleted=${deleted} left=${left}`);
for (const pth of photoPaths) { const r = await ap.request.get(`${BASE}/api/admin/photo?p=${encodeURIComponent(pth)}`); ok(`Uploaded photo removed (${pth.split("/").pop()})`, r.status() === 404, String(r.status())); }
{ const r = await ap.request.post(`${BASE}/api/track`, { data: { ref: refs.repair, mobile: "9000000001" } }); ok("Deleted repair no longer trackable", r.status() === 404); }
await ap.click("#logout"); await ap.waitForSelector("#login:not([hidden])"); { const r = await ap.request.get(`${BASE}/api/admin/c/repairs`); ok("Logout ends session", r.status() === 401); }

// 11) SPA navigation: no hard reload, head/nav synced, forms rebound, picker prefill
for (const [ctx, label] of [[desk, "Desktop"], [phone, "iPhone"]]) {
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(BASE + "/"); await p.waitForTimeout(2500); await p.evaluate(() => (window.__mark = 1));
  if (label === "iPhone") { await p.click(".burger"); await p.waitForTimeout(500); await p.click('#mnav a[href="/contact"]'); } else await p.click('#hdr .nav a[href="/contact"]');
  await p.waitForFunction(() => location.pathname === "/contact" && document.querySelector("main#main").dataset.page === "contact", null, { timeout: 10000 }); await p.waitForTimeout(1500);
  const st = await p.evaluate(() => ({ mark: window.__mark, canon: document.querySelector("link[rel=canonical]").href, t: document.title }));
  ok(`${label} SPA nav without reload`, st.mark === 1 && st.canon.endsWith("/contact") && st.t.startsWith("Contact"), JSON.stringify(st));
  await p.click('form[data-form="feedback"] button[type=submit]'); await p.waitForTimeout(400);
  ok(`${label} form handler bound after SPA nav`, (await p.locator('form[data-form="feedback"] .form__msg').textContent()).includes("Please fill in"));
  await p.goBack(); await p.waitForFunction(() => document.querySelector("main#main").dataset.page === "home", null, { timeout: 10000 }); await p.waitForTimeout(1500);
  await p.locator('[data-pick][data-id="ipad"]').scrollIntoViewIfNeeded(); await p.waitForTimeout(700); await p.click('[data-pick][data-id="ipad"]', { force: true });
  await p.waitForFunction(() => location.pathname === "/book-repair", null, { timeout: 10000 }); await p.waitForTimeout(1500);
  const v = await p.evaluate(() => [document.querySelector("[name=brand]").value, document.querySelector("[name=model]").value, window.__mark]);
  ok(`${label} device picker → booking form prefill (SPA)`, v[0] === "Apple" && v[1] === "iPad" && v[2] === 1, JSON.stringify(v));
  ok(`${label} SPA no JS errors`, errs.length === 0, errs.join(" | "));
  await p.close();
}
fs.writeFileSync("/tmp/mrh-e2e-refs.json", JSON.stringify({ refs, photoPaths }, null, 2));
await wk.close(); await cr.close();
const fails = results.filter((r) => r[0] === "FAIL");
console.log(`\n${results.length - fails.length}/${results.length} passed`);
if (fails.length) { console.log("FAILURES:\n" + fails.map((f) => ` - ${f[1]} ${f[2]}`).join("\n")); process.exit(1); }
