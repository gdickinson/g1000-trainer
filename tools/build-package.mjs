// Build the npm package bundles into dist/ from the app/ sources.
//   node tools/build-package.mjs
// dist/index.js         ESM, with bundled FAA/map data (KCDW region)
// dist/core.js          ESM, no bundled nav/map data (host supplies it)
// dist/charts.js        ESM, opt-in chart plates (large; registerCharts)
// dist/terrain.js       ESM, opt-in terrain for synthetic vision (registerTerrain)
// dist/index.global.js  classic script: window.G1000Trainer (CDN use)
// The app/ classic scripts are inlined inside createG1000() so each
// instance is isolated and no globals leak. main.js/mobile.js (trainer
// page chrome: click-to-start, keyboard, single-instance) are excluded.
import fs from "fs";
import path from "path";
import zlib from "zlib";

const root = new URL("..", import.meta.url);
const pkg = JSON.parse(fs.readFileSync(new URL("package.json", root), "utf8"));
const wrapper = fs.readFileSync(new URL("package/wrapper.mjs", root), "utf8");

// Public variant only: strip full-only blocks and the private overlay seam.
const strip = s => s
  .replace(/\/\*@full-only\*\/[\s\S]*?\/\*@\/full-only\*\//g, "")
  .replace(/\/\*@\/?(?:full|public)-only\*\//g, "")
  .replace("/*@overlay-ltng*/", "");

const readApp = f => strip(fs.readFileSync(new URL("app/" + f, root), "utf8"));

const CORE = ["font-public.js", "font-inconsolata.js", "textures-public.js", "aircraft.js","audio-synth.js", "state.js",
  "wx.js", "pfd.js", "eis.js", "mfd.js", "wpt.js","aux-pages.js","nrst.js","svt.js","topo.js","navmap.js","wxmap.js", "bezel.js"];
const DATA = ["data-faa.js", "data-map.js", "data-obstacles.js", "data-airports.js"];
// Source order matches app/index.html (data before wx/pfd/mfd).
const withData = [...CORE.slice(0, 6), ...DATA, ...CORE.slice(6)]; // state.js defines WPTS, data fills it

function bundle(files) {
  const sources = files.map(f => `// ---- app/${f} ----\n` + readApp(f)).join("\n;\n");
  const out = wrapper
    .replace('/*@g1000-version@*/ "0.0.0"', JSON.stringify(pkg.version))
    .replace("/*@g1000-sources@*/", () => sources);
  if (/@g1000-|@(?:full|public)-only|@overlay-ltng/.test(out))
    throw new Error("unresolved build marker");
  if (/blitzortung/i.test(out)) throw new Error("bundle contains private lightning feed");
  if (out.includes("data:image/png")) throw new Error("bundle contains PNG data URI");
  return out;
}

function globalBundle(esm) {
  const body = esm
    .replace(/^export const /gm, "const ")
    .replace(/^export function /gm, "function ")
    .replace(/^export default createG1000;$/m, "");
  if (/^export /m.test(body)) throw new Error("global bundle: unhandled export");
  return `// g1000-trainer ${pkg.version} — unofficial, training only, not for navigation.\n` +
    `(function () {\n"use strict";\n${body}\n` +
    `var api = { createG1000, VERSION, DISPLAY_WIDTH, DISPLAY_HEIGHT };\n` +
    `if (typeof window !== "undefined") window.G1000Trainer = api;\n` +
    `if (typeof module !== "undefined" && module.exports) module.exports = api;\n})();\n`;
}

const charts = `// g1000-trainer/charts ${pkg.version} — FAA d-TPP plates (public domain),\n` +
  `// KCDW/KTEB/KHPN subset. Opt-in: import and pass to registerCharts().\n` +
  readApp("charts-data.js") +
  `\nexport { CHART_META, CHARTS, CHART_IMGS };\n` +
  `export default { CHART_META, CHARTS, CHART_IMGS };\n`;
if (/blitzortung/i.test(charts)) throw new Error("charts bundle contains private feed");

const terrain = `// g1000-trainer/terrain ${pkg.version} — USGS 3DEP elevations and FAA runway ends (public domain),\n` +
  `// 100 NM around KCDW. Opt-in, for synthetic vision: import and pass to registerTerrain().\n` +
  readApp("data-terrain.js") + `\nexport { TERRAIN };\nexport default { TERRAIN };\n`;

const audio = `// g1000-trainer/audio ${pkg.version} — voice-alert clips generated\n` +
  `// with Kokoro-82M (Apache-2.0; see NOTICE). Opt-in: import and pass\n` +
  `// to registerVoiceClips().\n` +
  readApp("voice-clips.js") +
  `\nexport { VOICE_CLIPS };\nexport default { VOICE_CLIPS };\n`;

// The trainer's own bezel chrome, for mountUnit(): extracted from
// app/style.css between markers so the CSS has one source, never a
// redrawn copy. Hosts link g1000-trainer/bezel.css.
const styleCss = fs.readFileSync(new URL("app/style.css", root), "utf8");
const bezelCss = styleCss.match(/\/\*@bezel-css-start\*\/([\s\S]*?)\/\*@bezel-css-end\*\//);
if (!bezelCss) throw new Error("app/style.css: bezel-css markers missing");

const dist = new URL("dist/", root);
fs.mkdirSync(dist, { recursive: true });
const index = bundle(withData);
const outputs = {
  "index.js": index,
  "core.js": bundle(CORE),
  "charts.js": charts,
  "terrain.js": terrain,
  "audio.js": audio,
  "index.global.js": globalBundle(index),
  "bezel.css": "/* g1000-trainer bezel chrome (mountUnit) — extracted from app/style.css; unofficial, training only. */\n" +
    "*{box-sizing:border-box}\n" + bezelCss[1].trim() + "\n",
};
for (const [name, text] of Object.entries(outputs)) {
  fs.writeFileSync(new URL(name, dist), text);
  console.log(`dist/${name}`, text.length, "bytes, gzip", zlib.gzipSync(text).length);
}
console.log("package", pkg.name, pkg.version);
