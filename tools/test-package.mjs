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

// Airplanes: the built-in ones, or your own.
{
  const g = createG1000(), throws = fn => { try { fn(); return null; } catch (e) { return e instanceof TypeError ? e.message : "wrong error " + e; } };
  const mine = { ...g.aircraft("172S"), id: "172R" };
  mine.speeds = { vr: 55, vx: 60, vy: 79, vglide: 65 };
  A(g.setAircraft(mine) === true && g.state.aircraft === "172R" && g.state.refs.vy === 79, "setAircraft takes your own airplane");
  g.mountPFD(new El("div")); g.mountMFD(new El("div"));
  for (const page of ["ENGINE", "LEAN", "SYSTEM"]) { g.state.mfd.eis = page; g.render(); }
  g.step(1 / 40);
  A(createG1000({ aircraft: mine }).state.aircraft === "172R", "createG1000 takes your own airplane");
  A(b.setAircraft("172R") === false && b.aircraft("172R") === null, "your airplane stays in its instance");
  g.aircraft("172S").speeds.vy = 1;
  A(g.aircraft("172S").speeds.vy === 74, "aircraft() hands out a copy");
  const without = key => { const c = g.aircraft("172S"); delete c[key]; return { ...c, id: "X" }; };
  for (const key of ["speeds", "asi", "cylinders", "fuel", "gauges", "eis", "performance"])
    A(throws(() => g.setAircraft(without(key)))?.includes(key), "refused without " + key + ": " + throws(() => g.setAircraft(without(key))));
  A(throws(() => g.setAircraft({ ...mine, id: "" })) !== null, "refused without an id");
  A(throws(() => g.setAircraft({ ...mine, eis: { ENGINE: [["man", 6]] } }))?.includes("gauges.man"), "refused when a page shows a gauge that is not described");
  A(throws(() => g.setAircraft({ ...mine, eis: { ENGINE: [["torque", 6]] } }))?.includes("torque"), "refused with a gauge the EIS cannot draw");
  A(throws(() => g.setAircraft({ ...mine, performance: { ...mine.performance, power: [[0.5, 100, 2300, 8]] } }))?.includes("performance"), "refused when the power table does not run from 0 to 1");
  A(g.state.aircraft === "172R", "a refused airplane changes nothing");
}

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
