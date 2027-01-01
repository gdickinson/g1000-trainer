// State-space smoke matrix for the legacy G1000 trainer.
//
//   node tools/test-smoke-matrix.mjs
//
// Renders ONE frame (PFD + MFD, via the real rAF frame path) for a
// pairwise-sampled cross of the display state space and asserts each
// frame draws text and does not throw:
//
//   aircraft   172S / 182T / DA40                       (3)
//   MFD page   FMS_GROUPS pages + PROC                  (27)
//   PFD softkey page  PFD_SOFT tree                     (10)
//   MFD softkey context  top / MAP / EIS x3 / GAL REM   (6)
//   failure    off / on                                 (2)
//   AFCS mode  annunciation presets, below              (16)
//
// The full cross is 3*27*10*6*2*16 = 155,520 frames; pairwise (all-pairs)
// sampling covers every pair of factor values in 432 frames -- the
// page x AFCS grid, with the remaining factors assigned greedily to
// cover their pairs (coverage is asserted, not assumed). That is the
// point of the test: a render crash that needs, say, DA40 + CHKLIST +
// a failure + GA annunciation is in the matrix even though no single
// factor value is exotic. Behaviour/cascades are harness + fuzz
// territory; this only proves the draw paths survive the combination.
//
// Failure identity is not a pairwise factor (44 names would force
// 27*45 = 1,215 frames): on-cases are assigned failure names greedily
// so every name renders on every aircraft and counts stay balanced
// (asserted below). Page-specific MFD softkey submenus (XM/WX/STRMSCP/
// TRAFFIC/FPL VIEW/chart), PFD windows and other states that only exist
// in one context are covered exhaustively in the supplement at the end,
// not pairwise -- a softkey state forced onto a page that never shows
// it would be nominal coverage only.
//
// States are forced, not driven: the AFCS preset is applied after the
// failure so annunciation draw paths render even where setFail would
// cascade the mode away, and PFD softkey page 9 (SYN VIS, DA40-only in
// the bezel tree) is rendered on the Cessnas too. The sim is paused, so
// the frame draws exactly the state set up (stepSim skips AFCS/time
// while paused) instead of capture logic reverting modes pre-draw.
import fs from "fs";

// --- DOM/canvas stubs (same shape as app/harness.mjs) ---
let fillTexts = 0;
function ctx2d() {
  return new Proxy(
    { canvas: null, measureText: () => ({ width: 10 }),
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }) },
    { get(t, k) {
        if (k in t) return t[k];
        return () => { if (k === "fillText") fillTexts++; };
      },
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
  addEventListener() {},
};
global.window = { addEventListener() {}, __raf: null };
global.document.body = new El("body");
global.performance = { now: () => 0 };
global.requestAnimationFrame = cb => { rafCb = cb; };
global.G1000_VARIANT = "public";
const stripVariant = s => s.replace(/\/\*@full-only\*\/[\s\S]*?\/\*\/full-only\*\//g, "");
const readApp = f => fs.readFileSync(new URL("../app/" + f, import.meta.url), "utf8");
eval(["font-public.js", "textures-public.js", "aircraft.js","voice-clips.js","audio-synth.js", "checklists.js",
  "state.js", "data-faa.js", "data-map.js", "data-obstacles.js","data-airports.js", "wx.js",
  "charts-data.js", "pfd.js", "eis.js", "mfd.js", "wpt.js", "aux-pages.js",
  "nrst.js", "svt.js", "topo.js", "navmap.js", "wxmap.js", "bezel.js",
  "main.js", "mobile.js"].map(f => stripVariant(readApp(f))).join("\n"));
const api = global.__G1000 || global.window.__G1000;
if (!api) throw new Error("no __G1000");
const S = api.S;
api.startSim();
S.paused = true; // freeze state: the frame must draw what was set up

const fail = msg => { throw new Error("ASSERT " + msg); };
const assert = (cond, msg) => { if (!cond) fail(msg); };

// --- factors (enumerated from the app where it exposes them) ---
const AIRCRAFT = ["172S", "182T", "DA40"];
assert(JSON.stringify(Object.keys(api.AIRCRAFT).sort()) ===
       JSON.stringify([...AIRCRAFT].sort()),
  "AIRCRAFT keys changed: " + Object.keys(api.AIRCRAFT) +
  " -- update the smoke matrix factors");
const PAGES = [...globalThis.FMS_GROUPS.flatMap(([, pages]) => pages), "PROC"];
assert(new Set(PAGES).size === PAGES.length, "duplicate MFD page in FMS_GROUPS+PROC");
const PFD_SOFT_PAGES = api.PFD_SOFT.map((_, i) => i);
// MFD softkey contexts that exist on (nearly) every page: [name, mfdSoft, eis].
// Page-specific states are in the supplement. State ids per app/mfd.js.
const MFD_SOFT = [
  ["TOP", 0, null], ["MAP", 1, null],
  ["EIS-ENGINE", 2, "ENGINE"], ["EIS-LEAN", 2, "LEAN"],
  ["EIS-SYSTEM", 2, "SYSTEM"], ["GALREM", 3, "SYSTEM"],
];
// AFCS annunciation presets: [name, fields]. Together they use every
// roll mode ("", ROL, HDG, GPS, VOR1, VOR2, LOC1, LOC2, BC, GA) and
// pitch mode ("", PIT, ALT, ALTS, ALTV, VS, FLC, VPTH, GS, GP, GA) in
// app/state.js -- asserted below; add a preset when adding a mode.
const AFCS = [
  ["OFF",        { fd: false, ap: false, yd: false, rollCoupled: "",     pitchCoupled: "" }],
  ["FD ROL/PIT", { fd: true,  ap: false, yd: false, rollCoupled: "ROL",  pitchCoupled: "PIT",  pitchArmed: "ALTS" }],
  ["AP HDG/ALT", { fd: true,  ap: true,  yd: true,  rollCoupled: "HDG",  pitchCoupled: "ALT" }],
  ["AP HDG/VS",  { fd: true,  ap: true,  yd: false, rollCoupled: "HDG",  pitchCoupled: "VS",   pitchArmed: "ALTS", vsRef: -500 }],
  ["FD GPS/FLC", { fd: true,  ap: false, yd: false, rollCoupled: "GPS",  pitchCoupled: "FLC" }],
  ["AP GPS/VPTH",{ fd: true,  ap: true,  yd: false, rollCoupled: "GPS",  pitchCoupled: "VPTH", pitchArmed: "ALTV" }],
  ["AP VOR1/PIT",{ fd: true,  ap: true,  yd: false, rollCoupled: "VOR1", pitchCoupled: "PIT",  pitchArmed: "ALTS" }],
  ["FD VOR2/ALT",{ fd: true,  ap: false, yd: true,  rollCoupled: "VOR2", pitchCoupled: "ALT" }],
  ["AP LOC1/GS", { fd: true,  ap: true,  yd: false, rollCoupled: "LOC1", pitchCoupled: "GS",   apr: true }],
  ["AP LOC2/ALT",{ fd: true,  ap: true,  yd: false, rollCoupled: "LOC2", pitchCoupled: "ALT",  pitchArmed2: "GS", apr: true }],
  ["AP BC/PIT",  { fd: true,  ap: true,  yd: false, rollCoupled: "BC",   pitchCoupled: "PIT",  pitchArmed: "ALTS" }],
  ["GA/GA",      { fd: true,  ap: false, yd: false, rollCoupled: "GA",   pitchCoupled: "GA",   pitchArmed: "ALTS" }],
  ["FD HDG>GPS/VPTH-arm", { fd: true, ap: false, yd: false, rollCoupled: "HDG", rollArmed: "GPS",
                            pitchCoupled: "ALT", pitchArmed: "VPTH" }],
  ["AP ROL/ALTS",{ fd: true,  ap: true,  yd: false, rollCoupled: "ROL",  pitchCoupled: "ALTS" }],
  ["AP GPS/GP",  { fd: true,  ap: true,  yd: false, rollCoupled: "GPS",  pitchCoupled: "GP",   apr: true }],
  ["FD ROL/ALTV",{ fd: true,  ap: false, yd: false, rollCoupled: "ROL",  pitchCoupled: "ALTV" }],
];
{
  const roll = new Set(AFCS.map(([, f]) => f.rollCoupled));
  const pitch = new Set(AFCS.map(([, f]) => f.pitchCoupled));
  for (const m of ["", "ROL", "HDG", "GPS", "VOR1", "VOR2", "LOC1", "LOC2", "BC", "GA"])
    assert(roll.has(m), "no AFCS preset with roll mode " + JSON.stringify(m));
  for (const m of ["", "PIT", "ALT", "ALTS", "ALTV", "VS", "FLC", "VPTH", "GS", "GP", "GA"])
    assert(pitch.has(m), "no AFCS preset with pitch mode " + JSON.stringify(m));
}
const FACTORS = [
  ["aircraft", AIRCRAFT],
  ["mfdPage", PAGES],
  ["pfdSoft", PFD_SOFT_PAGES],
  ["mfdSoft", MFD_SOFT.map(([name]) => name)],
  ["failure", ["off", "on"]],
  ["afcs", AFCS.map(([name]) => name)],
];

// --- pairwise covering array ---
// Grid on the two largest factors (every pair of those by construction),
// then assign the remaining factors row by row, greedily maximising
// newly covered pairs, for a few deterministic passes. Sizes here give
// the optimum 27*16 = 432 rows; coverage is verified pair by pair.
function coveringArray(factors) {
  const F = factors.length, sizes = factors.map(([, v]) => v.length);
  const axes = [...Array(F).keys()].sort((a, b) => sizes[b] - sizes[a]).slice(0, 2);
  const rest = [...Array(F).keys()].filter(i => !axes.includes(i));
  const rows = [];
  for (let x = 0; x < sizes[axes[0]]; x++)
    for (let y = 0; y < sizes[axes[1]]; y++) {
      const row = new Array(F);
      row[axes[0]] = x; row[axes[1]] = y;
      rows.push(row);
    }
  const combos = [];
  (function rec(k, cur) {
    if (k === rest.length) { combos.push([...cur]); return; }
    for (let v = 0; v < sizes[rest[k]]; v++) { cur[k] = v; rec(k + 1, cur); }
  })(0, []);
  const pairId = (i, a, j, b) => ((i * 64 + a) * 8 + j) * 64 + b; // sizes < 64, F < 8
  const pairsOf = row => {
    const ps = [];
    for (let i = 0; i < F; i++)
      for (let j = i + 1; j < F; j++) ps.push(pairId(i, row[i], j, row[j]));
    return ps;
  };
  const counts = new Map();
  // Value balance for the assigned factors: pairwise coverage alone
  // would make failure=on (say) as rare as the pairs allow, but the
  // matrix should exercise every value roughly evenly.
  const valueCounts = rest.map(f => new Array(sizes[f]).fill(0));
  const add = (row, d) => {
    for (const p of pairsOf(row)) counts.set(p, (counts.get(p) || 0) + d);
    rest.forEach((f, k) => { valueCounts[k][row[f]] += d; });
  };
  let totalPairs = 0;
  for (let i = 0; i < F; i++)
    for (let j = i + 1; j < F; j++) totalPairs += sizes[i] * sizes[j];
  // Deterministic shuffle so early grid rows do not hog the easy pairs.
  let seed = 12345;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000; };
  const order = rows.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  let covered = 0;
  for (let pass = 0; pass < 12 && covered < totalPairs; pass++) {
    for (const ri of order) {
      const row = rows[ri];
      if (row[rest[0]] !== undefined) add(row, -1);
      let best = null, bestScore = -Infinity;
      for (const combo of combos) {
        rest.forEach((f, k) => { row[f] = combo[k]; });
        let score = 0;
        for (const p of pairsOf(row)) {
          const c = counts.get(p) || 0;
          score += c === 0 ? 10 : c === 1 ? 1 : 0;
        }
        rest.forEach((f, k) => {
          score -= 3 * valueCounts[k][combo[k]] / (rows.length / sizes[f]);
        });
        if (score > bestScore) { bestScore = score; best = combo; }
      }
      rest.forEach((f, k) => { row[f] = best[k]; });
      add(row, 1);
    }
    covered = [...counts.values()].filter(c => c > 0).length;
  }
  assert(covered === totalPairs,
    "pairwise coverage incomplete: " + covered + "/" + totalPairs +
    " pairs -- factor sizes changed; retune coveringArray");
  return { rows, totalPairs };
}

// --- case setup + one rendered frame ---
let frameNow = 0, frames = 0, minText = Infinity;
const errors = [];
function renderFrame(desc) {
  if (!rafCb) api.startSim(); // a throwing frame never re-queues rAF
  const cb = rafCb; rafCb = null;
  if (!cb) { errors.push(desc + ": no rAF callback queued"); return; }
  frameNow += 1000; // paused frame redraws at 1 s cadence (app/main.js)
  const glyphs0 = globalThis.__glyphChars || 0, fill0 = fillTexts;
  try {
    cb(frameNow);
    for (const [unit, labs] of [["PFD", api.pfdSoftLabels()], ["MFD", api.mfdSoftLabels()]])
      assert(Array.isArray(labs) && labs.length === 12 &&
             labs.every(x => typeof x === "string"),
        desc + ": " + unit + " softkey labels " + JSON.stringify(labs));
  } catch (err) {
    errors.push(desc + ": " + (err && err.stack || err));
    return;
  }
  const text = (globalThis.__glyphChars || 0) - glyphs0 + (fillTexts - fill0);
  frames++;
  if (text < minText) minText = text;
  if (!(text > 0)) errors.push(desc + ": frame drew no text");
}

let failOnName = null;
function applyCase({ aircraft, page, pfdSoft, mfdSoft, failureName, afcs }) {
  if (failOnName) { api.setFail(failOnName, false); failOnName = null; }
  api.setAircraft(aircraft);
  // Ancillary state back to a fixed cruise picture, so cases cannot
  // leak into each other (windows, entries, menus, fuel clamps...).
  Object.assign(S, { lat: 40.895, lon: -74.30, hdg: 360, trk: 360,
    alt: 2500, altTrue: 2500, ias: 105, tas: 108, gs: 108, vs: 0,
    pitch: 2, roll: 0, hdgBug: 360, altBug: 3000, baro: 29.92,
    cdiSource: "GPS", obs: false, directTo: null, wpe: null,
    dtoWin: null, displayBackup: false, pfdPanel: null, pfdMenu: null,
    fpl: ["KCDW", "DOWDY", "KTEB"], fplActive: 0 });
  S.engine.fuelL = S.engine.fuelR = 20; S.engine.galRem = 40;
  Object.assign(S.pfd, { fplWindow: false, procWindow: false,
    nrstWindow: false, setup: null, inset: true });
  if (S.pfd.dmeWin) S.pfd.dmeWin.open = false;
  S.pfd.svt.terr = pfdSoft === 9; // SYN VIS page: terrain on to draw it
  S.proc.view = "window"; S.proc.kind = "APR";
  S.proc.loaded = { APR: null, ARR: null, DEP: null };
  S.vnv.wpt = "KTEB"; S.vnv.alt = 1500; S.vnv.offset = 0; S.vnv.fpa = 3;
  S.vnv.set = true; S.vnv.active = true; S.vnv.ack = true;
  api.setMfdPage(page); // resets mfdSoft/chart/cursor/menu
  const [, softId, eis] = MFD_SOFT.find(([name]) => name === mfdSoft);
  S.mfd.eis = eis; S.mfdSoft = softId;
  S.mfd.chkEmerg = false;
  const m = api.mfdSoftInit();
  m.xmSoftAt = S.time; m.chartOptAt = S.time; // softkey inactivity timers
  S.pfdSoft = pfdSoft; S.xpdrSoftAt = S.time;
  S.xpdr.entry = pfdSoft === 4 ? "12" : null; // CODE page mid-entry
  if (failureName) { api.setFail(failureName, true); failOnName = failureName; }
  // AFCS last, forced (see header): annunciations render even where
  // the failure would have cascaded them away.
  Object.assign(S.afcs, { rollArmed: "", pitchArmed: "", pitchArmedV: "",
    pitchArmed2: "", rollLost: "", pitchLost: "", rollAuto: "",
    pitchAuto: "", apr: false, cws: false, apDiscUntil: 0,
    vsRef: 0, altRef: 3000, pitRef: 2 }, afcs);
}

const tStart = Date.now();
const { rows, totalPairs } = coveringArray(FACTORS);

// Failure identity for on-cases: greedy for (name x aircraft) coverage
// first, then balanced counts.
const onRows = rows.filter(r => FACTORS[4][1][r[4]] === "on");
const nameCount = new Map(api.FAIL_NAMES.map(n => [n, 0]));
const nameAircraft = new Set();
const rowFailure = new Map();
for (const row of onRows) {
  const aircraft = FACTORS[0][1][row[0]];
  let best = null, bestScore = -Infinity;
  for (const name of api.FAIL_NAMES) {
    const score = (nameAircraft.has(name + "|" + aircraft) ? 0 : 100) -
      nameCount.get(name) * 10;
    if (score > bestScore) { bestScore = score; best = name; }
  }
  rowFailure.set(row, best);
  nameCount.set(best, nameCount.get(best) + 1);
  nameAircraft.add(best + "|" + aircraft);
}
assert(nameAircraft.size === api.FAIL_NAMES.length * AIRCRAFT.length,
  "failure x aircraft coverage " + nameAircraft.size + "/" +
  (api.FAIL_NAMES.length * AIRCRAFT.length));
const minNameCount = Math.min(...nameCount.values());
assert(minNameCount >= 3, "some failure rendered only " + minNameCount + "x");

for (const row of rows) {
  const [aircraft, page, pfdSoft, mfdSoft, failure, afcsName] =
    FACTORS.map(([, values], i) => values[row[i]]);
  const failureName = rowFailure.get(row) || null;
  const desc = [aircraft, page, "pfdSoft" + pfdSoft, mfdSoft,
    failureName || "no-failure", afcsName].join(" ");
  try {
    applyCase({ aircraft, page, pfdSoft, mfdSoft, failureName,
      afcs: AFCS.find(([name]) => name === afcsName)[1] });
  } catch (err) {
    errors.push(desc + " (setup): " + (err && err.stack || err));
    continue;
  }
  renderFrame(desc);
}
console.log("ok - pairwise matrix: " + rows.length + " frames, " +
  totalPairs + " factor pairs covered, factors " +
  FACTORS.map(([n, v]) => n + "=" + v.length).join(" ") +
  ", failures " + api.FAIL_NAMES.length + " names x " + AIRCRAFT.length +
  " aircraft (min " + minNameCount + " on-frames each)");

// --- supplement: context-only states, exhaustive not pairwise ---
// [name, page, mfdSoftContext, setup] -- setup runs after applyCase and
// may override page/softkey/window state (chartOpen moves to WPTAPT).
const SUPPLEMENT = [
  // Page-specific MFD softkey submenus (state ids per app/mfd.js).
  ["FPL VIEW softkeys", "FPL", "TOP", () => { S.mfdSoft = 4; }],
  ["XM CHNL softkeys", "XM", "TOP", () => { S.mfdSoft = 5; }],
  ["XM CATGRY softkeys", "XM", "TOP", () => { S.mfdSoft = 6; }],
  ["XM VOL softkeys", "XM", "TOP", () => { S.mfdSoft = 7; }],
  ["XM PRESETS softkeys", "XM", "TOP", () => { S.mfdSoft = 8; }],
  ["XM DIR CH softkeys", "XM", "TOP", () => { S.mfdSoft = 10; api.mfdSoftInit().xmDir = "12"; }],
  ["STRMSCP MODE softkeys", "STRMSCP", "TOP", () => { S.mfdSoft = 11; }],
  ["STRMSCP VIEW softkeys", "STRMSCP", "TOP", () => { S.mfdSoft = 12; }],
  ["WX MORE WX softkeys", "WX", "TOP", () => { S.mfdSoft = 13; }],
  ["WX SFC softkeys", "WX", "TOP", () => { S.mfdSoft = 14; }],
  ["WX WIND softkeys", "WX", "TOP", () => { S.mfdSoft = 15; }],
  ["WX ICNG softkeys", "WX", "TOP", () => { S.mfdSoft = 17; }],
  ["WX TURB softkeys", "WX", "TOP", () => { S.mfdSoft = 18; }],
  ["TRAFFIC ALT MODE softkeys", "TRAFFIC", "TOP", () => { S.mfdSoft = 16; }],
  ["chart selection softkeys", "NAVMAP", "TOP", () => {
    api.chartOpen("KCDW");
    assert(S.mfd.chart && S.mfdSoft === 20, "chart did not open");
  }],
  ["chart options softkeys", "NAVMAP", "TOP", () => {
    api.chartOpen("KCDW"); S.mfdSoft = 21; api.mfdSoftInit().chartOptAt = S.time;
    assert(S.mfd.chart, "chart did not open");
  }],
  ["PROC load page", "PROC", "TOP", () => {
    api.procKind("APR");
    assert(S.proc.view === "load", "PROC load view not reached");
  }],
  ["CHKLIST emergency", "CHKLIST", "TOP", () => {
    const em = api.chkEmergIdx();
    assert(em >= 0, "no emergency checklist category");
    S.mfd.chkCat = em; S.mfd.chkItem = 0; S.mfd.chkEmerg = true;
  }],
  ["FPLCAT stored-plan edit", "FPLCAT", "TOP", () => { S.mfd.catEdit = true; }],
  // PFD windows (one at a time in the lower-right corner, app/bezel.js
  // pfdWindow/pfdShow -- poked here as pfdShow is not exported).
  ["PFD DTO window", "NAVMAP", "TOP", () => {
    api.openDtoWindow(true);
    assert(S.dtoWin && S.dtoWin.unit === "PFD", "DTO window not on PFD");
  }],
  ["PFD PROC window", "NAVMAP", "TOP", () => { S.pfd.procWindow = true; api.procOpen(); }],
  ["PFD FPL window", "NAVMAP", "TOP", () => { S.pfd.fplWindow = true; }],
  ["PFD NRST window", "NAVMAP", "TOP", () => { S.pfd.nrstWindow = true; }],
  ["PFD SETUP window", "NAVMAP", "TOP", () => {
    S.pfd.setup = { row: 0, col: 1, kind: ["DSPL", "DSPL"], pick: null };
  }],
  ["PFD TMR/REF window", "NAVMAP", "TOP", () => { S.pfdPanel = "TMR"; }],
  ["PFD ALERTS window", "NAVMAP", "TOP", () => {
    if (!failOnName) { api.setFail("adc", true); failOnName = "adc"; }
    S.pfdPanel = "ALERTS"; S.pfd.alertIdx = 0;
  }],
  ["PFD DME window", "NAVMAP", "TOP", () => {
    S.pfd.dmeWin = { open: true, src: "NAV1", held: null, pick: null };
  }],
  ["DISPLAY BACKUP reversionary", "NAVMAP", "TOP", () => { S.displayBackup = true; }],
];
{
  // Every documented MFD softkey state id is rendered somewhere:
  // generic contexts above + supplement. 9 and 19 are unused (mfd.js).
  const rendered = new Set(MFD_SOFT.map(([, id]) => id));
  for (const id of [4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21])
    rendered.add(id);
  assert(JSON.stringify([...rendered].sort((a, b) => a - b)) ===
         JSON.stringify([0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21]),
    "MFD softkey state coverage drifted from app/mfd.js");
}
SUPPLEMENT.forEach(([name, page, mfdSoft, setup], i) => {
  const aircraft = AIRCRAFT[i % AIRCRAFT.length];
  const afcsName = AFCS[(i * 5) % AFCS.length][0];
  const failureName = i % 2 ? api.FAIL_NAMES[(i * 7) % api.FAIL_NAMES.length] : null;
  const desc = "supplement " + name + " (" + aircraft +
    (failureName ? " " + failureName : "") + " " + afcsName + ")";
  try {
    applyCase({ aircraft, page, pfdSoft: i % PFD_SOFT_PAGES.length,
      mfdSoft, failureName,
      afcs: AFCS.find(([n]) => n === afcsName)[1] });
    setup();
  } catch (err) {
    errors.push(desc + " (setup): " + (err && err.stack || err));
    return;
  }
  renderFrame(desc);
});
console.log("ok - supplement: " + SUPPLEMENT.length +
  " context-only states (page softkey submenus, PFD windows, reversionary)");

if (errors.length) {
  console.error("SMOKE MATRIX FAILURES (" + errors.length + "):");
  for (const e of errors.slice(0, 20)) console.error("  " + e);
  process.exit(1);
}
console.log("ok - smoke matrix: " + frames + " frames rendered, min text/frame " +
  minText + " chars, in " + ((Date.now() - tStart) / 1000).toFixed(1) + "s");
process.exit(0); // app timers (WX refresh etc.) must not hold CI open
