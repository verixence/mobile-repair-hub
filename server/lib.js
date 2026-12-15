import crypto from "node:crypto";

export const COOKIE = "mrh_admin";
const SESSION_MS = 10 * 60 * 60 * 1000;
export const MAX_FAILS = 5;
export const LOCK_MS = 10 * 60 * 1000;

export class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }

export function send(res, status, body, cache) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cache || "no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  res.end(JSON.stringify(body));
}

export async function readBody(req) {
  const b = req.body;
  if (b && typeof b === "object" && !Buffer.isBuffer(b)) return b;
  let text = "";
  if (typeof b === "string") text = b;
  else if (Buffer.isBuffer(b)) text = b.toString("utf8");
  else {
    const chunks = []; let size = 0;
    for await (const c of req) { size += c.length; if (size > 4.4 * 1024 * 1024) throw new HttpError(413, "Request too large"); chunks.push(c); }
    text = Buffer.concat(chunks).toString("utf8");
  }
  if (!text) return {};
  try { return JSON.parse(text); } catch { throw new HttpError(400, "Invalid JSON"); }
}

export function safeEqual(a, b) {
  const x = Buffer.from(String(a)); const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function hashPin(pin, saltHex) {
  return crypto.scryptSync(String(pin), Buffer.from(saltHex, "hex"), 32, { N: 16384, r: 8, p: 1 }).toString("hex");
}

export function verifyPin(pin) {
  const salt = process.env.ADMIN_PIN_SALT; const hash = process.env.ADMIN_PIN_HASH;
  if (!salt || !hash) throw new HttpError(503, "Admin login is not configured");
  if (typeof pin !== "string" || pin.length < 4 || pin.length > 64) return false;
  return safeEqual(hashPin(pin, salt), hash);
}

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new HttpError(503, "Admin login is not configured");
  return s;
}

export function signSession() {
  const payload = Buffer.from(JSON.stringify({ v: 1, exp: Date.now() + SESSION_MS, n: crypto.randomBytes(8).toString("hex") })).toString("base64url");
  const sig = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function cookies(req) {
  const out = {};
  String(req.headers.cookie || "").split(";").forEach((p) => { const i = p.indexOf("="); if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
  return out;
}

export function hasSession(req) {
  const tok = cookies(req)[COOKIE];
  if (!tok) return false;
  const [payload, sig] = tok.split(".");
  if (!payload || !sig) return false;
  const expected = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  if (!safeEqual(sig, expected)) return false;
  try { const d = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")); return d && d.exp > Date.now(); } catch { return false; }
}

const secure = () => process.env.VERCEL_ENV ? "; Secure" : "";
export function setSession(res) { res.setHeader("Set-Cookie", `${COOKIE}=${signSession()}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_MS / 1000}${secure()}`); }
export function clearSession(res) { res.setHeader("Set-Cookie", `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure()}`); }

// CSRF defence for state-changing requests: if an Origin header is present it must match the host.
export function sameOrigin(req) {
  const origin = req.headers.origin; const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (!origin) return true;
  try { return new URL(origin).host === host; } catch { return false; }
}

export function cleanText(v, max = 2000) {
  if (v === undefined || v === null) return "";
  if (typeof v === "boolean" || typeof v === "number") return v;
  return String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}

export function digits(m) { return String(m || "").replace(/\D/g, "").slice(-10); }
export function validMobile(m) { return /^[6-9]\d{9}$/.test(digits(m)); }
export function validEmail(e) { return !e || /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(e); }

const ALPHA = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export function newRef(letter) {
  const ist = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString();
  const stamp = ist.slice(2, 10).replace(/-/g, "");
  const bytes = crypto.randomBytes(5);
  let r = ""; for (const b of bytes) r += ALPHA[b % ALPHA.length];
  return `MRH-${letter}${stamp}-${r}`;
}

export const nowIso = () => new Date().toISOString();
