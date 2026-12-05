// Renders the static hero poster from the real three.js scene (needs `npm run dev` running).
import { chromium } from "playwright";
import sharp from "sharp";
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 1200, height: 1000 }, deviceScaleFactor: 1 });
p.on("pageerror", (e) => console.log("pageerror", e.message));
await p.goto("http://127.0.0.1:4321/nope");
const data = await p.evaluate(async () => {
  document.body.innerHTML = ""; document.body.style.background = "transparent";
  const c = document.createElement("canvas"); c.style.cssText = "position:fixed;inset:0;width:1200px;height:1000px"; document.body.appendChild(c);
  const m = await import("/assets/js/hero3d.js");
  const api = m.init(c, { lite: false, initial: 0.0 });
  window.__mrhHeroP = 0.0; api.renderOnce(0.0); await new Promise((r) => setTimeout(r, 300)); api.renderOnce(0.0);
  return c.toDataURL("image/png");
});
const png = Buffer.from(data.split(",")[1], "base64");
await sharp(png).webp({ quality: 80, alphaQuality: 85 }).toFile("src/assets/img/hero-device.webp");
await sharp(png).resize(720).webp({ quality: 76, alphaQuality: 80 }).toFile("src/assets/img/hero-device-720.webp");
await b.close(); console.log("poster ok");
