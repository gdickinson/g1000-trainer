// Seeded fuzz + endurance invariants for the legacy G1000 trainer.
//
//   node tools/test-fuzz.mjs                      fast CI run (default)
//   node tools/test-fuzz.mjs --seed=7 --ops=50000 one fuzz seed, more ops
//   node tools/test-fuzz.mjs --endurance-hours=4  simulated endurance only
//   node tools/test-fuzz.mjs --fuzz-only|--endurance-only
//
// The fuzz drives only pilot-reachable inputs (softkeys, every registered
// knob turn/push, right keys, AFCS/audio keys, keyboard, failure toggles,
// aircraft select) from a seeded PRNG, stepping the sim and rendering
// frames along the way, and checks state invariants after every action.
// A failure prints the seed, op index and the last actions so the exact
// sequence replays with --seed=<n> --ops=<op+1>.
// The endurance run flies straight and level for the requested sim hours
// (CI default 1 h to stay fast; the full check is --endurance-hours=4) and checks
// clock/timer/trip/fuel/engine-hours accounting and heading/altitude drift
// against the distance actually flown. No wall-clock waiting: stepSim is
// called with <=0.25 s slices (its 10-substep cap), so sim time is exact.
import fs from "fs";

const arg = (name, dflt) => {
  const a = process.argv.find(x => x.startsWith("--" + name + "="));
  return a ? a.split("=")[1] : dflt;
};
const ENDURANCE_HOURS = parseFloat(arg("endurance-hours", "1"));
const OPS = parseInt(arg("ops", "6000"), 10);
const SEEDS = [parseInt(arg("seed", "1"), 10)]; // CI: one seed; sweep more with --seed=N
const FUZZ_ONLY = process.argv.includes("--fuzz-only");
const ENDURANCE_ONLY = process.argv.includes("--endurance-only");

// --- DOM/canvas stubs (same shape as app/harness.mjs) ---
function ctx2d() {
  return new Proxy(
    { canvas: null, measureText: () => ({ width: 10 }),
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }) },
    { get(t, k) { if (k in t) return t[k]; return () => {}; },
      set(t, k, v) { t[k] = v; return true; } });
}
class El {
  constructor(t) {
    this.tag = t; this.children = []; this.style = {}; this.className = "";
    this._listeners = {}; this.dataset = {};
    this.classList = { add() {}, remove() {}, toggle() {} };
  }
  appendChild(c) { this.children.push(c); return c; }
  addEventListener(n, f) { (this._listeners[n] ??= []).push(f); }
  getContext() { return ctx2d(); }
  querySelectorAll() { return []; }
  setAttribute() {}
  click() {} focus() {} blur() {} remove() {}
  getBoundingClientRect() { return { width: 100, height: 100, left: 0, top: 0 }; }
}
const byId = {}; let rafCb = null;
global.document = {
  getElementById(id) {
    if (id === "units") return byId.units ??= Object.assign(new El("div"),
      { appendChild(c) { this.children.push(c); byId[c.id] = c; return c; } });
    if (!byId[id]) { const e = new El("div"); e.id = id; byId[id] = e; }
    return byId[id];
  },
  createElement(t) { return new El(t); },
};
const winListeners = {};
global.window = { addEventListener(n, f) { (winListeners[n] ??= []).push(f); }, __raf: null };
global.document.body = new El("body");
global.performance = { now: () => 0 };
global.requestAnimationFrame = cb => { rafCb = cb; };
global.G1000_VARIANT = "public";
const stripVariant = s => s.replace(/\/\*@full-only\*\/[\s\S]*?\/\*@\/full-only\*\//g, "");
const readApp = f => fs.readFileSync(new URL("../app/" + f, import.meta.url), "utf8");
eval(["font-public.js", "textures-public.js", "aircraft.js","voice-clips.js","audio-synth.js", "state.js", "data-faa.js",
  "data-map.js", "data-obstacles.js","data-airports.js", "wx.js", "charts-data.js", "pfd.js", "eis.js",
  "mfd.js", "wpt.js", "aux-pages.js", "nrst.js", "svt.js", "topo.js", "navmap.js",
  "wxmap.js", "bezel.js", "main.js", "mobile.js"].map(f => stripVariant(readApp(f))).join("\n"));
const api = global.__G1000 || global.window.__G1000;
if (!api) throw new Error("no __G1000");
const S = api.S;
api.startSim();

let frameNow = 0;
function renderFrame() {
  const cb = rafCb; rafCb = null;
  if (cb) { frameNow += 100; cb(frameNow); }
}
const keydown = (key, shiftKey = false) => {
  for (const f of (winListeners.keydown || [])) f({ key, shiftKey, preventDefault() {} });
};
const keyup = key => {
  for (const f of (winListeners.keyup || [])) f({ key, preventDefault() {} });
};

// --- invariants ---
class InvariantError extends Error {}
const bad = msg => { throw new InvariantError(msg); };
const inRange = (v, lo, hi, name) => {
  if (!(typeof v === "number" && v >= lo && v <= hi))
    bad(name + "=" + v + " outside [" + lo + "," + hi + "]");
};
function finiteScan(root) {
  const seen = new Set(); const stack = [[root, "S"]];
  while (stack.length) {
    const [v, path] = stack.pop();
    if (typeof v === "number") { if (!Number.isFinite(v)) bad(path + "=" + v + " not finite"); continue; }
    if (!v || typeof v !== "object" || seen.has(v)) continue;
    seen.add(v);
    if (v instanceof Date) { if (!Number.isFinite(v.getTime())) bad(path + " invalid Date"); continue; }
    if (Array.isArray(v) && v.length > 5000) bad(path + " array length " + v.length);
    for (const k of Object.keys(v)) stack.push([v[k], path + "." + k]);
  }
}
const ROLL_MODES = ["", "ROL", "HDG", "GPS", "VOR1", "VOR2", "LOC1", "LOC2", "BC", "GA"];
const PITCH_MODES = ["", "PIT", "ALT", "ALTS", "VS", "FLC", "VNV", "VPTH", "GS", "GP", "GA"];
function checkInvariants(full) {
  finiteScan(S);
  inRange(S.lat, -90, 90, "lat"); inRange(S.lon, -180, 180, "lon");
  inRange(S.hdg, 0, 360, "hdg"); inRange(S.trk, 0, 360, "trk");
  inRange(S.hdgBug, 0, 360, "hdgBug"); inRange(S.crs, 0, 360, "crs");
  inRange(S.altTrue, -1000, 20000, "altTrue");
  inRange(S.ias, 0, 220, "ias"); inRange(S.tas, 0, 240, "tas"); inRange(S.gs, 0, 300, "gs");
  inRange(S.pitch, -45, 45, "pitch"); inRange(S.roll, -65, 65, "roll");
  inRange(S.throttle, 0, 1, "throttle"); inRange(S.baro, 28.1, 31, "baro");
  inRange(S.altBug, 0, 15000, "altBug");
  if (!(S.time >= 0)) bad("time=" + S.time);
  for (const [i, c] of S.com.entries()) { inRange(c.a, 118, 136.975, "com" + i + ".a"); inRange(c.s, 118, 136.975, "com" + i + ".s"); }
  for (const [i, n] of S.nav.entries()) { inRange(n.a, 108, 117.95, "nav" + i + ".a"); inRange(n.s, 108, 117.95, "nav" + i + ".s"); }
  if (!/^[0-7]{4}$/.test(String(S.xpdr.code).padStart(4, "0")) || S.xpdr.code > 7777)
    bad("xpdr.code=" + S.xpdr.code);
  if (S.xpdr.entry != null && !/^[0-7]{0,4}$/.test(S.xpdr.entry)) bad("xpdr.entry=" + S.xpdr.entry);
  const ac = api.AIRCRAFT[S.aircraft];
  if (!ac) bad("aircraft=" + S.aircraft);
  const e = S.engine;
  inRange(e.fuelL, 0, ac.gauges.fuel.scale[1], "fuelL");
  inRange(e.fuelR, 0, ac.gauges.fuel.scale[1], "fuelR");
  if (e.galRem != null) inRange(e.galRem, 0, ac.fuel.full, "galRem");
  if (!(e.fuelUsed >= 0)) bad("fuelUsed=" + e.fuelUsed);
  if (!(e.engHrs >= 0)) bad("engHrs=" + e.engHrs);
  if (!Array.isArray(S.fpl) || !S.fpl.every(x => typeof x === "string" && x.length))
    bad("fpl=" + JSON.stringify(S.fpl));
  inRange(S.fplActive, 0, Math.max(S.fpl.length - 2, 0), "fplActive");
  for (const u of ["PFD", "MFD"]) inRange(S.fplCur[u].fplCursor, 0, S.fpl.length, u + ".fplCursor");
  for (const k of Object.keys(S.mfd.legAlt))
    if (!(+k >= 0 && +k < S.fpl.length)) bad("legAlt key " + k + " fpl len " + S.fpl.length);
  inRange(S.mfd.rangeIdx, 0, api.RANGE_STEPS.length - 1, "rangeIdx");
  if (!ROLL_MODES.includes(S.afcs.rollCoupled)) bad("rollCoupled=" + S.afcs.rollCoupled);
  if (!PITCH_MODES.includes(S.afcs.pitchCoupled)) bad("pitchCoupled=" + S.afcs.pitchCoupled);
  if (S.afcs.ap && !S.afcs.fd) bad("AP on with FD off");
  for (const f of api.SETUP_FIELDS)
    if (!f.opts.includes(S.setup[f.key])) bad("setup." + f.key + "=" + S.setup[f.key] + " not in " + f.opts);
  if (S.wpe && S.wpe.use === "DTO" && !(S.dtoWin && S.dtoWin.unit === S.wpe.unit))
    bad("wpe DTO entry on " + S.wpe.unit + " with dtoWin=" + JSON.stringify(S.dtoWin));
  if (!Array.isArray(S.alerts) || !S.alerts.every(x => typeof x === "string")) bad("alerts not strings");
  if (new Set(S.alerts).size !== S.alerts.length) bad("duplicate alerts " + JSON.stringify(S.alerts));
  if (full) {
    for (const [name, labs] of [["pfd", api.pfdSoftLabels()], ["mfd", api.mfdSoftLabels()]]) {
      if (!Array.isArray(labs) || labs.length > 12 || !labs.every(x => typeof x === "string"))
        bad(name + "SoftLabels=" + JSON.stringify(labs));
    }
  }
}

// --- endurance: straight and level, exact sim-time accounting ---
function endurance(hours) {
  // Fresh cruise state regardless of what ran before.
  api.setAircraft("182T");
  Object.assign(S, { lat: 40.895, lon: -74.30, hdg: 90, trk: 90, hdgBug: 90,
    alt: 5500, altTrue: 5500, altBug: 5500,
    throttle: 0.62, paused: false, ail: 0, ele: 0, pitch: 2, roll: 0,
    directTo: null, obs: false });
  S.baro = 29.92;
  Object.assign(S.afcs, { ap: true, fd: true, rollCoupled: "HDG", pitchCoupled: "ALT", altRef: 5500 });
  S.engine.fuelL = S.engine.fuelR = 30; S.engine.galRem = 60; S.engine.fuelUsed = 0;
  S.timer = { running: true, elapsed: 0, mode: "UP", preset: 0 };
  S.mfd.trip.tripTime = 0; S.mfd.trip.tripOdo = 0; S.mfd.util.timer = 0;
  // Clock: the displayed date must be the date of the displayed time, in
  // whichever zone is selected, across a midnight rollover.
  const savedFmt = S.setup.timeFmt, savedOff = S.setup.timeOff;
  for (const [fmt, off, iso, wantDate, wantTime] of [
    ["UTC", "-05:00", "2026-12-28T04:30:00Z", "28-DEC-26", "04:30UTC"],
    ["LOCAL 24H", "-05:00", "2026-12-28T04:30:00Z", "27-DEC-26", "23:30"],
    ["LOCAL 12H", "-05:00", "2026-12-28T04:30:00Z", "27-DEC-26", "11:30PM"],
    ["LOCAL 24H", "-04:00", "2026-01-01T03:30:00Z", "31-DEC-25", "23:30"],
  ]) {
    S.setup.timeFmt = fmt; S.setup.timeOff = off;
    const k = api.clockStrings(new Date(iso));
    if (k.date !== wantDate || k.time !== wantTime)
      bad("clock " + fmt + " " + off + " " + iso + " -> " + k.date + " " + k.time +
          ", want " + wantDate + " " + wantTime);
  }
  S.setup.timeFmt = savedFmt; S.setup.timeOff = savedOff;
  // Longitude wraps at the antimeridian (position integration drift class).
  const cross = api.destPt({ lat: 0, lon: 179.9 }, 103, 60); // ~true east at NY magvar
  if (!(cross.lon >= -180 && cross.lon < -178))
    bad("destPt across antimeridian lon=" + cross.lon);
  if (Math.abs(api.distNm({ lat: 0, lon: 179.9 }, cross) - 60) > 0.5)
    bad("destPt/distNm roundtrip " + api.distNm({ lat: 0, lon: 179.9 }, cross));

  const t0 = S.time, eng0 = S.engine.engHrs, lat0 = S.lat, lon0 = S.lon;
  const totalSec = Math.round(hours * 3600);
  let ffIntegral = 0; // gallons, from the ff the sim itself reports
  const slice = 0.25; // stepSim caps at 10 substeps of 1/40 s per call
  for (let t = 0; t < totalSec; t += slice) {
    ffIntegral += S.engine.ff * slice / 3600;
    api.stepSim(slice);
    if (Math.round(t / slice) % 14400 === 0) checkInvariants(false); // hourly
  }
  const dt = S.time - t0;
  if (Math.abs(dt - totalSec) > 0.1) bad("sim time drift: " + dt + "s for " + totalSec + "s stepped");
  if (Math.abs(S.timer.elapsed - totalSec) > 0.1) bad("timer drift: " + S.timer.elapsed + " vs " + totalSec);
  if (Math.abs(S.mfd.trip.tripTime - totalSec) > 0.1) bad("tripTime drift: " + S.mfd.trip.tripTime);
  if (Math.abs(S.mfd.util.timer - totalSec) > 0.1) bad("util timer drift: " + S.mfd.util.timer);
  const engDelta = S.engine.engHrs - eng0;
  if (Math.abs(engDelta - hours) > 0.02) bad("ENG HRS advanced " + engDelta.toFixed(3) + "h in " + hours + "h");
  const e = S.engine;
  if (Math.abs(e.fuelUsed - ffIntegral) > 0.05)
    bad("fuelUsed " + e.fuelUsed.toFixed(3) + " vs integral of ff " + ffIntegral.toFixed(3));
  if (Math.abs(e.galRem + e.fuelUsed - 60) > 0.05)
    bad("galRem+fuelUsed=" + (e.galRem + e.fuelUsed).toFixed(3) + ", started 60");
  if (Math.abs(e.fuelL + e.fuelR - e.galRem) > 0.05)
    bad("fuelL+fuelR=" + (e.fuelL + e.fuelR).toFixed(3) + " vs galRem " + e.galRem.toFixed(3));
  if (Math.abs(e.fuelL - e.fuelR) > 0.1) bad("tank imbalance L/R " + e.fuelL + "/" + e.fuelR);
  // Drift: heading/altitude held, and the position moved the distance the
  // trip odometer claims (no position integration drift).
  const hdgErr = Math.abs(((S.hdg - 90 + 540) % 360) - 180);
  if (hdgErr > 3) bad("heading drifted to " + S.hdg.toFixed(1) + " (bug 90)");
  if (Math.abs(S.alt - 5500) > 150) bad("altitude drifted to " + Math.round(S.alt) + " (bug 5500)");
  const flown = api.distNm({ lat: lat0, lon: lon0 }, { lat: S.lat, lon: S.lon });
  if (Math.abs(flown - S.mfd.trip.tripOdo) > Math.max(2, flown * 0.02))
    bad("position moved " + flown.toFixed(1) + "NM but trip odo says " + S.mfd.trip.tripOdo.toFixed(1));
  checkInvariants(true); renderFrame();
  console.log("ok - endurance " + hours + "h: sim " + dt.toFixed(1) + "s, timer " +
    S.timer.elapsed.toFixed(1) + "s, ENG HRS +" + engDelta.toFixed(2) + "h, fuel used " +
    e.fuelUsed.toFixed(2) + " gal (ff integral " + ffIntegral.toFixed(2) + "), rem " +
    e.galRem.toFixed(2) + ", hdg " + S.hdg.toFixed(1) + ", alt " + Math.round(S.alt) +
    ", flown " + flown.toFixed(1) + "NM vs odo " + S.mfd.trip.tripOdo.toFixed(1));
}

// --- seeded fuzz ---
const mulberry32 = seed => () => {
  seed |= 0; seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
const AFCS_KEYS = ["AP", "FD", "HDG", "ALT", "NAV", "VNV", "APR", "BC", "VS", "UP", "FLC", "DN", "YD", "GA", "AP DISC"];
const AUDIO_KEYS = ["COM1 MIC", "COM2 MIC", "COM1", "COM2", "PA", "SPKR", "MKR/MUTE",
  "HI SENS", "DME", "ADF", "NAV1", "NAV2", "MAN SQ", "PLAY", "PILOT", "COPLT", "DISPLAY BACKUP"];
const RKEYS = ["D→", "MENU", "FPL", "PROC", "CLR", "ENT"];
const KEYS = [..."abcdefghijklmnopqrstuvwxyz0123456789",
  "Enter", "Escape", "Backspace", "Delete", " ", "/", "-",
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
function fuzz(seed, ops) {
  const rnd = mulberry32(seed);
  const pick = arr => arr[Math.floor(rnd() * arr.length)];
  const dir = () => rnd() < 0.5 ? -1 : 1;
  const knobs = globalThis.KNOBS || [];
  if (knobs.length < 10) bad("KNOBS registry only " + knobs.length);
  const history = [];
  for (let op = 0; op < ops; op++) {
    const r = rnd(); let what;
    try {
      if (r < 0.22) { const u = pick(["PFD", "MFD"]), i = Math.floor(rnd() * 12);
        what = "softkey " + u + " " + i; api.onSoftkey(u, i); }
      else if (r < 0.42) { const k = pick(knobs), d = dir(), ring = k.dual && rnd() < 0.5 ? "outer" : "inner";
        what = "knob " + k.unit + " " + k.label.split(" —")[0] + " " + ring + " " + d;
        k.turn(d, ring, false); }
      else if (r < 0.48) { const k = pick(knobs);
        what = "knob push " + k.unit + " " + k.label.split(" —")[0];
        if (k.pushFn) k.pushFn(); if (k.dblFn && rnd() < 0.3) k.dblFn(); }
      else if (r < 0.56) { const lab = pick(RKEYS), pfd = rnd() < 0.5;
        what = "rightKey " + (pfd ? "PFD" : "MFD") + " " + lab; api.rightKey(lab, pfd); }
      else if (r < 0.62) { const k = pick(AFCS_KEYS); what = "afcs " + k; api.afcsPress(k); }
      else if (r < 0.66) { const k = pick(AUDIO_KEYS); what = "audio " + k; api.audioPress(k); }
      else if (r < 0.68) { const d = dir(); what = "audioKnob " + d;
        api.audioKnob(d, rnd() < 0.5); if (rnd() < 0.3) api.audioKnobPush(); }
      else if (r < 0.82) { const k = pick(KEYS), sh = rnd() < 0.15;
        what = "key " + k + (sh ? "+shift" : ""); keydown(k, sh); if (k.startsWith("Arrow")) keyup(k); }
      else if (r < 0.86) { const k = pick(["COM1", "COM2", "NAV1", "NAV2"]);
        what = "swap " + k; api.swapFreq(k); }
      else if (r < 0.89) { const k = pick(api.FAIL_NAMES), on = rnd() < 0.5;
        what = "fail " + k + "=" + on; api.setFail(k, on); }
      else if (r < 0.91) { const a = pick(Object.keys(api.AIRCRAFT));
        what = "aircraft " + a; api.setAircraft(a); }
      else if (r < 0.94) { what = "clr hold " + (rnd() < 0.5); api.clrPress(true, rnd() < 0.5); }
      else { const d = dir(), outer = rnd() < 0.5; what = "fmsTurn " + d + " outer=" + outer;
        api.fmsTurn(d, outer); }
      history.push(op + ": " + what);
      if (history.length > 40) history.shift();
      // Let the sim run a little between inputs, render periodically:
      // draw code over fuzzed state is where crashes hide.
      if (op % 3 === 0) api.stepSim(0.05);
      checkInvariants(op % 25 === 0);
      if (op % 50 === 49) { renderFrame(); checkInvariants(true); }
    } catch (err) {
      console.error("FUZZ FAILURE seed=" + seed + " op=" + op + " action=" + what);
      console.error("replay: node tools/test-fuzz.mjs --seed=" + seed + " --ops=" + (op + 1) + " --fuzz-only");
      console.error("last actions:\n  " + history.join("\n  "));
      throw err;
    }
  }
  renderFrame(); checkInvariants(true);
  console.log("ok - fuzz seed " + seed + ": " + ops + " ops, invariants held" +
    " (page " + S.mfd.page + ", fpl " + S.fpl.length + " wpts, alerts " + S.alerts.length + ")");
}

const tStart = Date.now();
if (!FUZZ_ONLY) endurance(ENDURANCE_HOURS);
if (!ENDURANCE_ONLY) for (const seed of SEEDS) fuzz(seed, OPS);
console.log("ok - fuzz/endurance suite in " + ((Date.now() - tStart) / 1000).toFixed(1) + "s");
process.exit(0); // app timers (WX refresh etc.) must not hold CI open
