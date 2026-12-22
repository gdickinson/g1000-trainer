// Build the Perspective+ subpage bundle (additive; legacy build untouched).
// Public variant only for now. Full-variant seam: --variant=full requires a
// private overlay containing textures-persp-full.js (not yet created — real
// extracted assets only ever live in the private overlay, never here).
import fs from "fs"; import path from "path";
const args = process.argv.slice(2);
const out = args.find(a => !a.startsWith("--"));
const variant = (args.find(a => a.startsWith("--variant=")) || "--variant=public").split("=")[1];
const overlay = (args.find(a => a.startsWith("--overlay=")) || "").split("=")[1];
if (!out || !["public", "full"].includes(variant)) {
  console.error("usage: build-perspective.mjs <out> [--variant=public|full --overlay=DIR]");
  process.exit(1);
}
if (variant === "full" && (!overlay || !fs.existsSync(path.join(overlay, "textures-persp-full.js")))) {
  console.error("full variant requires private overlay with textures-persp-full.js");
  process.exit(1);
}
const root = new URL("..", import.meta.url);
let html = fs.readFileSync(new URL("app/perspective.html", root), "utf8");
const js = fs.readFileSync(new URL("app/perspective.js", root), "utf8");
html = html.replace('<script src="perspective.js"></script>', "<script>\n" + js + "\n</script>");
if (variant === "public") {
  if (/blitzortung/i.test(html)) throw new Error("public bundle contains private lightning feed");
  if (html.includes("data:image/png")) throw new Error("public bundle contains PNG data URI");
  if (/textures-persp-full|font-full|textures-full/.test(html)) throw new Error("private asset referenced in public bundle");
}
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, html);
console.log("wrote", out, variant, html.length, "bytes");
