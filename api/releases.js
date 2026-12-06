// GET /api/releases[?kind=chatbot] → { repo, tagPrefix, releases: [...] }  (newest first)
import { loadReleases, productFor, sendJson } from "./_github.js";

export default async function handler(req, res) {
  const product = productFor(req);
  if (!product) return sendJson(res, 404, { detail: "Unknown product" });
  try {
    const releases = await loadReleases(product);
    sendJson(res, 200, { repo: product.repo, tagPrefix: product.tagPrefix, releases }, 120);
  } catch (err) {
    console.error(err);
    sendJson(res, 502, { detail: "Versions could not be loaded" });
  }
}
