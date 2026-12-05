// Generates a new admin PIN + hash + session secret.
// Writes the human-readable PIN to ../ADMIN-CREDENTIAL.txt (outside the repo, chmod 600)
// and the Vercel env values to ../.admin-env.secret (chmod 600). Prints nothing secret.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { hashPin } from "../server/lib.js";
const outDir = path.resolve(new URL("..", import.meta.url).pathname, "..");
const n = crypto.randomInt(0, 1e8); const pin = String(n).padStart(8, "0");
const salt = crypto.randomBytes(16).toString("hex");
const hash = hashPin(pin, salt);
const secret = crypto.randomBytes(48).toString("base64url");
const cred = path.join(outDir, "ADMIN-CREDENTIAL.txt");
fs.writeFileSync(cred, `Mobile Repair Hub – admin login\nURL: /admin on the live site\nAdmin PIN: ${pin}\nGenerated: ${new Date().toISOString()}\n\nKeep this private. To rotate: run scripts/gen-credentials.mjs again, update ADMIN_PIN_HASH, ADMIN_PIN_SALT and SESSION_SECRET in Vercel, and redeploy.\n`, { mode: 0o600 });
fs.chmodSync(cred, 0o600);
const envf = path.join(outDir, ".admin-env.secret");
fs.writeFileSync(envf, `ADMIN_PIN_SALT=${salt}\nADMIN_PIN_HASH=${hash}\nSESSION_SECRET=${secret}\n`, { mode: 0o600 });
fs.chmodSync(envf, 0o600);
console.log(`wrote ${cred} and ${envf} (both chmod 600)`);
