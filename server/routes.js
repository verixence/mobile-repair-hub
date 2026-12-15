import { COLLECTIONS, REPAIR_STATUSES, BRANDS, PROBLEMS } from "./schema.js";
import { store } from "./store.js";
import {
  HttpError, send, readBody, verifyPin, hasSession, setSession, clearSession, sameOrigin,
  cleanText, digits, validMobile, validEmail, newRef, nowIso, MAX_FAILS, LOCK_MS,
} from "./lib.js";

const STATUS_LABEL = Object.fromEntries(REPAIR_STATUSES);
const MAX_PHOTOS = 4;
const MAX_PHOTO_BYTES = 1.6 * 1024 * 1024;

function requireAdmin(req) { if (!hasSession(req)) throw new HttpError(401, "Not signed in"); }
function requireMethod(req, ...m) { if (!m.includes(req.method)) throw new HttpError(405, "Method not allowed"); }
function requireOrigin(req) { if (!sameOrigin(req)) throw new HttpError(403, "Forbidden"); }

async function upsertCustomer(s, { name, mobile, email, type, location, source }) {
  const list = await s.read("customers");
  const key = digits(mobile);
  const now = nowIso();
  let c = list.find((x) => digits(x.mobile) === key);
  if (!c) {
    c = { id: newRef("C"), name, mobile, email: email || "", type: type || "Individual", location: location || "", sources: source, notes: "", createdAt: now, updatedAt: now, lastSeen: now, autoCreated: true };
    list.unshift(c);
  } else {
    c.name = c.name || name; c.email = c.email || email || ""; c.location = c.location || location || "";
    c.sources = [c.sources, source].filter(Boolean).join(", ").slice(-1500); c.lastSeen = now; c.updatedAt = now;
  }
  await s.write("customers", list);
}

function decodePhotos(arr) {
  if (!Array.isArray(arr)) return [];
  if (arr.length > MAX_PHOTOS) throw new HttpError(400, `Up to ${MAX_PHOTOS} photos`);
  return arr.map((p) => {
    const m = /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(p && p.data || ""));
    if (!m) throw new HttpError(400, "Photos must be JPEG, PNG or WebP");
    const buf = Buffer.from(m[3], "base64");
    if (buf.length > MAX_PHOTO_BYTES) throw new HttpError(400, "A photo is too large");
    const jpeg = buf[0] === 0xff && buf[1] === 0xd8; const png = buf[0] === 0x89 && buf[1] === 0x50; const webp = buf.slice(8, 12).toString() === "WEBP";
    if (!(jpeg || png || webp)) throw new HttpError(400, "Invalid image");
    return { buf, type: m[1], ext: m[2] === "jpeg" ? "jpg" : m[2], name: cleanText(p.name, 120) };
  });
}

const PUBLIC_FORMS = {
  repair: {
    col: "repairs", letter: "R",
    build(b) {
      const r = {
        name: cleanText(b.name, 120), mobile: cleanText(b.mobile, 20), email: cleanText(b.email, 200),
        brand: BRANDS.includes(b.brand) ? b.brand : "Other", model: cleanText(b.model, 120),
        problemType: PROBLEMS.includes(b.problemType) ? b.problemType : "Other",
        description: cleanText(b.description, 3000), pickup: b.pickup === true || b.pickup === "yes",
        rentalPhone: b.rentalPhone === true || b.rentalPhone === "yes",
        preferredDate: cleanText(b.preferredDate, 10), location: cleanText(b.location, 300),
        status: "received", technician: "", diagnosis: "", quoteAmount: "", quoteStatus: "Not sent", estimatedReady: "",
        rentalPhoneIssued: "", publicNote: "", internalNotes: "",
      };
      if (!r.name || !r.model || !r.description) throw new HttpError(400, "Please fill in your name, device model and problem description");
      return r;
    },
    customer: (r) => ({ name: r.name, mobile: r.mobile, email: r.email, location: r.location, source: "Repair" }),
  },
  rental: {
    col: "rentals", letter: "E",
    build(b) {
      const r = {
        orgName: cleanText(b.orgName, 160), contactPerson: cleanText(b.contactPerson, 120), mobile: cleanText(b.mobile, 20), email: cleanText(b.email, 200),
        equipment: cleanText(b.equipment, 1500), quantity: cleanText(b.quantity, 60), startDate: cleanText(b.startDate, 10), endDate: cleanText(b.endDate, 10),
        deliveryLocation: cleanText(b.deliveryLocation, 300), additional: cleanText(b.additional, 3000), rentalPlan: cleanText(b.rentalPlan, 60),
        status: "New enquiry", quoteAmount: "", assignedItems: "", returnDate: "", depositAmount: "", depositStatus: "Not collected", internalNotes: "",
      };
      if (!r.orgName || !r.equipment) throw new HttpError(400, "Please fill in your name and the equipment you need");
      if (r.rentalPlan) r.additional = `[Plan: ${r.rentalPlan}] ${r.additional}`.trim();
      return r;
    },
    customer: (r) => ({ name: r.orgName, mobile: r.mobile, email: r.email, location: r.deliveryLocation, type: r.contactPerson ? "Company" : "Individual", source: "Rental" }),
  },
  corporate: {
    col: "corporate", letter: "B",
    build(b) {
      const reqs = Array.isArray(b.requirements) ? b.requirements.map((x) => cleanText(x, 80)).slice(0, 12).join(", ") : cleanText(b.requirements, 800);
      const r = {
        company: cleanText(b.company, 160), contactPerson: cleanText(b.contactPerson, 120), mobile: cleanText(b.mobile, 20), email: cleanText(b.email, 200),
        requirements: reqs, quantity: cleanText(b.quantity, 80), timeline: cleanText(b.timeline, 120), details: cleanText(b.details, 3000),
        status: "New", internalNotes: "",
      };
      if (!r.company || !r.contactPerson) throw new HttpError(400, "Please fill in the company and contact person");
      return r;
    },
    customer: (r) => ({ name: r.company, mobile: r.mobile, email: r.email, type: "Company", source: "Corporate" }),
  },
  sales: {
    col: "sales", letter: "S",
    build(b) {
      const items = Array.isArray(b.items) ? b.items.map((x) => `${cleanText(x.name, 120)} × ${Math.max(1, Math.min(999, parseInt(x.qty, 10) || 1))}`).slice(0, 40).join("\n") : cleanText(b.items, 2000);
      const r = { name: cleanText(b.name, 120), mobile: cleanText(b.mobile, 20), email: cleanText(b.email, 200), items, notes: cleanText(b.notes, 2000), status: "New", quoteAmount: "", internalNotes: "" };
      if (!r.name || !r.items) throw new HttpError(400, "Please add at least one item and your name");
      return r;
    },
    customer: (r) => ({ name: r.name, mobile: r.mobile, email: r.email, source: "Accessories" }),
  },
  feedback: {
    col: "feedback", letter: "F", mobileOptional: true,
    build(b) {
      const rating = parseInt(b.rating, 10);
      const r = { name: cleanText(b.name, 120), mobile: cleanText(b.mobile, 20), linkedRef: cleanText(b.linkedRef, 40).toUpperCase(), rating: rating >= 1 && rating <= 5 ? rating : "", message: cleanText(b.message, 3000), status: "New", internalNotes: "" };
      if (!r.name || !r.message) throw new HttpError(400, "Please add your name and feedback");
      return r;
    },
  },
};

async function submit(req, res, kind) {
  requireMethod(req, "POST"); requireOrigin(req);
  const def = PUBLIC_FORMS[kind];
  if (!def) throw new HttpError(404, "Not found");
  const b = await readBody(req);
  if (b.website) return send(res, 200, { ok: true, ref: newRef(def.letter) }); // honeypot
  const rec = def.build(b);
  if (!(def.mobileOptional && !rec.mobile) && !validMobile(rec.mobile)) throw new HttpError(400, "Please enter a valid 10-digit Indian mobile number");
  if (!validEmail(rec.email)) throw new HttpError(400, "Please enter a valid email address");
  const s = await store();
  const ref = newRef(def.letter);
  const now = nowIso();
  rec.id = ref; rec.createdAt = now; rec.updatedAt = now; rec.source = "website";
  if (kind === "repair") {
    const photos = decodePhotos(b.photos);
    rec.photos = [];
    for (let i = 0; i < photos.length; i++) {
      const p = photos[i];
      const saved = await s.putFile(`uploads/${ref}/photo-${i + 1}.${p.ext}`, p.buf, p.type);
      rec.photos.push({ pathname: saved.pathname, url: saved.url, type: p.type, size: p.buf.length, name: p.name });
    }
    rec.history = [{ at: now, status: "received", by: "website" }];
  }
  const list = await s.read(def.col);
  list.unshift(rec);
  await s.write(def.col, list);
  if (def.customer && rec.mobile) await upsertCustomer(s, def.customer(rec));
  send(res, 201, { ok: true, ref });
}

async function track(req, res) {
  requireMethod(req, "POST"); requireOrigin(req);
  const b = await readBody(req);
  const ref = cleanText(b.ref, 40).toUpperCase().replace(/\s+/g, "");
  const mob = digits(b.mobile);
  const fail = () => send(res, 404, { error: "We couldn't find a repair with that reference and mobile number." });
  if (!ref || mob.length !== 10) return fail();
  const list = await (await store()).read("repairs");
  const r = list.find((x) => x.id === ref);
  if (!r || digits(r.mobile) !== mob) return fail();
  const order = REPAIR_STATUSES.map((s) => s[0]);
  send(res, 200, {
    ref: r.id, device: [r.brand, r.model].filter(Boolean).join(" "), problemType: r.problemType,
    status: r.status, statusLabel: STATUS_LABEL[r.status] || r.status, step: order.indexOf(r.status), steps: REPAIR_STATUSES.filter((s) => s[0] !== "cancelled").map((s) => s[1]),
    publicNote: r.publicNote || "", estimatedReady: r.estimatedReady || "", quoteAmount: r.quoteStatus === "Sent" || r.quoteStatus === "Approved" ? r.quoteAmount || "" : "",
    pickup: !!r.pickup, rentalPhone: !!r.rentalPhone, createdAt: r.createdAt, updatedAt: r.updatedAt,
  });
}

async function catalog(req, res) {
  requireMethod(req, "GET");
  let list;
  try { list = await (await store()).read("accessories", { cache: true }); }
  catch (err) {
    console.error("[api/catalog] storage unavailable, serving built-in default (empty catalogue):", err?.name || "", err?.message || err);
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=30"); res.setHeader("CDN-Cache-Control", "public, s-maxage=30");
    return send(res, 200, { items: [], degraded: true }, "public, max-age=0, s-maxage=30");
  }
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=86400");
  res.setHeader("CDN-Cache-Control", "public, s-maxage=60, stale-while-revalidate=86400");
  send(res, 200, { items: list.filter((x) => x.visible !== false).map(({ id, name, group, description, price, stock }) => ({ id, name, group, description, price, inStock: stock === "" || stock === undefined ? null : Number(stock) > 0 })) }, "public, max-age=0, s-maxage=60, stale-while-revalidate=86400");
}

let AUTH_META = { fails: 0, lockedUntil: 0 };
async function login(req, res) {
  requireMethod(req, "POST"); requireOrigin(req);
  const b = await readBody(req);
  const s = await store();
  // Lockout counters in memory per function instance (best-effort); no Blob reads/writes. Trade-off: resets on cold start, not shared across instances.
  if (AUTH_META.lockedUntil > Date.now()) return send(res, 429, { error: "Too many wrong attempts. Try again in a few minutes." });
  if (!verifyPin(b.pin)) {
    const fails = (AUTH_META.fails || 0) + 1;
    AUTH_META = fails >= MAX_FAILS ? { fails: 0, lockedUntil: Date.now() + LOCK_MS } : { fails, lockedUntil: 0 };
    await new Promise((ok) => setTimeout(ok, Math.min(4000, 300 * 2 ** Math.max(0, fails - 2))));
    return send(res, 401, { error: "Wrong PIN" });
  }
  AUTH_META = { fails: 0, lockedUntil: 0 };
  setSession(res);
  send(res, 200, { ok: true });
}

function sanitizeFields(col, body, existing) {
  const def = COLLECTIONS[col];
  const out = {};
  for (const fld of def.fields) {
    if (fld.readonly || !(fld.key in body)) continue;
    let v = body[fld.key];
    if (fld.type === "bool") v = v === true || v === "true" || v === "on";
    else if (fld.type === "number") v = v === "" || v === null ? "" : Number.isFinite(Number(v)) ? Number(v) : "";
    else if (fld.type === "select") { const allowed = fld.options.map((o) => o[0]); v = allowed.includes(v) ? v : existing ? existing[fld.key] : allowed[0]; }
    else v = cleanText(v, fld.type === "textarea" ? 5000 : 400);
    out[fld.key] = v;
  }
  return out;
}

async function adminCollection(req, res, col, id) {
  const def = COLLECTIONS[col];
  if (!def) throw new HttpError(404, "Unknown collection");
  const s = await store();
  const list = await s.read(col);
  if (req.method === "GET") return send(res, 200, { items: list });
  requireOrigin(req);
  if (req.method === "POST" && !id) {
    const b = await readBody(req);
    const rec = sanitizeFields(col, b);
    for (const fld of def.fields) if (fld.required && !rec[fld.key]) throw new HttpError(400, `${fld.label} is required`);
    const now = nowIso();
    rec.id = newRef(def.prefix); rec.createdAt = now; rec.updatedAt = now; rec.source = "admin";
    if (col === "repairs") { rec.status = rec.status || "received"; rec.photos = []; rec.history = [{ at: now, status: rec.status, by: "admin" }]; }
    list.unshift(rec);
    await s.write(col, list);
    return send(res, 201, { item: rec });
  }
  const idx = list.findIndex((x) => x.id === id);
  if (idx === -1) throw new HttpError(404, "Record not found");
  if (req.method === "PATCH") {
    const b = await readBody(req);
    const prev = list[idx];
    const upd = sanitizeFields(col, b, prev);
    const next = { ...prev, ...upd, updatedAt: nowIso() };
    if (col === "repairs" && upd.status && upd.status !== prev.status) next.history = [...(prev.history || []), { at: next.updatedAt, status: upd.status, by: "admin" }];
    list[idx] = next;
    await s.write(col, list);
    return send(res, 200, { item: next });
  }
  if (req.method === "DELETE") {
    const [gone] = list.splice(idx, 1);
    if (gone.photos && gone.photos.length) await s.delFiles(gone.photos.map((p) => p.url));
    await s.write(col, list);
    return send(res, 200, { ok: true, deleted: gone.id, photosDeleted: (gone.photos || []).length });
  }
  throw new HttpError(405, "Method not allowed");
}

async function overview(req, res) {
  const s = await store();
  const [repairs, rentals, corporate, sales, feedback, invoices, accessories, equipment, customers] = await Promise.all(
    ["repairs", "rentals", "corporate", "sales", "feedback", "invoices", "accessories", "equipment", "customers"].map((c) => s.read(c)));
  const today = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  const in3 = new Date(Date.now() + (5.5 * 3600 + 3 * 86400) * 1000).toISOString().slice(0, 10);
  const byStatus = {}; for (const r of repairs) byStatus[r.status] = (byStatus[r.status] || 0) + 1;
  const outstanding = invoices.filter((i) => i.status !== "Paid" && i.status !== "Refunded").reduce((a, i) => a + (Number(i.amount) || 0) - (Number(i.paid) || 0), 0);
  send(res, 200, {
    counts: { repairs: repairs.length, rentals: rentals.length, corporate: corporate.length, sales: sales.length, feedback: feedback.length, invoices: invoices.length, customers: customers.length },
    activeRepairs: repairs.filter((r) => !["delivered", "cancelled"].includes(r.status)).length,
    repairsByStatus: REPAIR_STATUSES.map(([k, l]) => ({ key: k, label: l, count: byStatus[k] || 0 })),
    rentalPhoneRequests: repairs.filter((r) => r.rentalPhone && !["delivered", "cancelled"].includes(r.status)).length,
    pickupRequests: repairs.filter((r) => r.pickup && r.status === "received").length,
    returnsDue: rentals.filter((r) => r.status === "Out on rent" && r.endDate && r.endDate <= in3).map((r) => ({ id: r.id, orgName: r.orgName, endDate: r.endDate, overdue: r.endDate < today })),
    newEnquiries: rentals.filter((r) => r.status === "New enquiry").length + corporate.filter((r) => r.status === "New").length + sales.filter((r) => r.status === "New").length,
    newFeedback: feedback.filter((r) => r.status === "New").length,
    lowStock: accessories.filter((a) => a.stock !== "" && a.stock !== undefined && Number(a.stock) <= 2).map((a) => ({ id: a.id, name: a.name, stock: a.stock })),
    equipmentAvailable: equipment.reduce((a, e) => a + (Number(e.availableQty) || 0), 0),
    outstanding,
    recentRepairs: repairs.slice(0, 6).map((r) => ({ id: r.id, name: r.name, device: `${r.brand} ${r.model}`, status: STATUS_LABEL[r.status] || r.status, createdAt: r.createdAt })),
  });
}

async function photo(req, res) {
  const p = String((req.query && req.query.p) || "");
  if (!/^mrh\/uploads\/MRH-R\d{6}-[A-Z0-9]{5}\/[\w.-]+$/.test(p)) throw new HttpError(400, "Bad path");
  const f = await (await store()).getFile(p);
  if (!f) throw new HttpError(404, "Not found");
  res.statusCode = 200;
  res.setHeader("Content-Type", /^image\//.test(f.type) ? f.type : "application/octet-stream");
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(f.body);
}

function csv(rows, fields) {
  const esc = (v) => { const t = v === undefined || v === null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v); const safe = /^[=+\-@]/.test(t) ? `'${t}` : t; return `"${safe.replace(/"/g, '""')}"`; };
  const keys = ["id", ...fields.filter((f) => f.type !== "photos" && f.type !== "history").map((f) => f.key), "createdAt", "updatedAt"];
  return [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\r\n");
}

async function exportCsv(req, res, col) {
  const def = COLLECTIONS[col];
  if (!def) throw new HttpError(404, "Unknown collection");
  const list = await (await store()).read(col);
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${col}-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.setHeader("Cache-Control", "no-store");
  res.end("\uFEFF" + csv(list, def.fields));
}

export async function route(req, res, parts) {
  const [a, b, c, d] = parts;
  if (a === "submit" && b) return submit(req, res, b);
  if (a === "track") return track(req, res);
  if (a === "catalog") return catalog(req, res);
  if (a === "health") return send(res, 200, { ok: true });
  if (a === "auth" && b === "login") return login(req, res);
  if (a === "auth" && b === "logout") { requireMethod(req, "POST"); clearSession(res); return send(res, 200, { ok: true }); }
  if (a === "auth" && b === "session") return send(res, 200, { authenticated: hasSession(req) });
  if (a === "admin") {
    requireAdmin(req);
    if (b === "schema") return send(res, 200, { collections: COLLECTIONS, repairStatuses: REPAIR_STATUSES });
    if (b === "overview") return overview(req, res);
    if (b === "photo") return photo(req, res);
    if (b === "export" && c) return exportCsv(req, res, c);
    if (b === "c" && c) return adminCollection(req, res, c, d);
  }
  throw new HttpError(404, "Not found");
}

export async function handle(req, res, parts) {
  try { await route(req, res, parts); }
  catch (err) {
    if (err instanceof HttpError) return send(res, err.status, { error: err.message });
    if (err && err.message === "NO_STORAGE") return send(res, 503, { error: "Storage is not configured" });
    console.error("api error", err && err.stack ? err.stack : err);
    send(res, 500, { error: "Something went wrong. Please try again or WhatsApp us." });
  }
}
