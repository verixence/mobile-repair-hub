// Bundles the app shell (router, motion, WebGL FX, forms) + lazily-loaded three.js scenes into committed assets.
// Run after editing src/motion/*: node scripts/bundle.mjs
import * as esbuild from "esbuild";
import fs from "node:fs";
fs.rmSync("src/assets/js/app", { recursive: true, force: true });
for (const f of ["hero3d.js", "motion.js", "site.js"]) fs.rmSync(`src/assets/js/${f}`, { force: true });
await esbuild.build({
  entryPoints: { app: "src/motion/app.js" }, bundle: true, splitting: true, minify: true, format: "esm",
  target: ["es2020", "safari15"], legalComments: "eof", logLevel: "info",
  outdir: "src/assets/js/app", entryNames: "[name]", chunkNames: "c-[hash]",
});
