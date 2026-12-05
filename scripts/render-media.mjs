// Renders the default 3D media for every slot in src/media/media.json (WebGL via SwiftShader),
// then writes optimised WebP (full + 720w) into src/assets/media/. Swap any slot by dropping your own
// file into src/assets/media/ and pointing the slot at it in media.json (set "render": false).
import * as esbuild from "esbuild";
import { chromium } from "playwright";
import sharp from "sharp";
import fs from "node:fs";
const media = JSON.parse(fs.readFileSync("src/media/media.json", "utf8"));
const only = process.argv[2];
const r = await esbuild.build({ entryPoints: ["src/motion/studio.js"], bundle: true, format: "iife", write: false, minify: true });
const code = r.outputFiles[0].text;
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
fs.mkdirSync("src/assets/media", { recursive: true });
for (const [id, slot] of Object.entries(media.slots)) {
  if (!slot.shot || slot.render === false || (only && only !== id)) continue;
  const [w, h] = slot.size || [1600, 1200];
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on("pageerror", (e) => console.error(id, e.message));
  await page.setContent(`<!doctype html><style>html,body{margin:0;background:#0d0e14}canvas{display:block;width:${w}px;height:${h}px}</style><canvas></canvas><script>${code.replace(/<\/script/g, "<\\/script")}</script>`);
  const url = await page.evaluate((shot) => { window.__render(shot); return document.querySelector("canvas").toDataURL("image/png"); }, slot.shot);
  const png = Buffer.from(url.split(",")[1], "base64");
  const base = `src/assets/media/${id}`;
  await sharp(png).webp({ quality: 80, effort: 5 }).toFile(`${base}.webp`);
  await sharp(png).resize(720).webp({ quality: 76, effort: 5 }).toFile(`${base}-720.webp`);
  console.log("rendered", id, fs.statSync(`${base}.webp`).size, "bytes");
  await page.close();
}
await browser.close();
