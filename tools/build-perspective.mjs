// Build the Perspective+ subpage bundle (additive; legacy build untouched).
// Public variant is default and self-contained. Full variant requires a
// private overlay dir (NOT in this repo) containing BOTH overlay files;
// missing either is a hard fail (never emit a false-full public bundle):
//   node tools/build-perspective.mjs out.html --variant=full --overlay=/path/private
// Overlay files are data-only and define globalThis.__PERSP_ASSETS__
// (font file first, textures file merges parts). This script is the
// documented governance seam: overlay filenames appear only here.
import fs from "fs"; import path from "path";
const args = process.argv.slice(2);
const out = args.find(a => !a.startsWith("--"));
const variant = (args.find(a => a.startsWith("--variant=")) || "--variant=public").split("=")[1];
const overlay = (args.find(a => a.startsWith("--overlay=")) || "").split("=")[1];
if (!out || !["public", "full"].includes(variant)) {
  console.error("usage: build-perspective.mjs <out> [--variant=public|full --overlay=DIR]");
  process.exit(1);
}
const OVERLAY_FILES = ["font-persp-full.js", "textures-persp-full.js"];
let overlayJs = "";
if (variant === "full") {
  if (!overlay) {
    console.error("full variant requires --overlay private dir");
    process.exit(1);
  }
  for (const f of OVERLAY_FILES) {
    const p = path.join(overlay, f);
    if (!fs.existsSync(p)) {
      console.error("full variant requires private overlay with " + f);
      process.exit(1);
    }
    overlayJs += "<script>\n" + fs.readFileSync(p, "utf8") + "\n</script>\n";
  }
}
const root = new URL("..", import.meta.url);
// Same strip logic as legacy build-demo.mjs (copied, not shared, so the
// legacy bundle stays byte-identical).
const strip=s=>{const drop=variant==="public"?"full":"public";return s
 .replace(new RegExp(`<!--@${drop}-only-->[\\s\\S]*?<!--@/${drop}-only-->`,"g"),"")
 .replace(new RegExp(`/\\*@${drop}-only\\*/[\\s\\S]*?/\\*@/${drop}-only\\*/`,"g"),"")
 .replace(/<!--@\/?(?:full|public)-only-->/g,"").replace(/\/\*@\/?(full|public)-only\*\//g,"");};
let html = strip(fs.readFileSync(new URL("app/perspective.html", root), "utf8"))
  .replaceAll("__VARIANT__", variant);
if (!html.includes("<!--@persp-overlay-->"))
  throw new Error("perspective.html missing @persp-overlay placeholder");
html = html.replace("<!--@persp-overlay-->", overlayJs);
const js = strip(fs.readFileSync(new URL("app/perspective.js", root), "utf8"));
html = html.replace('<script src="perspective.js"></script>', "<script>\n" + js + "\n</script>");
// Slice 26: inline the shared legacy data modules (same files the
// legacy bundle uses; legacy build untouched). data-faa's tail
// mutates legacy WPTS/PROCDB bindings — Perspective reads
// FAA_WPTS/FAA_PROCDB directly, so that tail is stripped here.
// wx.js overlay-lightning seam: full variant may inject the
// private wx-ltng.js from the overlay dir; public = synthetic
// SAMPLE only (placeholder stripped).
for (const f of ["data-faa.js", "data-map.js", "wx.js", "charts-data.js"]) {
  let dataJs = strip(fs.readFileSync(new URL("app/" + f, root), "utf8"));
  if (f === "data-faa.js") {
    const cut = dataJs.indexOf("// Replace synthetic DB");
    if (cut < 0) throw new Error("data-faa.js tail marker missing");
    dataJs = dataJs.slice(0, cut);
  }
  if (f === "wx.js") {
    const ltng = variant === "full" && overlay &&
      fs.existsSync(path.join(overlay, "wx-ltng.js"))
      ? fs.readFileSync(path.join(overlay, "wx-ltng.js"), "utf8") : "";
    dataJs = dataJs.replace("/*@overlay-ltng*/", ltng);
  }
  const tag = '<script src="' + f + '"></script>';
  if (!html.includes(tag)) throw new Error("perspective.html missing " + tag);
  html = html.replace(tag, "<script>\n" + dataJs + "\n</script>");
}
if (/@(?:full|public)-only|__VARIANT__|@persp-overlay/.test(html))
  throw new Error("unresolved marker");
if (variant === "public") {
  if (/blitzortung/i.test(html)) throw new Error("public bundle contains private lightning feed");
  // PNG data URIs banned; WebP allowed only as FAA d-TPP plate
  // images from charts-data.js (public domain, same as legacy).
  if (/data:image\/png/.test(html)) throw new Error("public bundle contains PNG data URI");
  const noCharts = html.replace(/CHART_IMGS[\s\S]*?<\/script>/, "");
  if (/data:image\/webp/.test(noCharts))
    throw new Error("public bundle contains non-chart WebP data URI");
  if (/font-persp-full|textures-persp-full|font-full|textures-full/.test(html))
    throw new Error("private asset referenced in public bundle");
  if (/perspective\/full/.test(html)) throw new Error("public bundle links private gated path");
  if (/g1000-trainer-eosin/.test(html)) throw new Error("public bundle contains gated origin");
  if (/PERSP-CANARY/.test(html)) throw new Error("public bundle contains overlay canary");
  for (const f of ["app/font-persp-full.js", "app/textures-persp-full.js",
                   "app/font-full.js", "app/textures-full.js", "spec"])
    if (fs.existsSync(new URL(f, root))) throw new Error("private file present in public tree: " + f);
} else {
  // Positive control: a full bundle must actually contain the overlay
  // and private chrome, and must not carry public OG/canonical chrome.
  if (!html.includes("__PERSP_ASSETS__")) throw new Error("full bundle missing overlay assets");
  if (!/PERSP-CANARY-FONT/.test(html) || !/PERSP-CANARY-TEX/.test(html))
    throw new Error("full bundle missing overlay canary");
  if (!html.includes('name="robots" content="noindex')) throw new Error("full bundle missing noindex");
  if (/property="og:/.test(html)) throw new Error("full bundle contains public OG chrome");
}
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, html);
console.log("wrote", out, variant, html.length, "bytes");
