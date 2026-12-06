// Shared helper (files starting with "_" are not deployed as their own endpoint).
// Reads the app versions from GitHub Releases and converts them into the format the download page uses.

// Repository whose Releases contain the installers ("owner/repo").
// Set it in Vercel under Settings → Environment Variables → GITHUB_REPO, or enter it here.
export const GITHUB_REPO = (process.env.GITHUB_REPO || "DEIN-GITHUB-NAME/redline-website").trim();

// Products on the site. Each one = releases whose tag starts with `tagPrefix` (+ optional "v" + version).
//   app:     v1.2.0          (Performance Center)
//   chatbot: chatbot-v1.0.0  (Chat Bot, same repository unless CHATBOT_REPO is set)
export const PRODUCTS = {
  app: { repo: GITHUB_REPO, tagPrefix: "" },
  chatbot: { repo: (process.env.CHATBOT_REPO || GITHUB_REPO).trim(), tagPrefix: "chatbot-" },
};

export function productFor(req) {
  const kind = new URL(req.url, "http://localhost").searchParams.get("kind") || "app";
  return PRODUCTS[kind] ? { kind, ...PRODUCTS[kind] } : null;
}

const ALLOWED_EXT = [".exe", ".msi", ".zip"]; // order = preference if a release has several files
const VERSION_RE = /^\d{1,4}\.\d{1,4}\.\d{1,4}(?:-[0-9A-Za-z.]{1,20})?$/;

function versionKey(v) {
  const [core, pre] = v.split(/-(.*)/s);
  const nums = core.split(".").map(Number);
  return { nums, pre: pre || "" };
}

function compareVersions(a, b) {
  const x = versionKey(a), y = versionKey(b);
  for (let i = 0; i < 3; i++) if (x.nums[i] !== y.nums[i]) return x.nums[i] - y.nums[i];
  if (!x.pre && y.pre) return 1; // final release (1.2.0) is newer than a pre-release (1.2.0-beta)
  if (x.pre && !y.pre) return -1;
  return x.pre.localeCompare(y.pre, "en", { numeric: true });
}

function pickAsset(assets) {
  for (const ext of ALLOWED_EXT) {
    const a = (assets || []).find((x) => x.name.toLowerCase().endsWith(ext) && x.state === "uploaded");
    if (a) return a;
  }
  return null;
}

export async function loadReleases(product = PRODUCTS.app) {
  const { repo, tagPrefix } = product;
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error("GITHUB_REPO is not set (expected owner/repo)");
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "redline-download-site", "X-GitHub-Api-Version": "2022-11-28" };
  // Optional token: higher GitHub rate limit. Not required for public repositories.
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const r = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100`, { headers });
  if (r.status === 404) return []; // repository missing or has no releases yet
  if (!r.ok) throw new Error(`GitHub API ${r.status}`);
  const raw = await r.json();

  const items = [];
  for (const rel of raw) {
    if (rel.draft) continue;
    const tag = String(rel.tag_name || "").trim();
    if (!tag.toLowerCase().startsWith(tagPrefix)) continue;
    // Without a prefix (app) a tag like "chatbot-v1.0.0" fails the version check below and is skipped.
    const version = tag.slice(tagPrefix.length).replace(/^[vV]/, "");
    if (!VERSION_RE.test(version)) continue;
    const asset = pickAsset(rel.assets);
    if (!asset) continue;
    items.push({
      version,
      notes: rel.body || "",
      file_name: asset.name,
      size: asset.size || 0,
      sha256: typeof asset.digest === "string" && asset.digest.startsWith("sha256:") ? asset.digest.slice(7) : "",
      uploaded_at: rel.published_at || asset.updated_at || null,
      url: asset.browser_download_url,
      prerelease: Boolean(rel.prerelease) || version.includes("-"),
      latest: false,
    });
  }
  items.sort((a, b) => compareVersions(b.version, a.version));
  // "Latest" = newest final version; pre-releases only count if nothing else exists.
  const latest = items.find((x) => !x.prerelease) || items[0];
  if (latest) latest.latest = true;
  return items;
}

export function sendJson(res, status, body, cacheSeconds = 0) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  // Cached on Vercel's CDN, so visitors don't use up the GitHub API limit.
  res.setHeader("Cache-Control", cacheSeconds ? `public, s-maxage=${cacheSeconds}, stale-while-revalidate=86400` : "no-store");
  res.end(JSON.stringify(body));
}
