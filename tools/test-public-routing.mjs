// Local verification of deploy-public routing design (no deploy).
// Asserts: root bundle is the public build with no auth middleware,
// no private rewrites; root indexable.
import fs from "fs";
const read = p => fs.readFileSync(new URL(p, import.meta.url), "utf8");
const cfg = JSON.parse(read("../deploy-public/vercel.json"));
const A = (c, m) => { if (!c) throw new Error("ASSERT " + m); console.log("ok -", m); };

A(!fs.existsSync(new URL("../deploy-public/middleware.js", import.meta.url)),
  "public root has no auth middleware");
A(!cfg.rewrites, "no private rewrites in public config");
const hdr = Object.fromEntries(cfg.headers[0].headers.map(h => [h.key, h.value]));
A(!("X-Robots-Tag" in hdr), "public root indexable");
A(read("../deploy-public/robots.txt").includes("Allow: /"), "robots allow root");
A(cfg.buildCommand.includes("--variant=public"), "builds public variant from shared app/");

// Bundle-level audit on a freshly built public bundle if present.
const bundlePath = new URL("../deploy-public/index.html", import.meta.url);
if (fs.existsSync(bundlePath)) {
  const b = fs.readFileSync(bundlePath, "utf8");
  A(!b.includes("data:image/png"), "bundle has no PNG textures");
  A(!b.includes("extracted trainer art"), "bundle has no demo-fidelity text");
  A(b.includes("Not affiliated with or endorsed by Garmin"), "bundle disclaimer present");
  A(b.includes("SIL OFL 1.1"), "bundle font credit present");
  for (const t of ["og:title","og:description","og:url","og:type","og:image","twitter:card","summary_large_image","https://g1000.flyingclub.org/og.png","theme-color"]) A(b.includes(t), "bundle has "+t);
  A(fs.existsSync(new URL("../deploy-public/og.png", import.meta.url)), "og.png present");
  A(fs.existsSync(new URL("../deploy-public/favicon.png", import.meta.url)), "favicon present");
  // Mobile blank-screen regression: #units is wrapped in main#trainer by
  // the public chrome, so the mobile bar must not be inserted via
  // header.parentNode (NotFoundError -> no layout -> blank panel).
  A(!b.includes("header.parentNode.insertBefore(bar,units)"), "mobile bar not inserted via header parent");
  A(b.includes("anchor.parentNode.insertBefore(bar,anchor)"), "mobile bar inserted via anchor parent");
  console.log("bundle bytes", Buffer.byteLength(b));
} else {
  console.log("skip bundle checks (deploy-public/index.html not built)");
}
console.log("ALL PASS (public routing)");
