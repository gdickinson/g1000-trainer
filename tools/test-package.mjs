// Package test: node tools/build-package.mjs && node tools/test-package.mjs
// Verifies the downstream contract: isolated instances, host-driven
// state/flight plan, no globals leaked, core + charts entries, global build.
import fs from "fs";

let drawCalls = 0;
function ctx2d() {
  return new Proxy(
    { measureText: () => ({ width: 10 }),
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }) },
    { get(t, k) { if (k in t) return t[k]; return () => { drawCalls++; }; },
      set(t, k, v) { t[k] = v; return true; } });
}
class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.style = {}; this.dataset = {}; }
  appendChild(c) { this.children.push(c); return c; }
  addEventListener() {}
  getContext() { return ctx2d(); }
  querySelectorAll() { return []; }
  setAttribute() {}
  remove() { this.removed = true; }
}
globalThis.document = {
  createElement: t => new El(t),
  getElementById: () => new El("div"),
  body: new El("body"),
};
let fetches = 0;
globalThis.fetch = () => { fetches++; return Promise.reject(new Error("no fetch in test")); };

const A = (cond, msg) => { if (!cond) throw new Error("ASSERT " + msg); console.log("ok -", msg); };

const { createG1000, VERSION, DISPLAY_WIDTH } = await import("../dist/index.js");
const pkgVersion = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
A(typeof createG1000 === "function" && VERSION === pkgVersion && DISPLAY_WIDTH === 1024, "ESM entry exports");

const a = createG1000({ aircraft: "172S" });
const b = createG1000();
A(a.state !== b.state && a.state.aircraft === "172S", "instances isolated, aircraft option");

// Host-driven replay, like a downstream flight-review app.
a.setFlightPlan(
  [{ id: "KWITE", lat: 40.92, lon: -74.42 }, { id: "HOSBE", lat: 40.85, lon: -74.40 }, "KMMU"],
  { activeLeg: 1 });
a.setState({ lat: 40.83, lon: -74.36, alt: 828, hdg: 43, trk: 43, pitch: 0, roll: 2, ias: 89, tas: 89, gs: 89, vs: -450 });
A(a.state.fpl.join() === "KWITE,HOSBE,KMMU" && a.state.fplActive === 1, "coordinate flight plan registered");
A(a.state.altTrue === 828, "altTrue defaults from alt");

const pfdHost = new El("div"), mfdHost = new El("div");
const pfdCanvas = a.mountPFD(pfdHost), mfdCanvas = a.mountMFD(mfdHost);
A(pfdCanvas.width === 1024 && pfdCanvas.height === 768 && pfdHost.children[0] === pfdCanvas, "mount creates 1024x768 canvas");
const before = drawCalls;
a.render();
A(drawCalls > before, "render draws both displays (" + (drawCalls - before) + " calls)");

b.setState({ alt: 5500, hdg: 270 });
A(a.state.alt === 828 && b.state.alt === 5500, "state does not bleed between instances");
A(fetches === 0, "no weather fetch unless asked");
A(typeof globalThis.S === "undefined" && typeof globalThis.drawPFD === "undefined" &&
  typeof globalThis.KNOBS === "undefined" && typeof globalThis.PFD_SOFT === "undefined",
  "no globals leaked");

A(a.softkeyLabels("PFD").length === 12 && a.softkeyLabels("MFD").length === 12, "softkey labels");
a.softkey("MFD", 2); a.key("FPL"); a.key("FPL");
a.knob("HDG", 5); A(a.state.hdgBug === 365 % 360 || a.state.hdgBug === 5, "knob HDG steps bug");
a.knob("BARO", -2); A(Math.abs(a.state.baro - 29.90) < 1e-9, "knob BARO steps 0.01");
a.afcs("FD"); a.step(1 / 40);
A(true, "softkey/key/afcs/step do not throw");

// Core entry: no bundled data, host waypoints still work.
const core = await import("../dist/core.js");
const c = core.createG1000();
c.setFlightPlan([{ id: "HOME", lat: 51.47, lon: -0.45 }, { id: "AWAY", lat: 51.15, lon: -0.18 }]);
c.setState({ lat: 51.4, lon: -0.4, alt: 2000, hdg: 90, trk: 90, ias: 100 });
c.mountPFD(new El("div")); c.mountMFD(new El("div")); c.render();
A(true, "core entry renders outside bundled data region");

// Charts entry is opt-in and registers.
const charts = await import("../dist/charts.js");
const apts = a.registerCharts(charts);
A(apts.includes("KCDW"), "charts register (" + apts.join(",") + ")");
a.render();
A(true, "render with charts registered");
// No signal: no deviation bar or TO/FROM; NO DATA in the bearing windows [guide p57-62].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, t.fillStyle, ...args]); }) });
  const x = createG1000();
  const images = (sx, sy, sw, sh) => drawn.filter(([k, , , ...at]) => k === "drawImage" && [sx, sy, sw, sh].every((v, i) => at[i] === v)).length;
  const draw = patch => { x.setState(patch); drawn.length = 0; x.drawPFD(ctx);
    return { bar: images(0, 153.6, 64, 204.8), windows: images(99.84, 65.28, 156.16, 62.72), pointers: images(0, 419.84, 64, 92.16),
      yellow: drawn.filter(([k, col, bx, by, w, h]) => k === "fillRect" && col === "#FFFF00" && h > 15 && w > 20 && by > 28 && by < 56).length }; };
  x.setFlightPlan(["KCDW", "KTEB"]);
  let d = draw({ cdiSource: "VOR1", brgSrc: ["NAV1", "GPS"] });
  A(d.bar === 1 && d.windows === 2 && d.pointers === 2, "VOR received: deviation bar, two bearing windows");
  x.state.nav[0].a = 117.95; d = draw({});
  A(d.bar === 0 && d.windows === 2 && d.pointers === 1, "VOR not received: no bar, no NAV1 pointer, window stays");
  d = draw({ brgSrc: ["OFF", "GPS"] });
  A(d.windows === 1 && d.pointers === 1, "bearing OFF: window removed");
  x.setFlightPlan([]); d = draw({ cdiSource: "GPS" });
  A(d.bar === 0 && d.windows === 1 && d.pointers === 0, "GPS without a waypoint: no bar, window stays");
  x.state.afcs.rollLost = "VOR1"; A(draw({}).yellow === 1, "lost mode on yellow");
}


// Global (CDN) build.
const win = {};
const code = fs.readFileSync(new URL("../dist/index.global.js", import.meta.url), "utf8");
new Function("window", "document", code)(win, globalThis.document);
A(typeof win.G1000Trainer?.createG1000 === "function", "global build exposes window.G1000Trainer");
const g = win.G1000Trainer.createG1000();
g.mountPFD(new El("div")); g.render();
A(true, "global build instance renders");

a.destroy(); b.destroy(); c.destroy(); g.destroy();
A(pfdCanvas.removed === true, "destroy removes created canvases");
console.log("ALL PACKAGE TESTS PASS");
