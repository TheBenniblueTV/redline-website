// Local preview without the Vercel CLI:  node dev/server.mjs   → http://127.0.0.1:3000
// Serves the static files and runs the functions in /api like Vercel does.
// Test with another public repository:  $env:GITHUB_REPO="owner/repo"; node dev/server.mjs
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const PORT = Number(process.env.PORT || 3000);
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2", ".svg": "image/svg+xml" };
const REWRITES = { "/download/latest": "/api/latest", "/download/chatbot/latest": "/api/latest?kind=chatbot", "/download": "/", "/chatbot": "/chatbot.html" };

createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const target = REWRITES[url.pathname];
  if (target) {
    const t = new URL(target, "http://localhost");
    url.pathname = t.pathname;
    t.searchParams.forEach((v, k) => url.searchParams.set(k, v));
    req.url = url.pathname + url.search; // the handlers read ?kind= from req.url
  }
  const path = url.pathname;
  try {
    if (/^\/api\/[\w-]+$/.test(path) && !path.includes("/_")) {
      const mod = await import(pathToFileURL(join(ROOT, path + ".js")).href);
      return await mod.default(req, res);
    }
    const file = normalize(join(ROOT, path === "/" ? "index.html" : path));
    if (!file.startsWith(ROOT) || file.includes(`${ROOT}\\api`) || file.includes(`${ROOT}/api`)) throw new Error("forbidden");
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
  }
}).listen(PORT, "127.0.0.1", () => console.log(`Redline download site: http://127.0.0.1:${PORT}`));
