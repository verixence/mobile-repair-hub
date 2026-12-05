import { handle } from "../server/routes.js";

export const config = { maxDuration: 30 };

export default async function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  let route = (req.query && req.query.route) || url.searchParams.get("route") || "";
  if (Array.isArray(route)) route = route.join("/");
  if (!route) route = url.pathname.replace(/^\/api\/?/, "").replace(/^router\/?/, "");
  req.query = { ...Object.fromEntries(url.searchParams), ...(req.query || {}) };
  const parts = String(route).split("/").filter(Boolean).slice(0, 6);
  return handle(req, res, parts);
}
