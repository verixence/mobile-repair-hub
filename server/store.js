import { seedFor } from "./schema.js";

const PREFIX = "mrh";
let impl = null;

function memoryImpl() {
  const data = new Map();
  const files = new Map();
  return {
    kind: "memory",
    async read(key) {
      if (!data.has(key)) return key === "authMeta" ? null : seedFor(key);
      return structuredClone(data.get(key));
    },
    async write(key, value) { data.set(key, structuredClone(value)); return value; },
    async putFile(path, buf, type) { const pn = `${PREFIX}/${path}`; files.set(pn, { buf, type }); return { pathname: pn, url: `memory://${pn}` }; },
    async getFile(path) { const x = files.get(path); return x ? { body: x.buf, type: x.type } : null; },
    async delFiles(urls) { for (const u of urls) files.delete(String(u).replace("memory://", "")); },
    async listFiles(prefix) { return [...files.keys()].filter((k) => k.startsWith(`${PREFIX}/${prefix}`)); },
  };
}

async function blobImpl() {
  const { put, get, del, list, BlobNotFoundError } = await import("@vercel/blob");
  const jsonPath = (key) => `${PREFIX}/data/${key}.json`;
  const isNotFound = (err) => err && (err instanceof BlobNotFoundError || err.name === "BlobNotFoundError" || err.status === 404);

  async function fetchPrivate(pathname, cache = false) {
    let r;
    try { r = await get(pathname, { access: "private", useCache: !!cache }); }
    catch (err) { if (isNotFound(err)) return null; throw err; }
    if (!r || r.statusCode !== 200 || !r.stream) return null;
    const buf = Buffer.from(await new Response(r.stream).arrayBuffer());
    return { body: buf, type: (r.blob && r.blob.contentType) || r.contentType || "application/octet-stream" };
  }

  return {
    kind: "blob",
    async read(key, opts = {}) {
      const r = await fetchPrivate(jsonPath(key), opts.cache);
      if (!r || !r.body.length) return key === "authMeta" ? null : seedFor(key);
      return JSON.parse(r.body.toString("utf8"));
    },
    async write(key, value) {
      await put(jsonPath(key), JSON.stringify(value), { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json", cacheControlMaxAge: 60 });
      return value;
    },
    async putFile(path, buf, type) {
      const r = await put(`${PREFIX}/${path}`, buf, { access: "private", addRandomSuffix: true, contentType: type });
      return { pathname: r.pathname, url: r.url };
    },
    async getFile(pathname) { return fetchPrivate(pathname, true); },
    async delFiles(urls) { if (urls.length) await del(urls); },
    async listFiles(prefix) {
      const out = []; let cursor;
      do { const r = await list({ prefix: `${PREFIX}/${prefix}`, cursor }); out.push(...r.blobs.map((b) => b.pathname)); cursor = r.hasMore ? r.cursor : undefined; } while (cursor);
      return out;
    },
  };
}

export async function store() {
  if (impl) return impl;
  if (process.env.MRH_MEMORY_DB === "1") { impl = memoryImpl(); return impl; }
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error("NO_STORAGE");
  impl = await blobImpl();
  return impl;
}
