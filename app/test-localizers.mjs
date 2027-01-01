// Approaches flown on their localizers: node app/test-localizers.mjs [--all]
// Five miles outside the FAF, a mile and a half off the course and 30 degrees toward it, APR armed:
// the localizer has to be captured, and the airplane within a quarter mile of its course at the FAF.
import fs from "fs";
const grad = { addColorStop() {} };
const ctx = () => new Proxy({ measureText: () => ({ width: 10 }), createLinearGradient: () => grad, createRadialGradient: () => grad },
  { get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
class El { constructor() { this.children = []; this.style = {}; } appendChild(c) { this.children.push(c); return c; }
  addEventListener() {} getContext() { return ctx(); } querySelectorAll() { return []; } setAttribute() {} }
const byId = {};
globalThis.document = { getElementById: id => byId[id] ??= new El(), createElement: () => new El(), body: new El() };
byId.units = Object.assign(new El(), { appendChild(c) { this.children.push(c); byId[c.id] = c; return c; } });
globalThis.window = { addEventListener() {} };
globalThis.requestAnimationFrame = () => {};
const src = f => fs.readFileSync(new URL(f, import.meta.url), "utf8").replace(/\/\*@full-only\*\/[\s\S]*?\/\*@\/full-only\*\//g, "");
(0, eval)("(()=>{" + ["font-public.js", "textures-public.js", "aircraft.js","voice-clips.js","audio-synth.js", "checklists.js", "state.js", "data-faa.js", "data-map.js", "data-obstacles.js","data-airports.js", "wx.js", "charts-data.js",
  "pfd.js", "eis.js", "mfd.js", "wpt.js", "aux-pages.js", "nrst.js", "svt.js", "topo.js", "navmap.js", "wxmap.js", "bezel.js", "main.js", "mobile.js"].map(src).join("\n") + `
;globalThis.T={S,PROCDB,FAA_LOCS,stepSim,procApply,clearPlan,aprLoaded,finalCourse,wpt,destPt,brgTo,distNm,angDiff,xtkFrom,afcsPress,locOf,cdiLabel,cdiDev,vertDev,svtRoute,again:()=>{_locs=null;}};})()`);
const { S } = T, a = S.afcs;
let bad = 0, n = 0;
const A = (ok, msg) => { n++; if (!ok) bad++; console.log((ok ? "ok - " : "FAIL ") + msg); };
const locFor = (apt, p) => T.FAA_LOCS.find(l => l.apt === apt && l.rwy === p.rwy && l.freq.toFixed(2) === p.freq);
const place = (at, trk, alt) => Object.assign(S, at, { hdg: trk, trk, hdgBug: trk, alt, altTrue: alt, altBug: alt });
const load = (apt, p) => { T.clearPlan(); S.fpl = ["KCDW", apt]; S.fplActive = 0;
  Object.assign(S, { obs: false, cdiSource: "GPS", paused: false, windSpd: 0, ias: 110, tas: 115, gs: 115, pitch: 0, roll: 0, vs: 0, time: S.time + 30 });
  Object.assign(a, { ap: true, fd: true, apr: false, rollCoupled: "HDG", pitchCoupled: "ALT", rollArmed: "", pitchArmed: "", pitchArmed2: "", rollLost: "", pitchLost: "" });
  T.procApply("APR", apt, p, "VECTORS", true); S.nav[0].a = +p.freq; S.cdiSource = "VOR1"; };
// side: 1 from the right of the course, -1 from the left
function fly(apt, p, side = 1) {
  load(apt, p);
  const l = locFor(apt, p), crs = (l.t - S.magvar + 360) % 360, ant = { lat: l.lat, lon: l.lon }, faf = T.wpt(p.faf), out = T.distNm(ant, faf);
  const alt = p.alt[p.faf]?.[1] ?? 2000; S.crs = Math.round(crs);
  place(T.destPt(T.destPt(ant, crs + 180, out + 5), crs + 90, 1.5 * side), (crs - 30 * side + 360) % 360, alt); a.altRef = alt; a.rollCoupled = "HDG";
  T.afcsPress("APR");
  let caught = false, t = 0; const off = () => Math.abs(T.xtkFrom(T.destPt(ant, crs + 180, 30), ant));
  while (t++ < 20 * 360 && T.distNm(S, ant) * Math.cos(T.angDiff(T.brgTo(S, ant), crs) * Math.PI / 180) > out) { T.stepSim(0.05); caught ||= a.rollCoupled === "LOC1"; }
  return { caught, off: off() };
}
const apr = (apt, name) => T.PROCDB[apt].APR.find(p => p.name === name);
const say = r => (r.caught ? "captured, " : "not captured, ") + r.off.toFixed(2) + " NM off at the FAF";

// Their missed approach point isn't at the runway, so nothing in the approach says where the localizer is
for (const [apt, name] of [["KLGA", "LOC RWY 31"], ["KAVP", "ILS OR LOC RWY 04"], ["KAVP", "LOC RWY 04"], ["KDXR", "LOC RWY 08"], ["KPHL", "ILS OR LOC RWY 26"], ["KPHL", "LOC RWY 26"]]) {
  const r = fly(apt, apr(apt, name)); A(r.caught && r.off < 0.25, apt + " " + name + ": " + say(r)); }

// The others: a few of them, or with --all every one, from both sides
const all = Object.entries(T.PROCDB).flatMap(([apt, e]) => e.APR.filter(p => /^[IL]/.test(p.cifp) && p.freq).map(p => [apt, p]));
A(all.length > 80 && all.every(([apt, p]) => locFor(apt, p)), all.length + " ILS and LOC approaches, each with its localizer in the FAA's data");
for (const [apt, p] of process.argv.includes("--all") ? all : all.filter((_, i) => i % 12 === 0)) for (const side of [1, -1]) {
  const r = fly(apt, p, side); A(r.caught && r.off < 0.25, apt + " " + p.name + (side > 0 ? " from the right: " : " from the left: ") + say(r)); }
// Two on one frequency: the loaded approach's, whatever side the airplane is on; without one, the side it is on
{
  const p = apr("KTEB", "ILS OR LOC RWY 19"), q = T.PROCDB.KEWR.APR.find(x => x.cifp.startsWith("I22R")), l = locFor("KEWR", q), ant = { lat: l.lat, lon: l.lon };
  const from = brg => { place(T.destPt(ant, brg, 8), 180, 2000); return T.locOf("LOC1"); };
  load("KEWR", q); A(from(206 + 13).rwy === "22R" && from(26 + 13).rwy === "22R", "KEWR 110.75 with the ILS to 22R loaded: 22R's from either side");
  T.clearPlan(); A(from(206 + 13).rwy === "4L" && from(26 + 13).rwy === "22R", "without an approach: 4L's from the southwest, 22R's from the northeast");
  load("KTEB", p); S.nav[0].a = 110.75; A(from(26 + 13).apt === "KEWR", "another airport's approach loaded: the one that is tuned");
}
// The course is the true one less the trainer's variation, the needle as wide as the FAA has it
{
  const p = apr("KTEB", "ILS OR LOC RWY 19"), l = locFor("KTEB", p), ant = { lat: l.lat, lon: l.lon }, var0 = S.magvar; load("KTEB", p);
  for (const v of [-13, 5]) { S.magvar = v; A(Math.abs(T.angDiff(T.locOf("LOC1").crs, l.t - v)) < 0.01, "variation " + v + ": course " + T.locOf("LOC1").crs.toFixed(1)); } S.magvar = var0;
  const c = T.locOf("LOC1").crs; place(T.destPt(ant, c + 180 + l.w / 4, 8), c, 2000); A(Math.abs(Math.abs(T.cdiDev()) - 0.5) < 0.01, "a quarter of its " + l.w + " degrees off: half scale " + T.cdiDev().toFixed(2));
}
// The glideslope is to the threshold, with the FAA's angle; the localizer's antenna is at the other end
{
  const p = apr("KPHL", "ILS OR LOC RWY 26"), l = locFor("KPHL", p), [lat, lon, elev] = l.thr; load("KPHL", p);
  const at = T.destPt({ lat, lon }, l.t - S.magvar + 180, 5), alt = elev + l.gs[1] + 5 * 6076 * Math.tan(l.gs[0] * Math.PI / 180); place(at, l.t - S.magvar, alt);
  const v = T.vertDev(); A(v.kind === "GS" && Math.abs(v.dev) < 0.02, "KPHL ILS 26, 5 NM out on " + l.gs[0] + " degrees: on the glideslope " + v.dev.toFixed(2));
  const [r] = T.svtRoute(), nm = T.distNm(r.b, { lat, lon }); A(nm < 0.1, "synthetic vision: the pathway ends abeam the threshold, " + nm.toFixed(2) + " NM from it");
  load("KPHL", apr("KPHL", "LOC RWY 26")); place(at, l.t - S.magvar, alt); A(T.locOf("LOC1") && T.vertDev() === null, "LOC RWY 26: no glideslope");
}
// No record of its own: worked out from the approach, as before
{
  const i = T.FAA_LOCS.findIndex(l => l.apt === "KTEB" && l.rwy === "19"), [l] = T.FAA_LOCS.splice(i, 1), p = apr("KTEB", "ILS OR LOC RWY 19"); T.again(); load("KTEB", p);
  const o = T.locOf("LOC1"); A(o && o.ils && T.distNm(o.at, { lat: p.rw[0], lon: p.rw[1] }) < 0.01 && Math.abs(T.angDiff(o.crs, l.t - S.magvar)) < 1, "without a record: from the approach, course " + (o && o.crs.toFixed(1)));
  T.FAA_LOCS.splice(i, 0, l); T.again();
}
console.log(bad ? bad + " of " + n + " FAILED" : "ALL PASS (localizers, " + n + ")");
process.exit(bad ? 1 : 0);
