// Generates favicons, app icons and the OG image (run locally; outputs are committed).
import fs from "node:fs";
import sharp from "sharp";
import { chromium } from "playwright";
const dir = new URL("../src/assets/img/", import.meta.url).pathname;
fs.mkdirSync(dir, { recursive: true });
const mark = (bg = "#0e1014", fg = "#ffffff", r = 112) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${r}" fill="${bg}"/><g fill="none" stroke="${fg}" stroke-width="30" stroke-linecap="round" stroke-linejoin="round" transform="translate(64 64) scale(16)"><rect x="7" y="2.5" width="10" height="19" rx="2.6" stroke-width="1.7"/><path d="M10.5 5h3" stroke-width="1.7"/><path d="m10 12.5 1.6 1.6L14.5 11" stroke="#9d8bff" stroke-width="1.9"/></g></svg>`;
fs.writeFileSync(dir + "favicon.svg", mark());
for (const [n, s, r] of [["icon-32.png", 32, 112], ["apple-touch-icon.png", 180, 0], ["icon-192.png", 192, 112], ["icon-512.png", 512, 112]]) await sharp(Buffer.from(mark("#0e1014", "#fff", r))).resize(s, s).png().toFile(dir + n);
const png48 = await sharp(Buffer.from(mark())).resize(48, 48).png().toBuffer();
const ico = Buffer.alloc(22); ico.writeUInt16LE(0, 0); ico.writeUInt16LE(1, 2); ico.writeUInt16LE(1, 4); ico[6] = 48; ico[7] = 48; ico.writeUInt16LE(1, 10); ico.writeUInt16LE(32, 12); ico.writeUInt32LE(png48.length, 14); ico.writeUInt32LE(22, 18);
fs.writeFileSync(dir + "favicon.ico", Buffer.concat([ico, png48]));
const fonts = new URL("../src/assets/fonts/", import.meta.url).pathname;
const html = `<html><head><style>@font-face{font-family:Sora;src:url(file://${fonts}sora.woff2)}@font-face{font-family:Inter;src:url(file://${fonts}inter.woff2)}
body{margin:0;width:1200px;height:630px;background:radial-gradient(700px 400px at 90% 0%,rgba(91,61,245,.55),transparent 60%),#0b0c10;color:#fff;font-family:Inter;display:flex;flex-direction:column;justify-content:space-between;padding:72px 80px;box-sizing:border-box}
.b{display:flex;align-items:center;gap:18px;font:700 34px Sora;letter-spacing:-1px}.b img{width:64px;height:64px;border-radius:16px}
h1{font:600 76px/1.04 Sora;letter-spacing:-3px;margin:0;max-width:900px}h1 span{color:#a898ff}
.f{display:flex;justify-content:space-between;gap:24px;font-size:22px;color:#c9ccd6;white-space:nowrap}</style></head><body>
<div class="b"><img src="data:image/svg+xml;base64,${Buffer.from(mark("#ffffff", "#0e1014")).toString("base64")}">Mobile Repair Hub</div>
<h1>Repair. Rent. <span>Connect.</span></h1>
<div class="f"><span>Apple &amp; Android repairs · IT rentals · Accessories</span><span>Hyderabad · Powered by Amersphere</span></div></body></html>`;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(html); await p.waitForTimeout(300);
await p.screenshot({ path: dir + "og.png" }); await b.close();
console.log("assets ok");
