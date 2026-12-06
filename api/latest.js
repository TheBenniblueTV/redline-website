// GET /download/latest          (rewritten to /api/latest)              → newest app installer
// GET /download/chatbot/latest  (rewritten to /api/latest?kind=chatbot) → newest Chat Bot download
// Stable links for chat messages, e.g. https://<your-site>.vercel.app/download/latest
import { loadReleases, productFor, sendJson } from "./_github.js";

export default async function handler(req, res) {
  const product = productFor(req);
  if (!product) return sendJson(res, 404, { detail: "Unknown product" });
  try {
    const latest = (await loadReleases(product)).find((r) => r.latest);
    if (!latest) return sendJson(res, 404, { detail: "No version has been published yet" });
    res.statusCode = 302;
    res.setHeader("Location", latest.url);
    res.setHeader("Cache-Control", "public, s-maxage=120, stale-while-revalidate=86400");
    res.end();
  } catch (err) {
    console.error(err);
    sendJson(res, 502, { detail: "Versions could not be loaded" });
  }
}
