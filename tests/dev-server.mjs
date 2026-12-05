// Local server emulating Vercel: static files from public/ with clean URLs + /api routes (memory store).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
process.env.MRH_MEMORY_DB = "1";
const { hashPin } = await import("../server/lib.js");
if (!process.env.ADMIN_PIN_HASH) { const salt = crypto.randomBytes(16).toString("hex"); process.env.ADMIN_PIN_SALT = salt; process.env.ADMIN_PIN_HASH = hashPin(process.env.TEST_PIN || "13572468", salt); }
process.env.SESSION_SECRET ||= crypto.randomBytes(40).toString("hex");
const { handle } = await import("../server/routes.js");
const ROOT = path.resolve(new URL("..", import.meta.url).pathname, "public");
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json", ".xml": "application/xml", ".txt": "text/plain", ".ico": "image/x-icon", ".webmanifest": "application/manifest+json" };
const port = Number(process.env.PORT || 4321);
http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname.startsWith("/api/")) {
    req.query = Object.fromEntries(u.searchParams);
    return handle(req, res, u.pathname.slice(5).split("/").filter(Boolean));
  }
  let p = decodeURIComponent(u.pathname);
  let f = path.join(ROOT, p);
  if (!f.startsWith(ROOT)) { res.statusCode = 400; return res.end(); }
  if (p === "/") f = path.join(ROOT, "index.html");
  else if (!path.extname(p)) f = path.join(ROOT, p + ".html");
  if (!fs.existsSync(f)) { res.statusCode = 404; f = path.join(ROOT, "404.html"); }
  res.setHeader("Content-Type", TYPES[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(res);
}).listen(port, () => console.log(`dev server http://127.0.0.1:${port}`));
