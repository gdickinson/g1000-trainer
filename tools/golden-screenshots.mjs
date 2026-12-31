// Golden-screenshot pixel-diff gate.
//
// Captures 11 deterministic display scenes from the public builds in
// headless Chrome (CDP, no dependencies) and diffs each against the
// committed PNG in tests/golden/. Only the display canvas is captured
// (not page chrome), so host fonts do not enter the comparison: both
// displays draw text from bitmap atlases. Determinism measures:
//   - fixed clock (Date frozen pre-load) and seeded Math.random
//   - sim paused before the click-to-start overlay is clicked, scene
//     state set explicitly, no sim step between setup and capture
//   - network blocked (weather stays synthetic SAMPLE DATA)
//   - software raster only (--disable-gpu, no accelerated 2D canvas,
//     WebGL off) so a GPU runner and a laptop render the same pixels.
//     WebGL off means the DA40 SVT scene shows SVT-lite (flat ground +
//     signs/pathway); full terrain rendering is covered by the harness
//     geometry tests, not by pixels.
//   - fixed 1600x1200 viewport at deviceScaleFactor 1, fresh profile
//
// Tolerance: a pixel counts as differing when any channel moves by
// more than 24/255; a scene fails when >0.1% of pixels differ. That
// absorbs Skia antialiasing drift between Chrome versions while still
// catching a moved label, wrong colour or missing symbology. On
// failure the actual capture and a red-highlight diff PNG are written
// to $GOLDEN_ARTIFACTS (default /tmp/golden-diff) for CI upload.
//
// Usage:
//   node tools/golden-screenshots.mjs            # compare
//   node tools/golden-screenshots.mjs --update   # regenerate goldens
//   CHROME_BIN=/path/to/chrome node tools/golden-screenshots.mjs
// No Chrome found: exits 0 with a SKIP line, unless GOLDEN_REQUIRE=1
// (set by the golden CI workflow), which makes it a hard failure.
import fs from "fs";
import path from "path";
import zlib from "zlib";
import crypto from "crypto";
import { spawn, spawnSync } from "child_process";
import { fileURLToPath } from "url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const goldenDir = path.join(root, "tests", "golden");
const artifactDir = process.env.GOLDEN_ARTIFACTS || "/tmp/golden-diff";
const update = process.argv.includes("--update");
const CHANNEL_TOL = 24;        // per-channel delta that counts as a diff
const MAX_DIFF_FRACTION = 0.001; // 0.1% of pixels may differ
const FIXED_MS = Date.UTC(2026, 11, 28, 17, 0, 0); // frozen clock

// --- scenes ------------------------------------------------------------
// setup runs in-page after the start overlay is clicked and the sim is
// paused/frozen; it must leave the display in the exact scene state.
const legacyBase = `
  const G = window.__G1000, S = G.S;
  Object.assign(S, { lat: 40.895, lon: -74.30, hdg: 360, trk: 360,
    alt: 2500, altTrue: 2500, ias: 105, tas: 108, gs: 108, vs: 0,
    pitch: 2, roll: 0, slip: 0, hdgBug: 360, altBug: 3000, crs: 360,
    baro: 29.92, throttle: 0.62, mixture: 1, mixEff: 1, egtMix: 1,
    time: 0, alerts: [] });
  G.clearPlan(); S.fpl = ["KCDW", "DOWDY", "KTEB"]; S.fplActive = 0;
  Object.assign(S.afcs, { ap: false, fd: true, rollCoupled: "ROL",
    rollArmed: "", rollRef: 0, pitchCoupled: "PIT", pitRef: 2, pitchArmed: "ALTS", pitchArmed2: "" });
  S.mfd.page = "NAVMAP"; S.mfd.eis = null; S.mfd.rangeIdx = 16;
  S.mfd.range = 20; S.mfd.orient = "N-UP"; S.declutterLevel = 1;
  S.pfd.svt.terr = false;`;
const SCENES = [
  { name: "legacy-pfd-182t", app: "legacy", aircraft: "182T",
    canvas: "pfdUnitcv", setup: legacyBase },
  { name: "legacy-mfd-map-182t", app: "legacy", aircraft: "182T",
    canvas: "mfdUnitcv", setup: legacyBase },
  { name: "legacy-mfd-engine-182t", app: "legacy", aircraft: "182T",
    canvas: "mfdUnitcv", setup: legacyBase + `S.mfd.eis = "ENGINE";` },
  { name: "legacy-mfd-map-detail", app: "legacy", aircraft: "182T",
    canvas: "mfdUnitcv",
    setup: legacyBase + `S.mfd.rangeIdx = 12; S.mfd.range = 5;
      S.mfd.orient = "TRK-UP"; S.declutterLevel = 0;` },
  { name: "legacy-failures-pfd", app: "legacy", aircraft: "182T",
    canvas: "pfdUnitcv",
    setup: legacyBase + `G.setFail("ahrs", true); G.setFail("adc", true);` },
  { name: "da40-engine", app: "legacy", aircraft: "DA40",
    canvas: "mfdUnitcv", setup: legacyBase + `S.mfd.eis = "ENGINE";` },
  { name: "da40-lean", app: "legacy", aircraft: "DA40",
    canvas: "mfdUnitcv",
    setup: legacyBase + `S.mfd.eis = "LEAN";
      S.mixture = S.mixEff = S.egtMix = 0.68; G.leanReset(true);` },
  { name: "da40-svt-pfd", app: "legacy", aircraft: "DA40",
    canvas: "pfdUnitcv", setup: legacyBase + `S.pfd.svt.terr = true;`,
    waitFor: `window.__G1000.svt.state === "ready"` },
  { name: "persp-pfd-cruise", app: "persp", canvas: "persp-pfd",
    setup: `const P = window.__PERSP; P.perspScenario("cruise");
      P.S.sim.running = false; P.perspSetMFD("Map", "Navigation Map");` },
  { name: "persp-mfd-map-cruise", app: "persp", canvas: "persp-mfd",
    setup: `const P = window.__PERSP; P.perspScenario("cruise");
      P.S.sim.running = false; P.perspSetMFD("Map", "Navigation Map");` },
  { name: "persp-mfd-engine-cruise", app: "persp", canvas: "persp-mfd",
    setup: `const P = window.__PERSP; P.perspScenario("cruise");
      P.S.sim.running = false; P.perspSetMFD("EIS", "Engine");` },
];

// --- PNG decode/encode (pure Node, as in check-screenshots.mjs) ---------
function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error("not a PNG");
  let off = 8, w, h, depth, color, interlace;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString("ascii", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") { w = data.readUInt32BE(0); h = data.readUInt32BE(4); depth = data[8]; color = data[9]; interlace = data[12]; }
    else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    off += 12 + len;
  }
  if (interlace) throw new Error("interlaced PNG unsupported");
  const ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[color];
  if (!ch || depth !== 8) throw new Error(`unsupported PNG depth=${depth} color=${color}`);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * ch, out = Buffer.alloc(stride * h);
  let p = 0;
  for (let y = 0; y < h; y++) {
    const filter = raw[p++];
    const row = raw.subarray(p, p + stride); p += stride;
    const prev = y ? out.subarray((y - 1) * stride, y * stride) : null;
    const cur = out.subarray(y * stride, (y + 1) * stride);
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? cur[i - ch] : 0, b = prev ? prev[i] : 0, c = prev && i >= ch ? prev[i - ch] : 0;
      let v = row[i];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else if (filter !== 0) throw new Error("bad PNG filter " + filter);
      cur[i] = v & 255;
    }
  }
  // Normalise to RGBA.
  const rgba = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const s = i * ch, d = i * 4;
    rgba[d] = out[s];
    rgba[d + 1] = ch >= 3 ? out[s + 1] : out[s];
    rgba[d + 2] = ch >= 3 ? out[s + 2] : out[s];
    rgba[d + 3] = ch === 2 || ch === 4 ? out[s + ch - 1] : 255;
  }
  return { w, h, rgba };
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function encodePng({ w, h, rgba }) {
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++)
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function diffPng(golden, actual) {
  if (golden.w !== actual.w || golden.h !== actual.h)
    return { fraction: 1, differing: golden.w * golden.h, diff: null,
      note: `size ${actual.w}x${actual.h} != golden ${golden.w}x${golden.h}` };
  const { w, h } = golden;
  const diff = Buffer.alloc(w * h * 4);
  let differing = 0;
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    const d = Math.max(
      Math.abs(golden.rgba[o] - actual.rgba[o]),
      Math.abs(golden.rgba[o + 1] - actual.rgba[o + 1]),
      Math.abs(golden.rgba[o + 2] - actual.rgba[o + 2]));
    if (d > CHANNEL_TOL) {
      differing++;
      diff[o] = 255; diff[o + 1] = 0; diff[o + 2] = 255; diff[o + 3] = 255;
    } else { // dimmed golden as context
      diff[o] = golden.rgba[o] >> 2;
      diff[o + 1] = golden.rgba[o + 1] >> 2;
      diff[o + 2] = golden.rgba[o + 2] >> 2;
      diff[o + 3] = 255;
    }
  }
  return { fraction: differing / (w * h), differing,
    diff: { w, h, rgba: diff }, note: "" };
}

// --- Chrome / CDP --------------------------------------------------------
function findChrome() {
  const candidates = [process.env.CHROME_BIN, "/opt/meta-chromium/chrome",
    "google-chrome", "google-chrome-stable", "chromium", "chromium-browser"]
    .filter(Boolean);
  for (const c of candidates) {
    if (c.includes("/") && fs.existsSync(c)) return c;
    const r = spawnSync("which", [c], { encoding: "utf8" });
    if (r.status === 0 && r.stdout.trim()) return r.stdout.trim();
  }
  return null;
}

async function launchChrome(bin) {
  const profile = fs.mkdtempSync(path.join(
    process.env.TMPDIR || "/tmp", "g1000-golden-chrome-"));
  const args = ["--headless=new", "--no-sandbox", "--disable-gpu",
    "--disable-dev-shm-usage", "--disable-accelerated-2d-canvas",
    "--disable-webgl", "--disable-webgl2", "--hide-scrollbars",
    "--mute-audio", "--force-device-scale-factor=1",
    "--window-size=1600,1200", `--user-data-dir=${profile}`,
    "--remote-debugging-port=0", "about:blank"];
  // Some sandboxes gate WebGL behind a policy file; pass it when present
  // (harmless elsewhere: the file simply does not exist in CI).
  const policy = process.env.GOLDEN_WEBGL_POLICY ||
    path.join(process.env.HOME || "", "workspace/homebridge-tunnel/webgl-policy.txt");
  if (fs.existsSync(policy)) {
    const sha = crypto.createHash("sha256")
      .update(fs.readFileSync(policy)).digest("hex");
    args.push(`--hatch-webgl-allowed-domains-file=${policy}`,
      `--hatch-webgl-allowed-domains-sha256=${sha}`);
  }
  const proc = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"] });
  let stderr = "";
  proc.stderr.on("data", d => { stderr += d; });
  const portFile = path.join(profile, "DevToolsActivePort");
  for (let i = 0; i < 120 && !fs.existsSync(portFile); i++) {
    if (proc.exitCode !== null)
      throw new Error("Chrome exited early:\n" + stderr.slice(-2000));
    await new Promise(r => setTimeout(r, 250));
  }
  if (!fs.existsSync(portFile))
    throw new Error("Chrome DevTools port never appeared:\n" + stderr.slice(-2000));
  const port = fs.readFileSync(portFile, "utf8").split("\n")[0];
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const page = targets.find(t => t.type === "page");
  if (!page) throw new Error("no page target in Chrome");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise(res => {
    const i = ++id; pending.set(i, res);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  return { proc, profile, send, close: () => { try { ws.close(); } catch {} proc.kill(); } };
}

// --- main ----------------------------------------------------------------
const chromeBin = findChrome();
if (!chromeBin) {
  const msg = "golden: SKIP (no Chrome found; set CHROME_BIN)";
  if (process.env.GOLDEN_REQUIRE === "1") { console.error(msg + " — GOLDEN_REQUIRE=1"); process.exit(1); }
  console.log(msg); process.exit(0);
}

// Build both public bundles fresh so goldens always test current source.
const buildDir = fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "g1000-golden-build-"));
for (const [tool, out] of [["tools/build-demo.mjs", "legacy.html"],
                           ["tools/build-perspective.mjs", "persp.html"]]) {
  const r = spawnSync("node", [tool, path.join(buildDir, out), "--variant=public"],
    { cwd: root, encoding: "utf8" });
  if (r.status !== 0) { console.error(r.stdout, r.stderr); process.exit(1); }
}

const { send, close } = await launchChrome(chromeBin);
const evaluate = async expr => {
  const r = await send("Runtime.evaluate",
    { expression: expr, returnByValue: true, awaitPromise: true });
  const ex = r.result && r.result.exceptionDetails;
  if (ex) throw new Error("page evaluate failed: " +
    (ex.exception && ex.exception.description || ex.text || JSON.stringify(ex)).slice(0, 500));
  return r.result.result.value;
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitFor(expr, what, timeoutMs = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    if (await evaluate(`!!(${expr})`)) return;
    await sleep(200);
  }
  throw new Error("timeout waiting for " + what);
}

await send("Page.enable");
await send("Runtime.enable");
await send("Network.enable");
await send("Network.setBlockedURLs",
  { urls: ["http://*", "https://*", "ws://*", "wss://*"] });
await send("Emulation.setDeviceMetricsOverride",
  { width: 1600, height: 1200, deviceScaleFactor: 1, mobile: false });
await send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => {
  const RD = Date, F = ${FIXED_MS};
  class FD extends RD {
    constructor(...a) { super(...(a.length ? a : [F])); }
    static now() { return F; }
  }
  window.Date = FD;
  let s = 123456789;
  Math.random = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x80000000);
  try { localStorage.clear(); } catch (e) {}
})();` });

let failures = 0;
try {
  for (const scene of SCENES) {
    const file = scene.app === "legacy" ? "legacy.html" : "persp.html";
    const query = scene.aircraft ? `?aircraft=${scene.aircraft}` : "";
    await send("Page.navigate",
      { url: "file://" + path.join(buildDir, file) + query });
    if (scene.app === "legacy") {
      await waitFor("window.__G1000 && document.getElementById('pfdUnitcv')",
        "legacy app");
      // Pause before starting so no sim step can drift the scene, then
      // click the click-to-start overlay for full contrast.
      await evaluate(`(() => {
        window.__G1000.S.paused = true;
        const o = [...document.querySelectorAll("#stage > div")]
          .find(e => /Click to start/.test(e.textContent));
        if (o) o.click();
        return window.__G1000.simStarted;
      })()`);
    } else {
      await waitFor("window.__PERSP && document.getElementById('persp-pfd')",
        "perspective app");
      // Click #persp-start (removes the dimming overlay), full contrast.
      await evaluate(`(() => {
        const o = document.getElementById("persp-start");
        if (o) o.click();
        return !document.getElementById("persp-start");
      })()`);
    }
    // Terrain/topo data decompresses async; the PFD inset and maps draw
    // differently before it lands, so always wait for it on legacy.
    if (scene.app === "legacy")
      await waitFor(`window.__G1000.svt.state === "ready"`, "terrain data");
    if (scene.waitFor) await waitFor(scene.waitFor, scene.name + " ready");
    await evaluate(`(() => { ${scene.setup} })()`);
    // Force a redraw of the paused/frozen state, then let two frames land.
    await evaluate(`document.documentElement
      .dispatchEvent(new Event("click", { bubbles: true }))`);
    await evaluate(`new Promise(r =>
      requestAnimationFrame(() => requestAnimationFrame(r)))`);
    await sleep(350);
    // captureBeyondViewport clips in document coordinates, so add the
    // scroll offset and never scroll (scrolling races layout shifts).
    const rect = await evaluate(`(() => {
      const el = document.getElementById(${JSON.stringify(scene.canvas)});
      const r = el.getBoundingClientRect();
      return { x: r.x + window.scrollX, y: r.y + window.scrollY,
        width: r.width, height: r.height };
    })()`);
    const shot = await send("Page.captureScreenshot", {
      format: "png", captureBeyondViewport: true,
      clip: { ...rect, scale: 1 },
    });
    const actualBuf = Buffer.from(shot.result.data, "base64");
    const goldenPath = path.join(goldenDir, scene.name + ".png");
    if (update) {
      fs.mkdirSync(goldenDir, { recursive: true });
      fs.writeFileSync(goldenPath, actualBuf);
      const { w, h } = decodePng(actualBuf);
      console.log(`golden: UPDATED ${scene.name} ${w}x${h} ${actualBuf.length}B`);
      continue;
    }
    if (!fs.existsSync(goldenPath)) {
      failures++;
      console.log(`golden: FAIL ${scene.name} (no golden; run --update)`);
      continue;
    }
    const golden = decodePng(fs.readFileSync(goldenPath));
    const actual = decodePng(actualBuf);
    const { fraction, differing, diff, note } = diffPng(golden, actual);
    const pct = (fraction * 100).toFixed(4);
    if (fraction <= MAX_DIFF_FRACTION) {
      console.log(`golden: PASS ${scene.name} ${actual.w}x${actual.h} ` +
        `diff ${pct}% (${differing}px, tol ${CHANNEL_TOL}/255, max 0.1%)`);
    } else {
      failures++;
      fs.mkdirSync(artifactDir, { recursive: true });
      fs.writeFileSync(path.join(artifactDir, scene.name + "-actual.png"), actualBuf);
      if (diff) fs.writeFileSync(path.join(artifactDir, scene.name + "-diff.png"),
        encodePng(diff));
      console.log(`golden: FAIL ${scene.name} diff ${pct}% (${differing}px) ` +
        `${note} artifacts in ${artifactDir}`);
    }
  }
} finally {
  close();
}
console.log(`golden: ${SCENES.length} scenes, ${failures} failed` +
  (update ? " (update mode)" : ""));
process.exit(failures ? 1 : 0);
