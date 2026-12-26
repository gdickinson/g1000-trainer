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
A(a.state.crs === 193, "flight plan sets the course pointer to the DTK (" + a.state.crs + ")");
a.setState({ crs: 200 }); a.knob("CRS", 5);
A(a.state.crs === 200, "host crs kept, CRS knob leaves the GPS DTK alone");
a.setState({ cdiSource: "VOR1" }); a.knob("CRS", 5);
A(a.state.crs === 205, "CRS knob sets the VOR course");
a.setState({ cdiSource: "GPS" });

// Aircraft symbol [guide Fig 2-1]: short outboard bars well clear of the
// wings, the wings 120 px to each side, the command bars wider than them.
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, ...args]); }) });
  const s = createG1000(); s.state.afcs.fd = true; s.drawPFD(ctx);
  const image = (w, h) => drawn.find(([k, , , , iw, ih]) => k === "drawImage" && iw === w && ih === h);
  const wings = image(244, 33), bar = image(46, 10), cue = image(282, 33);
  A(wings && bar && cue, "aircraft symbol: wings, outboard bars and command bars drawn");
  A(wings[2] + wings[4] / 2 === 460 && bar[2] + bar[4] < wings[2] - 30, "aircraft symbol centred, bars clear of the wings");
}

const pfdHost = new El("div"), mfdHost = new El("div");
const pfdCanvas = a.mountPFD(pfdHost), mfdCanvas = a.mountMFD(mfdHost);
A(pfdCanvas.width === 1024 && pfdCanvas.height === 768 && pfdHost.children[0] === pfdCanvas, "mount creates 1024x768 canvas");
// Vspeed flags: tags pointing at their speed on the tape [guide Fig 2-3].
{
  const v = createG1000(), tips = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => k === "moveTo" ? (x, y) => { if (x === 243) tips.push(Math.round(y)); } : t[k] });
  v.setState({ ias: 70 }); Object.assign(v.state.refs, { vr: 60, vx: 65, vy: 80, vglide: 75 });
  v.drawPFD(ctx);
  A(tips.join() === "286,257,171,200", "Vspeed flags point at their speeds: " + tips);
  v.state.refs.on.vx = false; tips.length = 0; v.drawPFD(ctx);
  A(tips.length === 3, "a flag turned off is not drawn");
}

const before = drawCalls;
a.render();
A(drawCalls > before, "render draws both displays (" + (drawCalls - before) + " calls)");

// The VSI pointer has one shape, with or without digits in it [guide Fig 2-1].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, ...args]); }) });
  const vsi = createG1000();
  const pointer = vs => {
    vsi.setState({ vs }); drawn.length = 0; vsi.drawPFD(ctx);
    const y = 228 - vs * 0.06952, i = drawn.findIndex(([k, x, py]) => k === "moveTo" && x === 811 && Math.abs(py - y) < 0.01);
    return drawn.slice(i, i + 5).map(([, x, py]) => [x, Math.round((py - y) * 10) / 10].join()).join(" ");
  };
  A(pointer(0) === pointer(500) && /878/.test(pointer(0)), "VSI pointer keeps its shape without digits");
}

b.setState({ alt: 5500, hdg: 270 });
A(a.state.alt === 828 && b.state.alt === 5500, "state does not bleed between instances");
{
  // A host that logs only some engine values sends only those.
  const e = createG1000(), man = e.state.engine.man;
  e.setState({ engine: { rpm: 2300 } });
  A(e.state.engine.rpm === 2300 && e.state.engine.man === man, "setState merges engine values");
  for (const page of [null, "LEAN", "SYSTEM"]) { e.state.mfd.eis = page; e.drawMFD(ctx2d()); }
  A(true, "MFD draws every EIS page after a partial engine patch");
}
A(fetches === 0, "no weather fetch unless asked");
A(typeof globalThis.S === "undefined" && typeof globalThis.drawPFD === "undefined" &&
  typeof globalThis.KNOBS === "undefined" && typeof globalThis.PFD_SOFT === "undefined",
  "no globals leaked");

// The crosstrack error shows only with the CDI past full scale [guide Fig 2-19].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, ...args]); }) });
  const x = createG1000();
  x.setFlightPlan([{ id: "SOUTH", lat: 40, lon: -74 }, { id: "NORTH", lat: 41, lon: -74 }]);
  const box = nm => { // nm right of the leg
    x.setState({ lat: 40.5, lon: -74 + nm / 60 / Math.cos(40.5 * Math.PI / 180), hdg: 0, trk: 0, crs: 0, phase: "ENR", cdiSource: "GPS" });
    x.state.setup.cdiSel = "AUTO";
    drawn.length = 0; x.drawPFD(ctx);
    return drawn.some(([k, bx, by, w, h]) => k === "fillRect" && bx === 407 && w === 99 && h === 22);
  };
  A(!box(0) && !box(1.9), "no XTK with the CDI on the scale");
  A(box(2.1), "XTK with the CDI past two dots");
}

A(a.softkeyLabels("PFD").length === 12 && a.softkeyLabels("MFD").length === 12, "softkey labels");
// The last digits have a taller window than the rest [guide Fig 2-1, 2-3],
// and the altitude tape a tick every 20 ft [guide p. 53].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, ...args]); }) });
  const t = createG1000(); t.setState({ alt: 5000, ias: 115 }); t.drawPFD(ctx);
  const corner = (x, y) => drawn.some(([k, px, py]) => k === "lineTo" && px === x && py === y);
  A(corner(771, 195) && corner(804, 262), "altimeter window: taller for the last two digits");
  drawn.length = 0; t.setState({ alt: 12340 }); t.drawPFD(ctx);
  const dots = drawn.filter(([k, x, y, w, h]) => k === "fillRect" && w === 1 && h === 1 && x > 720 && x < 803 && y > 280 && y < 397).map(([, x, y]) => Math.round(x) + "," + Math.round(y));
  A(dots.length > 100 && new Set(dots).size === dots.length, "altitude tape: labels above 10,000 ft do not overlap");
  A(corner(205, 195) && corner(227, 262), "airspeed window: taller for the last digit");
}

a.softkey("MFD", 2); a.key("FPL"); a.key("FPL");
a.knob("HDG", 5); A(a.state.hdgBug === 365 % 360 || a.state.hdgBug === 5, "knob HDG steps bug");
a.knob("BARO", -2); A(Math.abs(a.state.baro - 29.90) < 1e-9, "knob BARO steps 0.01");
a.afcs("FD"); a.step(1 / 40);
A(true, "softkey/key/afcs/step do not throw");

// Inconsolata is the default face; noto remains available, same layout.
{
  const pixels = font => {
    let lit = 0; const boxes = [];
    const fillRect = (x, y, w, h) => { if (w === 1 && h === 1) lit++; else boxes.push([x, y, w, h].map(v => Math.round(v * 10)).join()); };
    const ctx = new Proxy(ctx2d(), { get: (t, k) => (k === "fillRect" ? fillRect : k in t ? t[k] : () => {}) });
    createG1000(font && { font }).drawPFD(ctx);
    return { lit, boxes: boxes.join(" ") };
  };
  const plain = pixels(), noto = pixels("noto"), other = pixels("inconsolata");
  A(plain.lit === other.lit, "default font is inconsolata");
  A(noto.lit > 1000 && noto.lit !== plain.lit, "font option changes the letters (" + plain.lit + " -> " + noto.lit + " pixels)");
  A(noto.boxes === plain.boxes, "font option moves no box");
  let error; try { createG1000({ font: "arial" }); } catch (e) { error = e; }
  A(error instanceof TypeError, "unknown font is refused");
}

// Core entry: no bundled data, host waypoints still work.
const core = await import("../dist/core.js");
const c = core.createG1000();
c.setFlightPlan([{ id: "HOME", lat: 51.47, lon: -0.45 }, { id: "AWAY", lat: 51.15, lon: -0.18 }]);
c.setState({ lat: 51.4, lon: -0.4, alt: 2000, hdg: 90, trk: 90, ias: 100 });
c.mountPFD(new El("div")); c.mountMFD(new El("div")); c.render();
A(true, "core entry renders outside bundled data region");
// No active waypoint: dashes for the DTK, not a course.
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, t.fillStyle, ...args]); }) });
  const x = createG1000();
  const value = () => { drawn.length = 0; x.drawPFD(ctx); // rows of magenta ink in the box
    return new Set(drawn.filter(([k, col, bx, by]) => k === "fillRect" && col === "#FF00FF" && bx > 595 && bx < 643 && by > 371 && by < 398).map(d => d[3])).size; };
  x.setFlightPlan(["KCDW", "KTEB"]); const digits = value();
  x.setFlightPlan([]); const dashes = value();
  A(digits > 5 && dashes > 0 && dashes <= 3, "DTK digits with a waypoint, dashes without (" + digits + "/" + dashes + " rows)");
}


// Vertical deviation: above the path the diamond sits below the middle of
// the scale (y 228.5), "like a glideslope needle" [guide p. 56].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, ...args]); }) });
  const ils = createG1000();
  ils.setFlightPlan([{ id: "FAFIX", lat: 40, lon: -74 }, { id: "RWYXX", lat: 40.08, lon: -74, elev: 0 }]);
  Object.assign(ils.state.proc, { active: true, loaded: { APR: { name: "ILS RWY 36", faf: "FAFIX", mapIdx: 1, missed: [] } } });
  ils.state.nav[0].a = 110.3;
  const path = 50 + 60 * 0.08 * 6076 * Math.tan(3 * Math.PI / 180);
  const diamondAt = alt => {
    ils.setState({ lat: 40, lon: -74, alt, hdg: 0, trk: 0, crs: 0, cdiSource: "VOR1" });
    drawn.length = 0; ils.drawPFD(ctx);
    const d = drawn.find(([k, , , , w, h]) => k === "drawImage" && w === 17.25 && h === 21.7);
    return d[3] + d[5] / 2;
  };
  A(diamondAt(path + 250) > 228.5, "above the glideslope the diamond is below centre");
  A(diamondAt(path - 250) < 228.5, "below the glideslope the diamond is above centre");
}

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
// The active frequency of the CDI's receiver is green, both white on GPS [guide p113].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, t.fillStyle, ...args]); }) });
  const x = createG1000();
  const green = cdiSource => { x.setState({ cdiSource }); drawn.length = 0; x.drawPFD(ctx);
    return [0, 28].map(y => drawn.some(([k, col, bx, by]) => k === "fillRect" && col === "#00FF00" && bx > 140 && bx < 218 && by >= y && by < y + 27)).join(); };
  A(green("GPS") === "false,false", "GPS: both NAV frequencies white");
  A(green("VOR1") === "true,false" && green("VOR2") === "false,true", "VOR1/VOR2: its own frequency green");
}


a.destroy(); b.destroy(); c.destroy(); g.destroy();
A(pfdCanvas.removed === true, "destroy removes created canvases");
console.log("ALL PACKAGE TESTS PASS");
