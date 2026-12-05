// Bundles the motion layer + three.js scene into committed assets (run after editing src/motion/*).
import * as esbuild from "esbuild";
const common = { bundle: true, minify: true, format: "esm", target: ["es2020", "safari15"], legalComments: "eof", logLevel: "info" };
await esbuild.build({ ...common, entryPoints: ["src/motion/hero3d.js"], outfile: "src/assets/js/hero3d.js" });
await esbuild.build({ ...common, entryPoints: ["src/motion/motion.js"], outfile: "src/assets/js/motion.js" });
