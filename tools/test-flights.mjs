// Real procedures, flown on autopilot from the FAA's coding of them: node tools/test-flights.mjs [--only=KBOI] [--plans] [-v]
// Departures from the runway, arrivals, approaches from an initial fix to the missed approach and into its hold, and what a
// pilot sets up by hand. In a wind, each has to go to its fixes in the published order, come as near to each as the turn
// there allows, stay on every course once on it, fly holds the right way around and keep to the published altitudes.
// The procedures: tests/flights/procedures.mjs. Their data: tests/flights/faa.json, of one FAA cycle (tools/flight-data.mjs).
import fs from "fs";
import os from "os";
import { spawn } from "child_process";
import { fileURLToPath } from "url";
import { DEPARTURES, ARRIVALS, APPROACHES } from "../tests/flights/procedures.mjs";

const arg = n => process.argv.find(a => a.startsWith("--" + n + "="))?.split("=")[1], shard = arg("shard"), only = arg("only"), V = process.argv.includes("-v"), PLANS = process.argv.includes("--plans");
if (!shard) { // side by side, each its share of the flights
  const n = Math.max(1, Math.min(6, os.availableParallelism?.() ?? os.cpus().length)), out = await Promise.all(Array.from({ length: n }, (_, i) => new Promise(done => {
    let text = ""; const c = spawn(process.execPath, [fileURLToPath(import.meta.url), "--shard=" + i + "/" + n, ...process.argv.slice(2)]);
    for (const s of [c.stdout, c.stderr]) s.on("data", d => { text += d; }); c.on("close", code => done({ text, code })); })));
  const lines = out.flatMap(o => o.text.split("\n")).filter(Boolean), ok = lines.filter(l => l.startsWith("ok - ")).length, bad = lines.filter(l => l.startsWith("FAIL ")).length;
  for (const l of lines.sort((a, b) => a.startsWith("FAIL") - b.startsWith("FAIL"))) console.log(l);
  if (bad || !ok || out.some(o => o.code)) { console.log(bad + " of " + (ok + bad) + " flights went wrong"); process.exit(1); }
  console.log("ALL PASS (" + ok + " flights)"); process.exit(0);
}

// The simulator without a screen
const grad = { addColorStop() {} };
const ctx = () => new Proxy({ measureText: () => ({ width: 10 }), createLinearGradient: () => grad, createRadialGradient: () => grad }, { get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
class El { constructor() { this.children = []; this.style = {}; } appendChild(c) { this.children.push(c); return c; } addEventListener() {} getContext() { return ctx(); } querySelectorAll() { return []; } setAttribute() {} }
const byId = {};
globalThis.document = { getElementById: id => byId[id] ??= new El(), createElement: () => new El(), body: new El() };
byId.units = Object.assign(new El(), { appendChild(c) { this.children.push(c); byId[c.id] = c; return c; } });
globalThis.window = { addEventListener() {} }; globalThis.requestAnimationFrame = () => {};
const app = f => fs.readFileSync(new URL("../app/" + f, import.meta.url), "utf8").replace(/\/\*@full-only\*\/[\s\S]*?\/\*@\/full-only\*\//g, "");
(0, eval)("(()=>{" + ["font-public.js", "textures-public.js", "aircraft.js","voice-clips.js","audio-synth.js", "checklists.js", "state.js", "data-faa.js", "data-map.js", "data-obstacles.js", "data-airports.js", "wx.js", "charts-data.js", "pfd.js", "eis.js", "mfd.js", "wpt.js",
  "aux-pages.js", "nrst.js", "svt.js", "topo.js", "navmap.js", "wxmap.js", "bezel.js", "main.js", "mobile.js"].map(app).join("\n") + `
;globalThis.T={S,WPTS,PROCDB,stepSim,setNavData,wpt,distNm,brgTo,destPt,angDiff,wrap360,procApply,procMissed,rwysOf,activateLeg,dtoActivate,clearPlan,loadHold,exitHold,obsPress,obsLabel,afcsPress,gaPress,setAltBug,cdiLabel,cdiDev,setCdi,vertDev,
 legTo,activeDest,xtkNm,xtkFrom,dtkLeg,legArc,turnAhead,crsInto,crsOut,planPt,aprLoaded,fafIdx,finalCourse,legAltAt,vnvAlt,vnvCalc,vnvEnable,hdgLeg,arcNow,forget:()=>{_seq={};_wptAt.clear();},flyOver:typeof flyOver==="undefined"?()=>false:flyOver};})()`);
const { S } = T, a = S.afcs, data = JSON.parse(fs.readFileSync(new URL("../tests/flights/faa.json", import.meta.url), "utf8")), plain = id => String(id).replace(/\u2060/g, ""), plan = () => S.fpl.map(plain).join(" "), r = (x, n = 0) => Math.round(x * 10 ** n) / 10 ** n;
T.setNavData({ points: data.points, procedures: data.procedures, localizers: data.localizers, airways: [], region: "TEST", cycle: data.cycle });
const off = (x, y) => Math.abs(T.angDiff(x, y)), norm = x => T.wrap360(x) || 360;

// Each flight begins with the simulator as it was, whatever flew before it: the same alone, in any order, on any number of cores
const S0 = structuredClone({ ...S }), restore = (to, from) => { for (const k of Object.keys(to)) if (!(k in from)) to === S ? to[k] = undefined : delete to[k]; // a deletion would make every use of the state slow
  for (const [k, v] of Object.entries(from)) { const w = to[k]; if (v && w && typeof v === "object" && typeof w === "object" && !Array.isArray(v) && !Array.isArray(w)) restore(w, v); else to[k] = structuredClone(v); } };
const points0 = T.WPTS.slice();
/** The airplane there, on autopilot. A wind of 20 kt from 260 unless told otherwise. */
function put(at, hdg, alt, { ias = 95, throttle = .6, wind = [260, 20], pitch = "ALT", roll = "GPS", bug = alt } = {}) {
  T.clearPlan(); S.time = Math.ceil(S.time) + 60;
  Object.assign(S, { lat: at.lat, lon: at.lon }); hdg = norm(hdg); const tas = ias * (1 + alt / 1000 * .017);
  Object.assign(S, { hdg, trk: hdg, alt, altTrue: alt, baro: 29.92, vs: 0, pitch: 0, roll: 0, ias, tas, gs: tas, throttle, mixture: 1, windDir: wind[0], windSpd: wind[1], cdiSource: "GPS", obs: false, obsLeg: null, directTo: null, hold: null, holds: [], paused: false, terInh: true, ail: 0, ele: 0, onGround: false });
  S.engine.fuelL = S.engine.fuelR = 30; S.engine.galRem = 60; S.magvar = null; S.proc.onLoc = false; S.mfd.legAlt = {};
  Object.assign(a, { ap: true, fd: true, cws: false, apr: false, rollCoupled: roll, rollArmed: "", pitchCoupled: pitch, pitchArmed: "", pitchArmedV: "", pitchArmed2: "", altRef: alt, rollLost: "", pitchLost: "", wasAlt: false, altLeft: false });
  S.hdgBug = Math.round(hdg); S.iasBug = ias; T.setAltBug(bug);
}
let came = []; // the legs the plan came to, each step looked at: one can last a moment
const run = (sec, until) => { for (let i = 0; i < sec * 40; i++) { T.stepSim(1 / 40); const at = T.legTo(); if (at !== came.at(-1)) came.push(at); if (until && i % 10 === 9 && until(i / 40)) return i / 40; } return until ? null : sec; };
// Above the Selected Altitude: down to it, up to it below
const climb = alt => { T.setAltBug(alt); S.throttle = 1; if (a.pitchCoupled !== "FLC") T.afcsPress("FLC"); S.iasBug = 95; };
const descend = (alt, fpm = 700) => { T.setAltBug(alt); if (S.alt < alt + 60) return; S.throttle = .35; a.pitchCoupled = "VS"; a.vsRef = -fpm; };

/** Flies the plan until `until` or `max` seconds. Every leg flown, and what was wrong. */
function follow({ max = 5400, until, each, wrong }) {
  const legs = [], say = x => { if (!wrong.includes(x)) wrong.push(x); };
  came = [T.legTo()]; let L = null, h0 = S.hdg; const open = () => { const d = T.activeDest(), hold = !!S.hold?.active; return { i: T.legTo(), id: d && plain(d.id), kind: d?.kind, hold, t: S.time, far: d ? T.distNm(S, d) : 0, min: 99, turn: 0, on: false, off: 0, gs: 0, alt0: S.alt, into: null, hs: d?.hdg ? d.crs : null }; };
  // As near to a fix as the turn there allows: the arc of 15 degrees of bank that joins both courses
  const allowed = l => { const n = S.fpl.length, round = l.gs ** 2 / (11.26 * Math.tan(15 * Math.PI / 180)) / 6076, near = l.far < 2.5 * round ? round * 1.15 : .15, // one that is hardly ahead can't be turned to
      w = T.planPt(l.i), b = l.i + 1 < n && T.planPt(l.i + 1); if (!b || ["ALT", "INT", "MAN"].includes(b.kind) || T.flyOver(l.i) || l.into == null) return near;
    const t = off(T.crsOut(l.i), l.into); return t > 148 ? near : Math.max(near, round * 1.05 * (1 / Math.cos(Math.min(t, 120) / 2 * Math.PI / 180) - 1) + .15); };
  const close = cut => { L.secs = S.time - L.t; L.alt = S.alt; L.at = { lat: S.lat, lon: S.lon }; legs.push(L); const real = !["ALT", "INT", "MAN"].includes(L.kind);
    if (real && !L.hold && L.id && !cut) { const m = allowed(L); if (L.min > m) say("passes " + L.id + " at " + r(L.min, 2) + " NM, " + r(m, 2) + " at most"); }
    if (L.kind === "ALT") { const want = +/^(\d+)FT/.exec(L.id)?.[1]; if (S.alt < want - 5) say("leaves " + L.id + " at " + r(S.alt) + " ft"); }
    if (L.kind === "INT" && L.hs != null && L.secs > 40 && off(S.hdg, L.hs) > 25 && !L.steady) say("does not take up heading " + r(L.hs) + ": " + r(S.hdg)); };
  // DME arcs and RF legs, measured from their center: the simulator's own crosstrack says nothing of a leg it takes for a straight one
  const arcs = Object.values(S.proc.loaded).flatMap(l => l ? T.PROCDB[l.apt].APR.concat(T.PROCDB[l.apt].DEP).find(q => q.cifp === (l.p || l).cifp)?.arcs || [] : []), arc = i => i > 0 && arcs.find(q => q[0] === S.fpl[i - 1] && q[1] === S.fpl[i]);
  L = open();
  const end = run(max, t => { const d = T.activeDest(), i = T.legTo(), hold = !!S.hold?.active; if (!d) { say("no waypoint to fly to"); return true; }
    if (i !== L.i || plain(d.id) !== L.id || hold !== L.hold) { close(); L = open(); }
    const dis = T.distNm(S, d), x = Math.abs(T.xtkNm()), dtk = T.dtkLeg(), next = T.turnAhead(), rounding = next && next.left <= .15; L.min = Math.min(L.min, dis); L.gs = Math.max(L.gs, S.gs); L.turn += T.angDiff(S.hdg, h0); h0 = S.hdg; if (!rounding && !hold) L.into = T.arcNow() ? T.crsInto(i) : dtk;
    const q = !hold && !S.directTo && arc(i), R = S.gs ** 2 / (11.26 * Math.tan(15 * Math.PI / 180)) / 6076; if (q && dis > 1.6 * R && T.distNm(S, T.planPt(i - 1)) > 1.6 * R) { const d = Math.abs(T.distNm(S, { lat: q[2], lon: q[3] }) - q[4]); L.arc = Math.max(L.arc || 0, d); if (d > .15) say("is " + r(d, 2) + " NM off the " + q[4] + " NM arc to " + L.id); }
    if (L.hs != null && off(S.hdg, L.hs) < 5) L.steady = true;
    if (!hold && !T.hdgLeg() && S.cdiSource === "GPS") { if (x < .06 && off(dtk, S.trk) < 6) L.on = true; if (L.on && !rounding && dis > .3) L.off = Math.max(L.off, x); if (L.off > .15) say("strays " + r(L.off, 2) + " NM from the course to " + L.id); }
    if (!hold && Math.abs(L.turn) > 400) { say("circles on the way to " + L.id); return true; }
    if (!hold && d.kind !== "MAN" && !S.proc.susp && S.time - L.t > Math.max(L.far, 1) / Math.max(S.gs, 60) * 3600 * 1.7 + 300) { say("does not get to " + L.id + " in " + r(S.time - L.t) + " s"); return true; }
    if (Math.abs(S.roll) > 27) say("banks " + r(S.roll) + " degrees"); if (!Number.isFinite(S.lat + S.lon + S.alt + S.hdg)) { say("is nowhere"); return true; }
    each?.({ t, L, legs, say }); return until?.({ t, L, legs }); });
  if (end == null) say("does not finish: to " + L.id); close(true); legs.came = came.slice(); return legs; }
const order = legs => legs.came.map(i => plain(S.fpl[i]));
// Without the climbs that were over before they began: at `alt`, or at the end of the leg before
const due = (ids, legs, alt) => ids.filter((id, k) => { const to = +/^(\d+)FT$/.exec(id)?.[1]; return !to || order(legs).includes(id) || !((k ? legs.find(l => l.id === ids[k - 1])?.alt : alt) >= to); });
const flown = legs => legs.map(l => l.id + (l.hold ? "(hold)" : "") + " " + r(l.secs) + "s " + r(l.min, 2) + "NM off " + r(l.off, 2) + " " + r(l.alt) + "ft").join(", ");

let n = -1; const [si, sn] = shard.split("/").map(Number);
/** One flight: f(wrong) flies it and says what went wrong. */
function flight(name, f) { if (only && !name.includes(only)) return; if (++n % sn !== si) return; const wrong = []; let note = ""; T.clearPlan(); restore(S, S0); T.WPTS.splice(0, T.WPTS.length, ...points0); T.setNavData({}); T.forget();
  try { note = f(wrong) || ""; } catch (e) { wrong.push(e.stack.split("\n").slice(0, 3).join(" ")); }
  console.log(wrong.length ? "FAIL " + name + ": " + wrong.join("; ") + (note ? " | " + note : "") : "ok - " + name + (V && note ? " | " + note : "")); }
const samePlan = (want, got, wrong) => { if (PLANS) console.log("PLAN " + got); if (want !== got && !PLANS) wrong.push("plan " + got + ", not " + want); };
// A waypoint straight on from the last one, so that the last one is flown past
const onward = (from, crs) => { for (let i = T.WPTS.length; i--;) if (T.WPTS[i].id === "ONWARD") T.WPTS.splice(i, 1); T.WPTS.push({ id: "ONWARD", name: "ONWARD", kind: "FIX", freq: null, ...T.destPt(from, crs, 20) }); S.fpl.push("ONWARD"); };

function departure([apt, id, rwy, what, want, o = {}]) { flight(apt + " " + id + " " + rwy + (what ? ": " + what : ""), wrong => {
  const A = T.wpt(apt), p = T.PROCDB[apt].DEP.find(q => q.cifp === id), first = [...p.more?.rwys?.[rwy] || [], ...p.more?.legs || []][0], crs = +/^~\S+ ([\d.]+)/.exec(first || "")?.[1] || +/\d\d/.exec(rwy)?.[0] * 10 || 360;
  if (!T.rwysOf(p).includes(rwy)) return void wrong.push("no runway " + rwy + " but " + T.rwysOf(p));
  put(A, crs, (A.elev || 0) + 300 + (o.higher || 0), { throttle: 1, pitch: "FLC" }); S.fpl = [apt]; S.fplActive = 0; T.procApply("DEP", apt, p, o.trans || null, true, rwy); climb(o.hold ? o.hold[2] + 400 : (A.elev || 0) + 7000); samePlan(want, plan(), wrong);
  const L = S.proc.loaded.DEP, k = L.start + L.len - 1, last = T.wpt(S.fpl[k]); if (last.kind !== "MAN") onward(last, k > 1 && !["ALT", "INT", "MAN"].includes(T.wpt(S.fpl[k - 1]).kind) ? T.crsInto(k) : T.brgTo(A, last));
  const ids = S.fpl.slice(1).map(plain); let held = null, left = null; T.afcsPress("NAV"); if (!/^GPS/.test(a.rollCoupled) && !a.rollArmed) T.afcsPress("NAV"); a.rollCoupled = "GPS"; a.rollArmed = "";
  const legs = follow({ wrong, until: ({ L, t }) => L.id === "ONWARD" ? S.time - L.t > 60 : L.kind === "MAN" && S.time - L.t > 60 && (T.legTo() >= S.fpl.length - 1 || void T.activateLeg(T.legTo())), each: ({ L, say }) => { const h = S.hold; if (h?.active) { held ??= [plain(h.fix), h.turn]; if (h.leaving) left ??= S.alt; if (h.entry === "DIRECT" && L.turn * (h.turn === "LEFT" ? 1 : -1) > 200) say("holds the wrong way around"); }
    if (S.alt > S.altBug - 300) S.throttle = Math.min(S.throttle, .7); if (a.rollCoupled !== "GPS") say("GPS lost: " + a.rollCoupled); } });
  if (order(legs).join(" ") !== due(ids, legs, 0).join(" ")) wrong.push("goes to " + order(legs).join(" "));
  if (o.hold) { const [fix, turn, alt] = o.hold; if (held?.join() !== fix + "," + turn) wrong.push("holds " + held); if (!(left >= alt - 60 && left < alt + 400)) wrong.push("leaves the hold at " + r(left || 0)); } else if (held) wrong.push("holds at " + held);
  // On a course from a fix at the end of a leg, within so many miles: measured from the fix
  if (o.on) { const [leg, fix, crs, nm] = o.on, l = legs.find(l => l.id === leg), f = T.wpt(fix), x = l ? T.distNm(f, l.at) * Math.sin(T.angDiff(T.brgTo(f, l.at), crs) * Math.PI / 180) : 99; if (!(Math.abs(x) < nm)) wrong.push("at the end of " + leg + " " + r(x, 2) + " NM off the " + crs + " course from " + fix); }
  if (o.over) { const l = legs.find(l => l.id === o.over); if (!(l?.min < .06)) wrong.push("flies by " + o.over + ", not over it: " + r(l?.min ?? 99, 2)); }
  return flown(legs); }); }

function arrival([apt, id, trans, what, want]) { flight(apt + " " + id + (what ? ": " + what : ""), wrong => {
  const A = T.wpt(apt), p = T.PROCDB[apt].ARR.find(q => q.cifp === id), tr = trans || p.trans[0], load = () => { S.fpl = ["KSMX", apt]; S.fplActive = 0; T.procApply("ARR", apt, p, tr, false, T.rwysOf(p)[0]); };
  put(A, 360, 9000); load(); const s = S.proc.loaded.ARR.start, f = T.wpt(S.fpl[s]), g = T.wpt(S.fpl[s + 1]), c = T.brgTo(f, g);
  put(T.destPt(f, c + 180, 5), c, 9000, { ias: 110, throttle: .75 }); load(); samePlan(want, S.fpl.slice(s).map(plain).join(" "), wrong); T.dtoActivate(S.fpl[s], s);
  const ids = S.fpl.slice(s).map(plain), legs = follow({ wrong, max: 9000, until: ({ L }) => L.kind === "MAN" && S.time - L.t > 60 || L.i >= S.fpl.length - 1 && (S.time - L.t > 60 || L.min < 1) });
  const got = order(legs); if (ids.slice(0, got.length).join(" ") !== got.join(" ") || got.length < ids.length - 1) wrong.push("goes to " + got.join(" ")); return flown(legs); }); }

function approach([apt, id, trans, what, want, o = {}]) { flight(apt + " " + id + (trans ? " " + trans : "") + (what ? ": " + what : ""), wrong => {
  const A = T.wpt(apt), elev = A.elev || 0, p = T.PROCDB[apt].APR.find(q => q.cifp === id), tr = trans || p.trans.find(t => t !== "VECTORS") || "VECTORS"; put(A, 360, 3000); T.procApply("APR", apt, p, tr, false); let L = T.aprLoaded();
  const pub = i => T.legAltAt(i) || 0, top = Math.max(...S.fpl.map((_, i) => i >= L.start && i <= T.fafIdx() ? pub(i) : 0), elev + 1800), f = T.wpt(S.fpl[L.start]), g = T.wpt(S.fpl[L.start + 1]), fc = T.finalCourse(), faf = T.wpt(L.faf);
  // From 6 miles before the first fix; vectored: a mile and a half beside the final approach course, 30 degrees to it
  const vec = tr === "VECTORS", c = vec ? fc : T.brgTo(f, g), at = vec ? T.destPt(T.destPt(faf, fc + 180, 7), fc + 90, 1.5) : T.destPt(f, c + 180, 6);
  put(at, vec ? fc - 30 : c, top, { ias: 100, throttle: .5, roll: vec ? "HDG" : "GPS" }); T.procApply("APR", apt, p, tr, true); L = T.aprLoaded(); samePlan(want, S.fpl.slice(L.start).map(plain).join(" "), wrong);
  if (o.freq && Math.abs(S.nav[0].a - o.freq) > .005) wrong.push("tuned to " + S.nav[0].a);
  if (o.nav === "BC") { if (vec) T.afcsPress("BC"); } else T.afcsPress("APR"); if (!vec) { a.rollCoupled = "GPS"; if (a.rollArmed === "GPS") a.rollArmed = ""; }
  const map = L.mapIdx, legsTo = S.fpl.slice(L.start, map + 1).map(plain); let steps = null, nav = null, glide = null, worst = 0, low = null, on = -1, turned = 0, hdg0 = 0, far = 0;
  const legs = follow({ wrong, max: 9000, until: () => S.proc.susp || o.glide && glide && S.alt < elev + 180, each: ({ L: l, say }) => { const i = T.legTo(), fi = T.fafIdx();
    if (i !== on && !S.hold?.active) { on = i; if (i > L.start && pub(i - 1) && i - 1 <= map && S.alt < pub(i - 1) - 60 && !(o.glide && i - 1 >= fi)) say("crosses " + plain(S.fpl[i - 1]) + " at " + r(S.alt) + " ft, " + pub(i - 1) + " published");
      const to = i <= fi ? Math.max(pub(i), ...S.fpl.slice(i, fi + 1).map((_, k) => pub(i + k))) || S.alt : o.glide ? 0 : pub(i) && i < map ? pub(i) : elev + 500; if (to && !["GS", "GP"].includes(a.pitchCoupled)) descend(to, i > fi ? 900 : 700); }
    const H = S.hold; if (H?.active && H.pt != null) { if (H.part === "IN") { turned += T.angDiff(S.hdg, hdg0); if (turned * (H.turn === "LEFT" ? -1 : 1) < -20) say("turns back the wrong way in the procedure turn, not " + H.turn); far = Math.max(far, T.distNm(S, T.wpt(H.fix))); if (far > H.max) say("goes " + r(far, 1) + " NM out in the procedure turn, " + H.max + " at most"); } hdg0 = S.hdg; }
    if (["ALT", "ALTS"].includes(a.pitchCoupled)) S.throttle = .5; if (a.pitchCoupled === o.glide) { glide = a.pitchCoupled; S.throttle = .35; }
    if (i > fi || S.proc.susp) { nav ??= []; if (nav.at(-1) !== a.rollCoupled) nav.push(a.rollCoupled); const M = T.planPt(map), d = T.distNm(S, M); if (d > .5 && S.time - l.t > 25) worst = Math.max(worst, Math.abs(T.cdiDev())); } } });
  if (order(legs).filter(q => q !== "ONWARD").join(" ") !== legsTo.join(" ").replace(/^/, "")) { const got = order(legs).join(" "); if (!legsTo.join(" ").endsWith(got) || !vec) wrong.push("goes to " + got); }
  if (nav?.at(-1) !== o.nav) wrong.push("final approach in " + (nav || "nothing")); if (o.glide && glide !== o.glide) wrong.push(o.glide + " not captured"); if (worst > .3) wrong.push("needle " + r(worst, 2) + " on the final approach");
  const reversal = p.reversal?.includes(tr); if (reversal && !legs.some(l => l.hold)) wrong.push("no course reversal"); if (!reversal && legs.some(l => l.hold)) wrong.push("holds at " + legs.find(l => l.hold).id);
  // Missed, into its hold
  const done = S.alt, miss = S.fpl.slice(map + 1).map(plain); if (o.missedWind) [S.windDir, S.windSpd] = o.missedWind; T.gaPress(); S.throttle = 1; a.ap = true; if (a.rollCoupled !== "GPS") T.afcsPress("NAV"); const hi = Math.min(14500, Math.max(elev + 3000, ...Object.values(p.missedAlt || {}).map(q => q[1]))); climb(hi);
  let part = "", laps = 0; const h = p.hold, gone = follow({ wrong, max: 7200, until: () => h ? laps >= 2 : T.legTo() >= S.fpl.length - 1 && T.distNm(S, T.activeDest()) < .4, each: ({ L: l, say }) => { if (S.alt > hi - 300) S.throttle = Math.min(S.throttle, .65); const H = S.hold; if (!H?.active) return;
    if (H.part !== part) { if (part === "IN" && H.part === "OUT") laps++; part = H.part; } if (laps && H.turn !== h.turn) say("holds to the " + H.turn); if (plain(H.fix) !== plain(h.fix)) say("holds at " + plain(H.fix)); } });
  const got = order(gone).filter(q => miss.includes(q)).join(" "), to = due(miss, gone, done).join(" "); if (got !== to) wrong.push("missed approach goes to " + got + ", not " + to); if (o.over) { const l = gone.find(l => l.id === o.over); if (!(l?.min < .06)) wrong.push("flies by " + o.over + ", not over it: " + r(l?.min ?? 99, 2)); } if (/^GPS/.test(a.rollCoupled) === false) wrong.push("missed approach in " + a.rollCoupled);
  return flown(legs) + " || " + flown(gone); }); }

for (const x of DEPARTURES) departure(x);
for (const x of ARRIVALS) arrival(x);
for (const x of APPROACHES) approach(x);

// --- Set up by hand, as a pilot does for what isn't coded ---
const radial = v => T.wrap360(T.brgTo(T.wpt(v), S)), dme = v => T.distNm(S, T.wpt(v)), direct = v => { const i = S.fpl.indexOf(v); T.dtoActivate(v, i < 0 ? null : i); a.rollCoupled = "GPS"; a.rollArmed = ""; };
const takeoff = (apt, hdg, up = 300) => { const A = T.wpt(apt); put(A, hdg, (A.elev || 0) + up, { throttle: 1, pitch: "FLC", roll: "HDG" }); S.fpl = [apt]; S.fplActive = 0; climb(14000); };
const need = (wrong, ok, what) => { if (!ok) wrong.push(what); return ok; };
/** OBS on the waypoint flown to: out on that course from it until `until`, then OBS off. */
const outbound = (wrong, v, crs, until) => { need(wrong, T.obsPress() && T.obsLabel() === "OBS", "no OBS at " + v); S.crs = crs; need(wrong, run(400, () => Math.abs(T.xtkNm()) < .05 && off(S.trk, crs) < 6 && off(radial(v), crs) < 3) != null, "not established on the " + crs + " from " + v + ": on the " + r(radial(v)));
  need(wrong, run(1500, until) != null, "goes on outbound"); const at = [radial(v), dme(v)]; need(wrong, off(at[0], crs) < 2, "outbound on the " + r(at[0]) + ", not the " + crs); T.obsPress(); need(wrong, T.obsLabel() === "", "OBS stays on"); return at; };
/** A climb in a hold set up at `fix`: joined on `course`, held that way around, up to `top`, and left. */
const climbHold = (wrong, fix, course, turn, top) => { need(wrong, run(2400, () => S.hold?.active) != null, "no hold at " + fix); const H = S.hold; if (!H) return; need(wrong, H.fix === fix && H.turn === turn && T.obsLabel() === "SUSP", "holds at " + H.fix + " " + H.turn + " " + T.obsLabel());
  let turned = 0, was = S.hdg, laps = 0, part = "", worst = 0; run(3600, () => { turned += T.angDiff(S.hdg, was); was = S.hdg; if (S.alt > S.altBug - 20) S.throttle = .7; if (H.part !== part) { if (part === "IN" && H.part === "OUT") { laps++; if (laps === 1) turned = 0; } part = H.part; } if (laps > 1 && H.part === "IN" && !H.turning && dme(fix) < .3) worst = Math.max(worst, off(S.trk, course)); return S.alt >= top && laps >= 3; });
  need(wrong, S.alt >= top - 60 && laps >= 3, "climbs to " + r(S.alt) + " in " + laps + " times around"); need(wrong, turned * (turn === "LEFT" ? -1 : 1) > 500, "turns " + r(turned) + " degrees"); need(wrong, worst < 25, "inbound " + r(worst) + " degrees off " + course);
  T.exitHold(); need(wrong, run(900, () => !S.hold?.active) != null, "does not leave the hold"); };

flight("KAJO: a climb in the hold at PDZ, then on to OCN", wrong => { takeoff("KAJO", 70); S.fpl = ["KAJO", "PDZ", "OCN"]; S.fplActive = 0; T.loadHold("PDZ", { course: 236, turn: "RIGHT" }, 1); direct("PDZ"); T.setAltBug(6000); climbHold(wrong, "PDZ", 236, "RIGHT", 5900); run(5); need(wrong, plain(T.activeDest().id) === "OCN", "goes to " + T.activeDest().id); });
// As in the takeoff minimums: heading 220 to R-346 of OLM, inbound to CARRO, hold north, right turns, 166 inbound, to 4,000
flight("KPWT runway 2: a radial to a fix, a climb in a hold with right turns", wrong => { takeoff("KPWT", 220); S.fpl = ["KPWT", "CARRO"]; S.fplActive = 0; T.loadHold("CARRO", { course: 166, turn: "RIGHT" }, 1); direct("CARRO"); T.setAltBug(4000); T.obsPress(); S.crs = 166; need(wrong, run(900, () => Math.abs(T.xtkNm()) < .06 && off(S.trk, 166) < 6) != null, "does not join the 166 to CARRO"); T.obsPress(); climbHold(wrong, "CARRO", 166, "RIGHT", 3950); });
// Heading 130 to R-340 of CPN, inbound to it, hold north, left turns, 166 inbound, to 10,200
flight("3U3 runway 4: a radial to a VOR, a climb in a hold with left turns", wrong => { takeoff("3U3", 130); S.fpl = ["3U3", "CPN"]; S.fplActive = 0; T.loadHold("CPN", { course: 166, turn: "LEFT" }, 1); direct("CPN"); T.setAltBug(10200); T.obsPress(); S.crs = 160; run(900, () => Math.abs(T.xtkNm()) < .06 || dme("CPN") < 1); T.obsPress(); climbHold(wrong, "CPN", 166, "LEFT", 10150); });
flight("KPRC PRESCOTT THREE, runway 21L: direct DRK, out on R-305 to 9,000 ft, and back", wrong => { takeoff("KPRC", 205); S.fpl = ["KPRC", "DRK"]; S.fplActive = 0; need(wrong, run(900, () => S.alt >= 7300) != null && off(S.hdg, 205) < 3, "heading " + r(S.hdg)); direct("DRK"); need(wrong, run(1500, () => dme("DRK") < .3) != null, "does not come to DRK"); outbound(wrong, "DRK", 305, () => S.alt >= 9000 && dme("DRK") > 2); direct("DRK"); need(wrong, run(900, () => dme("DRK") < .3) != null, "does not come back"); });
flight("KAST ASTORIA THREE, runway 8: heading 080 to 1,000 ft, around to R-294 of AST, back at 2,000 ft", wrong => { takeoff("KAST", 80); S.fpl = ["KAST", "AST"]; S.fplActive = 0; need(wrong, run(300, () => S.alt >= 1000) != null, "no climb"); direct("AST"); outbound(wrong, "AST", 294, () => S.alt >= 2000 && dme("AST") > 2); direct("AST"); need(wrong, run(900, () => dme("AST") < .3) != null, "does not come back"); });
flight("KYKM ZILLA THREE, runway 27: direct YKM, out on R-108 to 4,600 ft, back and hold", wrong => { takeoff("KYKM", 270); S.fpl = ["KYKM", "YKM"]; S.fplActive = 0; direct("YKM"); need(wrong, run(900, () => dme("YKM") < .3) != null, "does not come to YKM"); outbound(wrong, "YKM", 108, () => S.alt >= 4600 && dme("YKM") > 2); T.loadHold("YKM", { course: 288, turn: "RIGHT" }, 1); direct("YKM"); climbHold(wrong, "YKM", 288, "RIGHT", 6000); });

/** By a VOR's radial: on heading `hdg` until the needle comes alive, then along it. */
const join = (wrong, v, crs, hdg, want) => { S.nav[0].a = T.wpt(v).freq; T.setCdi("VOR1"); S.crs = crs; S.hdgBug = hdg; a.rollCoupled = "HDG"; T.afcsPress("NAV"); need(wrong, a.rollArmed === "VOR1" || a.rollCoupled === "VOR1", "NAV arms " + a.rollArmed); need(wrong, run(1500, () => a.rollCoupled === "VOR1") != null, "not captured"); run(420); need(wrong, a.rollCoupled === "VOR1" && Math.abs(T.cdiDev()) < .12, "needle " + r(T.cdiDev(), 2) + " in " + a.rollCoupled);
  const st = T.wpt(v), decl = +st.var.slice(0, -1) * (st.var.endsWith("E") ? 1 : -1), on = T.wrap360(radial(v) + S.magvar - decl); need(wrong, off(on, want) < 1.5, "on the station's " + r(on, 1) + " radial, not the " + want); };
const abeam = (v, rad, nm) => { const st = T.wpt(v), decl = +st.var.slice(0, -1) * (st.var.endsWith("E") ? 1 : -1); return T.destPt(st, rad + decl - S.magvar, nm); };
flight("V23 by the 120 radial of SLI, outbound", wrong => { put(T.wpt("SLI"), 150, 3000); put(abeam("SLI", 140, 12), 80, 3000, { roll: "HDG", ias: 105 }); join(wrong, "SLI", 120, 80, 120); });
flight("the 125 radial of SMO, inbound", wrong => { put(T.wpt("SMO"), 300, 4000); put(abeam("SMO", 138, 22), 340, 4000, { roll: "HDG", ias: 105 }); join(wrong, "SMO", 305, 340, 125); });

// Down a STAR by VNAV: its altitudes accepted by hand [guide p. 267], each crossed within 120 ft of the lower one published
for (const [trans, rwy] of [["EED", "RW01B"], ["MISEN", "RW26B"], ["TNP", "RW19B"]]) flight("KLAS RNDRZ4 " + trans + " " + rwy + " by VNAV", wrong => {
  const p = T.PROCDB.KLAS.ARR.find(q => q.cifp === "RNDRZ4"), load = () => { S.fpl = ["KBUR", "KLAS"]; S.fplActive = 0; T.procApply("ARR", "KLAS", p, trans, false, rwy); return S.proc.loaded.ARR; }, top = 19900; put(T.wpt("KLAS"), 90, 9000); let L = load(); const f = T.wpt(S.fpl[L.start]), c = T.brgTo(f, T.wpt(S.fpl[L.start + 1]));
  put(T.destPt(f, c + 180, 5), c, top, { ias: 120, throttle: 1, wind: [260, 0], bug: 8000 }); a.altRef = top; L = load(); const want = []; for (let i = L.start; i < L.start + L.len; i++) { const alt = T.legAltAt(i); if (alt && alt < top) { S.mfd.legAlt[i] = alt; want.push([plain(S.fpl[i]), alt]); } }
  T.vnvEnable(); S.vnv.fpa = 3; T.dtoActivate(S.fpl[L.start], L.start); T.afcsPress("VNV"); need(wrong, a.pitchArmed === "VPTH", "VNV arms " + a.pitchArmed); let path = 0;
  const legs = follow({ wrong, max: 9000, until: ({ L: l }) => l.i >= L.start + L.len - 1 && S.time - l.t > 5 || l.kind === "MAN", each: ({ say }) => { const v = T.vnvCalc(); if (a.pitchArmed === "VPTH" && !S.vnv.ack && !S.vnv.coupled && v && v.timeToTod > 0 && v.timeToTod < 4 / 60) T.afcsPress("VNV"); S.throttle = a.pitchCoupled === "VPTH" ? .35 : S.alt > 16000 ? 1 : .7; if (a.pitchCoupled === "VPTH" && v) path = Math.max(path, Math.abs(v.vdev)); if (/^(PIT|ROL)$/.test(a.pitchCoupled)) say("falls back to " + a.pitchCoupled); } });
  for (const [id, alt] of want) { const l = legs.find(l => l.id === id); need(wrong, l && l.alt > alt - 60 && l.alt < alt + 120, "crosses " + id + " at " + r(l?.alt ?? 0) + " ft, " + alt + " published"); } need(wrong, path < 100, r(path) + " ft off the path"); return flown(legs); });
