// What a failure looks like: node app/test-failures.mjs
// The annunciation window, the alerts, GPS loss, and the red X's, against the
// Nav III Pilot's Guide 190-00498-08 (App. A, sec. 2.4 and 5.12), the DA40's
// 190-00592-07 and AFMS 190-00492-10, and the handbooks 172SPHBUS / 182TPHBUS.
import fs from "fs";
const pen = { text: [], rects: [], polys: [], lines: [] };
let path = [];
const grad = { addColorStop() {} };
const ctx = () => new Proxy({ measureText: () => ({ width: 10 }), createLinearGradient: () => grad, createRadialGradient: () => grad,
  beginPath() { path = []; }, moveTo(x, y) { path.push([x, y]); }, lineTo(x, y) { path.push([x, y]); },
  fill() { if (path.length) pen.polys.push([this.fillStyle, ...path]); },
  stroke() { if (path.length) pen.lines.push([this.strokeStyle, ...path]); },
  fillRect(x, y, w, h) { pen.rects.push([this.fillStyle, x, y, w, h]); } },
{ get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
class El { constructor(t) { this.tag = t; this.children = []; this.style = {}; } appendChild(c) { this.children.push(c); return c; }
  addEventListener() {} getContext() { return ctx(); } querySelectorAll() { return []; } setAttribute() {} }
const byId = {};
globalThis.document = { getElementById: id => byId[id] ??= new El("div"), createElement: t => new El(t), body: new El("body") };
byId.units = Object.assign(new El("div"), { appendChild(c) { this.children.push(c); byId[c.id] = c; return c; } });
globalThis.window = { addEventListener() {} };
globalThis.requestAnimationFrame = () => {};
const src = f => fs.readFileSync(new URL(f, import.meta.url), "utf8").replace(/\/\*@full-only\*\/[\s\S]*?\/\*@\/full-only\*\//g, "");
globalThis.__pen = pen;
(0, eval)("(()=>{" + ["font-public.js", "textures-public.js", "aircraft.js","voice-clips.js","audio-synth.js", "checklists.js", "state.js", "data-faa.js", "data-map.js", "data-obstacles.js","data-airports.js", "wx.js", "charts-data.js",
  "pfd.js", "eis.js", "mfd.js", "wpt.js", "aux-pages.js", "nrst.js", "svt.js", "topo.js", "navmap.js", "wxmap.js", "bezel.js", "main.js", "mobile.js"].map(src).join("\n") + `
;{const g=glyphText;glyphText=(c,s,x,y,size,col,al)=>{__pen.text.push({s:String(s),x,y,size,col,al});};
 const q=tinted;tinted=(n,col)=>{__pen.text.push({s:"#"+n,col});return q(n,col);};}
globalThis.T={S,setFail,stepSim,drawPFD,drawMFD,onSoftkey,pfdSoftLabels,navSignal,setAircraft,addAircraft,AIRCRAFT,setCdi,dataBarValue,afcsPress,lruRows,FAIL_NAMES,mapCfg,vnvCalc,vnvIndications,vnvEnable,clearPlan};})()`);
const { S, setFail } = T;
let bad = 0, n = 0;
const A = (ok, msg) => { n++; if (!ok) { bad++; console.error("FAIL " + msg); } };
const c = ctx();
const draw = f => { for (const k in pen) pen[k].length = 0; f(c); return { text: [...pen.text], rects: [...pen.rects], polys: [...pen.polys], lines: [...pen.lines] }; };
const pfd = () => draw(T.drawPFD), mfd = () => draw(T.drawMFD);
const fly = s => { for (let i = 0; i < s * 10; i++) T.stepSim(0.1); };
const at = (d, s) => d.text.find(t => t.s === s), has = (d, s) => !!at(d, s);
const cas = d => d.text.filter(t => t.x === 880 && t.y < 420).map(t => t.s + (t.col === "#FF0000" ? "!" : t.col === "#FFFF00" ? "?" : "")).join();
const E0 = structuredClone(S.engine);
const reset = (id = "172S") => { for (const k of T.FAIL_NAMES) if (S.fail[k]) setFail(k, false); T.setAircraft(id); T.clearPlan(); S.fpl = ["KCDW", "DOWDY", "KTEB"]; Object.assign(S.afcs,{ap:false,fd:true,rollCoupled:"ROL",rollArmed:"",pitchCoupled:"PIT",pitchArmed:"ALTS",pitchArmed2:"",apr:false}); S.trimIas=105; S.throttle=0.62; S.fplActive = 0; S.directTo = null;
  Object.assign(S, { lat: 40.895, lon: -74.3, hdg: 360, trk: 360, roll: 0, pitch: 2, alt: 2500, ias: 105, tas: 108, gs: 108, pfdSoft: 0, pfdPanel: null, alerts: [], alertsOver: [], alertsNew: false, cdiSource: "GPS" });
  Object.assign(S.engine, structuredClone(E0), { fuelL: 20, fuelR: 20 }); S.pfd.hsiFormat = "360"; S.mfd.page = "NAVMAP"; fly(1); fly(6); S.alertsNew = false; S.alertsOver = []; pfd(); };
const enroute = () => { reset(); Object.assign(S, { fpl: ["KCDW", "KTEB"], lat: 42.6, lon: -76.6 }); fly(1); };
const read = (v, s = 1.2) => { for (let i = 0; i < s * 10; i++) { Object.assign(S.engine, v); T.stepSim(0.1); } Object.assign(S.engine, v); };

// --- Annunciation Window: the airplane's own alerts, from what is measured
reset(); A(cas(pfd()) === "", "nothing annunciated while all is well: " + cas(pfd()));
for (const k of T.FAIL_NAMES) if (!/Display$/.test(k)) { reset(); setFail(k, true); fly(1.2); A(cas(pfd()) === "", k + " failed is no annunciation: " + cas(pfd())); }
reset(); read({ oilP: 15 }); A(cas(pfd()) === "OIL PRESSURE!", "oil pressure under 20 PSI, red: " + cas(pfd()));
setFail("oilP", true); read({ oilP: 15 }); A(cas(pfd()) === "OIL PRESSURE!", "a separate switch: also with its gauge failed [172SPHBUS sec. 7]");
reset(); read({ volts: 24 }); A(cas(pfd()) === "LOW VOLTS!", "either bus under 24.5 V: " + cas(pfd()));
reset(); read({ essVolts: 24 }); A(cas(pfd()) === "LOW VOLTS!", "the essential bus too");
reset(); read({ volts: 32.5 }); A(cas(pfd()) === "HIGH VOLTS!", "over 32 V");
reset(); read({ co: 60 }); A(cas(pfd()) === "CO LVL HIGH!", "50 PPM of CO and up");
reset(); read({ vac: 3 }); A(cas(pfd()) === "LOW VACUUM?", "vacuum under 3.5 in, yellow");
setFail("vac", true); read({ vac: 3 }); A(cas(pfd()) === "", "a gauge that has failed says nothing");
reset(); read({ sbyAmps: -1 }, 5); A(cas(pfd()) === "", "standby battery: not before 10 s"); read({ sbyAmps: -1 }, 6); A(cas(pfd()) === "STBY BATT?", "discharging for 10 s");
reset(); read({ fuelL: 4 }, 30); A(cas(pfd()) === "", "low fuel: not before a minute"); read({ fuelL: 4 }, 32); A(cas(pfd()) === "LOW FUEL L?", "under 5 gallons for a minute: " + cas(pfd()));
reset("182T"); read({ fuelR: 7 }, 62); A(cas(pfd()) === "LOW FUEL R?", "182T: under 8 gallons");
reset("DA40"); read({ oilP: 22, volts: 23, fuelL: 2 }); A(cas(pfd()) === "OIL PRES LO!,L FUEL LOW?,LOW VOLTS?", "the DA40's own words and colors: " + cas(pfd()));
reset(); read({ volts: 24, vac: 3 }); T.onSoftkey("PFD", 11); read({ volts: 24, vac: 3, oilP: 15 });
{ const d = pfd(); A(cas(d) === "OIL PRESSURE!,LOW VOLTS!,LOW VACUUM?", "the new one first");
  A(d.rects.filter(([, x, y, w, h]) => x > 875 && w > 100 && h === 1 && y < 420).length === 1, "a white line between new and acknowledged"); }
{ const own = { ...T.AIRCRAFT["172S"], id: "OWN" }; delete own.cas; T.addAircraft(own); reset("OWN"); read({ oilP: 5 }); A(cas(pfd()) === "", "a host's airplane without a list annunciates nothing");
  let threw = ""; try { T.addAircraft({ ...own, id: "OWN2", cas: [{ msg: "X", level: "RED" }] }); } catch (e) { threw = e.message; } A(/cas/.test(threw), "and a wrong list is refused: " + threw); }

// --- The softkey and the Alerts Window
const key = () => T.pfdSoftLabels()[11], keyBox = () => { const r = pfd().rects.filter(([, x, y]) => x === 938 && y === 742); return r.length ? r[0][0] : ""; };
const lit = () => { const s = new Set(); for (let i = 0; i < 12; i++) { fly(0.1); s.add(keyBox()); } return [...s].filter(Boolean).join(); };
reset(); A(key() === "ALERTS" && lit() === "", "no alert, a plain key");
read({ oilP: 15 }); A(key() === "WARNING", "a warning: " + key()); { S.time = Math.floor(S.time) + 1; A(keyBox() === "#FF0000", "white on red, flashing: " + keyBox()); }
T.onSoftkey("PFD", 11); A(key() === "ALERTS" && S.pfdPanel !== "ALERTS", "the press acknowledges it, no window yet: " + key());
S.pfdFlash = null; A(keyBox() === "#C0C0C0", "ALERTS stays black on white while there is one");
reset(); read({ vac: 3 }); A(key() === "CAUTION", "a caution"); S.time = Math.floor(S.time) + 1; A(keyBox() === "#FFFF00", "black on yellow");
reset(); setFail("magnetometer", true); A(key() === "ADVISORY", "a failure is an advisory"); T.onSoftkey("PFD", 11); A(key() === "ALERTS" && S.pfdPanel === "ALERTS", "acknowledged, its window open");
const says = (names, re, msg) => { reset(); for (const k of names) setFail(k, true); fly(1.2); A(re.test(S.alerts.join("|")), msg + ": " + S.alerts.join("|")); };
says(["magnetometer"], /^HDG FAULT - AHRS1 magnetometer fault has occurred\.$/, "HDG FAULT");
says(["adc"], /^AHRS1 TAS - AHRS1 not receiving airspeed\.$/, "no air data: AHRS1 TAS");
says(["ahrs"], /^AHRS1 SERVICE - AHRS1 needs service\. Return unit for repair\.$/, "AHRS");
says(["gps1"], /^GPS1 FAIL - GPS1 is inoperative\.\|AHRS1 GPS - AHRS1 using backup GPS source\.$/, "GPS1");
says(["gps2"], /^GPS2 FAIL - GPS2 is inoperative\.$/, "GPS2");
says(["gps1", "gps2"], /GPS1 FAIL.*GPS2 FAIL.*GPS NAV LOST - Loss of GPS navigation\. GPS fail\..*AHRS1 GPS - AHRS1 not receiving any GPS information\./, "both");
says(["ahrs", "magnetometer", "gps1", "gps2"], /^(?!.*AHRS1 GPS)(?!.*HDG FAULT.*HDG FAULT)/, "an AHRS that has failed says no more, and nothing twice");
says(["xpdr"], /^XPDR1 FAIL - XPDR1 is inoperative\.$/, "transponder");
says(["oilP"], /^$/, "a gauge has its red X only");

// --- GPS
reset(); A(T.navSignal("GPS"), "GPS to begin with");
for (const k of ["gps1", "gps2", "gia1", "gia2"]) { reset(); setFail(k, true); fly(0.2); const d = pfd(); A(T.navSignal("GPS") && !has(d, "LOI") && !has(d, "NO GPS POSITION"), k + " alone: the other receiver takes over"); }
for (const p of [["gps1", "gps2"], ["gia1", "gia2"], ["gia1", "gps2"], ["gps1", "gia2"]]) { reset(); p.forEach(k => setFail(k, true)); A(!T.navSignal("GPS"), p.join("+") + ": no GPS left"); fly(0.2);
  const d = pfd(), m = mfd(), l = at(d, "LOI"), g = at(d, "GPS");
  A(l && l.col === "#FFFF00" && l.x === g.x && l.y > 531, p + ": LOI yellow, lower left"); A(has(d, "TERM") && !has(d, "DR"), "no dead reckoning in the terminal area");
  A(has(d, "NO GPS POSITION") && has(m, "NO GPS POSITION"), "NO GPS POSITION on both maps"); A(!has(d, "XTK"), "no cross-track without a position");
  A(T.dataBarValue("GS") === "___KT" && T.dataBarValue("ETE") === "__:__" && T.dataBarValue("TRK") === "___°" && T.dataBarValue("DIS") === "__._NM" && T.dataBarValue("DTK") !== "___°", "dashes: " + ["GS", "ETE", "TRK", "DIS", "DTK"].map(T.dataBarValue));
  A(has(d, "__._") && !d.text.some(t => t.s === "#diamond"), "PFD: DIS in dashes, no track on the HSI"); A(d.text.some(t => t.s === "NO WIND"), "no wind without a ground track"); }
reset(); { const own = JSON.stringify(mfd().text); setFail("gps1", true); setFail("gps2", true); fly(20); const a = JSON.stringify(mfd().text.filter(t => /^K/.test(t.s))); fly(60); A(own && a === JSON.stringify(mfd().text.filter(t => /^K/.test(t.s))), "the map stands still where GPS was lost"); }
reset(); S.nav[0].a = 115.7; T.setCdi("VOR1"); setFail("gps1", true); setFail("gps2", true); fly(0.2); { const d = pfd(); A(T.navSignal() && !has(d, "LOI"), "a VOR goes on without GPS"); } T.setCdi("GPS");
reset(); setFail("gps1", true); setFail("gps2", true); fly(1); setFail("gps2", false); fly(1); { const i = at(pfd(), "INTEG OK"); A(i && i.col === "#FFFFFF" && !has(pfd(), "LOI"), "INTEG OK, white"); } fly(5); A(!has(pfd(), "INTEG OK"), "for 5 seconds");
{ const lay = on => { const m = T.mapCfg(); m.navRing = m.altArc = m.windVector = on; m.trkVector.on = m.fuelRng.on = on; }, count = on => { lay(on); const d = mfd(); return d.lines.length + d.polys.length + d.text.length; }, was = structuredClone(T.mapCfg());
  reset(); const more = count(true) - count(false); for (const k of ["gps1", "gps2"]) setFail(k, true); fly(0.2); const none = count(true) - count(false); Object.assign(T.mapCfg(), was);
  A(more > 0 && none === 0, "nothing drawn around an airplane whose place isn't known: " + more + "/" + none); }
// Dead reckoning
enroute(); A(S.phase === "ENR", "enroute: " + S.phase); T.setAircraft("172S"); S.afcs.fd = true; S.afcs.ap = true; S.afcs.rollCoupled = "GPS"; setFail("gps1", true); setFail("gps2", true); fly(1);
{ const d = pfd(), m = mfd(), r = at(d, "DR"), g = at(d, "GPS"); A(r && r.col === "#FFFF00" && r.x > g.x && Math.abs(r.y - g.y) < 1 && !has(d, "ENR"), "DR where the phase was"); A(!has(d, "LOI") && !has(d, "NO GPS POSITION"), "and no LOI");
  A(T.navSignal("GPS") && S.afcs.rollCoupled === "GPS", "still navigating, the autopilot still coupled: " + S.afcs.rollCoupled);
  A(d.text.some(t => t.s === "#arrowSolid" && t.col === "#FFFF00") && d.text.some(t => t.s === "#arrowSolid" && t.col === "#FF00FF"), "the deviation bar yellow, the pointer not"); A(d.text.some(t => t.s === "#diamond" && t.col === "#FFFF00"), "the track yellow");
  A(m.text.filter(t => t.s === "DR" && t.col === "#FFFF00").length === 1, "DR over the airplane on the map"); const k = m.text.findIndex(t => t.s === "GS"); A(m.text[k + 1].col === "#FFFF00", "GS yellow"); const q = m.text.findIndex(t => t.s === "DTK"); A(m.text[q + 1].col === "#FF00FF", "DTK not");
  A(S.alerts.some(a => /^GPS NAV LOST/.test(a)), "GPS NAV LOST"); }
fly(60 * 19); A(T.navSignal("GPS"), "19 minutes: still there"); Object.assign(S, { lat: 42.6, lon: -76.6 }); fly(70); A(!T.navSignal("GPS") && S.afcs.rollCoupled !== "GPS" && has(pfd(), "DR"), "after 20 the bar goes, and the autopilot with it");
enroute(); setFail("gps1", true); setFail("gps2", true); fly(1); Object.assign(S, { lat: 40.9, lon: -74.3 }); fly(1); A(!T.navSignal("GPS") && has(pfd(), "LOI"), "into the terminal area: no more dead reckoning");
enroute(); for (const k of ["gps1", "gps2", "adc", "ahrs"]) setFail(k, true); fly(1); A(has(pfd(), "LOI") && !has(pfd(), "DR"), "without airspeed and heading there is nothing to reckon with");

// No vertical navigation in dead reckoning, nor without a position [guide p. 450]
for (const far of [true, false]) { far ? enroute() : reset(); S.mfd.legAlt = far ? { 1: 1500 } : { 1: 1000 }; T.vnvEnable(); fly(0.2); A(T.vnvCalc(), "VNV with GPS"); Object.assign(S.afcs, { ap: true, fd: true, rollCoupled: "GPS", pitchCoupled: "VPTH", pitchArmed: "" });
  setFail("gps1", true); setFail("gps2", true); fly(0.2); A(!T.vnvCalc() && !T.vnvIndications().show && S.afcs.pitchCoupled !== "VPTH", (far ? "dead reckoning" : "no position") + ": no VNV, " + S.afcs.pitchCoupled); if (far) A(S.afcs.rollCoupled === "GPS", "the course is still flown"); S.mfd.legAlt = {}; }

reset(); S.mfd.legAlt = { 1: 1000 }; T.vnvEnable(); fly(0.2); const vnvWas = !!T.vnvCalc(); setFail("adc", true); fly(0.2); A(vnvWas && !T.vnvCalc() && !T.vnvIndications().show, "nor without an altitude"); S.mfd.legAlt = {};

// --- Heading
for (const f of ["360", "ARC"]) { reset(); S.pfd.hsiFormat = f; S.hdg = 350; setFail("magnetometer", true); const d = pfd(), h = at(d, "HDG"), t = at(d, "TRK"), hx = d.text.filter(q => q.s === "HDG" && q.col === "#FFFF00")[0];
  const v = d.text.find(q => /^\d\d\d$/.test(q.s) && q.col === "#FF00FF" && Math.abs(q.x - 460) < 20);
  A(hx && t && v && hx.x === t.x && t.x < v.x - 30 && hx.y < t.y, f + ": HDG crossed out over TRK, both left of the track: " + JSON.stringify([hx, t, v])); A(v && +v.s === Math.round(S.trk || 360), "the track in the heading's box");
  A(f === "ARC" || d.text.some(q => q.s === "#diamond"), "the track pointer stays"); A(!d.polys.some(p => p[0] === "#FFFFFF" && p.length === 4 && p.slice(1).every(([x, y]) => Math.abs(x - 460) < 15 && y > 370 && y < 520) && f === "360"), "no lubber line for a heading there isn't");
  setFail("gps1", true); setFail("gia2", true); const e = pfd(); A(!has(e, "TRK") && e.text.some(q => q.s === "HDG" && q.col === "#FFFF00" && Math.abs(q.x - 460) < 2) && !e.text.some(q => q.s === "#diamond"), f + ": no GPS either: HDG alone, no track"); }

// --- Attitude and air data
reset(); setFail("ahrs", true); { const d = pfd(), w = at(d, "ATTITUDE FAIL"); A(w && w.col === "#FFFF00" && w.x === 460, "ATTITUDE FAIL in one line");
  A(d.polys.some(p => p[0] === "#FFFFFF" && p.slice(1).some(([x, y]) => Math.abs(y + 190.4) < 1)), "the roll scale stays"); const x = d.lines.filter(l => l[0] === "#FF0000" && Math.abs(l[1][0] - l[2][0]) > 300); A(x.length === 2 && x.flatMap(l => [l[1], l[2]]).every(([, y]) => y <= 343), "the X ends above the heading");
  A(d.rects.some(r => /^#3/.test(r[0]) && r[3] > 300 && r[4] > 300), "on dark red"); }
reset(); setFail("adc", true); { const d = pfd(), col = w => d.text.filter(t => t.col === "#FFFF00" && t.s.length === 1 && Math.abs(t.x - w) < 1).sort((a, b) => a.y - b.y).map(t => t.s).join("");
  const xs = [...new Set(d.text.filter(t => t.col === "#FFFF00" && t.s.length === 1).map(t => t.x))].sort((a, b) => a - b).map(col); A(xs.join() === "AIRSPEED,FAIL,ALTITUDE,FAIL,VERTSPEED,FAIL", "words down the tapes: " + xs);
  A(!d.rects.some(([k, x, , w, h]) => k === "#000000" && h > 300 && (x === 240 || x === 855)), "nothing black beside the tapes"); A(!["Y", "G", "X"].some(s => d.text.some(t => t.s === s && t.x === 256.5)), "no speed flags"); A(has(d, "29.92") && has(d, "TAS"), "altimeter setting kept, TAS crossed out"); }
reset(); setFail("xpdr", true); A(has(pfd(), "XPDR FAIL"), "XPDR FAIL");
reset(); setFail("gia1", true); { const d = pfd(); A(!has(d, "115.70") && has(d, "NAV1"), "no frequencies from a GIA that has failed"); }
reset(); setFail("gia1", true); A(T.lruRows().find(r => r[0] === "GPS1")[1] && !T.lruRows().find(r => r[0] === "GPS2")[1], "System Status: GPS1 with its GIA");
console.log(bad ? `${bad} of ${n} FAILED` : `ALL PASS (${n} checks: failures as the guides show them)`); process.exit(bad ? 1 : 0);
