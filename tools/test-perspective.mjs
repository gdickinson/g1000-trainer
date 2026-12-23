// Perspective+ asserts: oracle-capture fidelity (Dec 22, 2026) + guards.
// Rows/EIS verbatim from capture; SR22 uncaptured placeholder.
import fs from "fs"; import vm from "vm";
const A = (c, m) => { if (!c) throw new Error("ASSERT " + m); console.log("ok -", m); };
const js = fs.readFileSync(new URL("../app/perspective.js", import.meta.url), "utf8");
// Slice 26: load shared legacy data modules ahead of perspective.js,
// exactly as build-perspective inlines them (data-faa legacy tail
// stripped; charts plate images omitted in harness for speed).
const readApp = f => fs.readFileSync(new URL("../app/" + f, import.meta.url), "utf8");
let faaJs = readApp("data-faa.js");
faaJs = faaJs.slice(0, faaJs.indexOf("// Replace synthetic DB"));
let chartJs = readApp("charts-data.js");
chartJs = chartJs.slice(0, chartJs.indexOf("const CHART_IMGS"));
const ctx = { console }; vm.createContext(ctx);
vm.runInContext([faaJs, readApp("data-map.js"), readApp("wx.js"),
  chartJs, js].join("\n"), ctx);
const P = ctx.__PERSP, { PERSP, S } = P;
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
A(eq(PERSP.pfdRows.top, ["","Map/HSI","TFC Map","PFD Opt","OBS","CDI","DME","XPDR","Ident","TMR/REF","Nearest","Alerts"]),
  "PFD top row verbatim (slot1 blank proven, DME not ADF/DME)");
A(eq(PERSP.pfdRows.mapHsi.slice(0,3), ["Layout","Detail","All"]) &&
  PERSP.pfdRows.mapHsi[10] === "Back" && PERSP.pfdRows.mapHsi[11] === "Message", "Map/HSI sublevel verbatim");
A(PERSP.pfdRows.pfdOpt[5] === "Bearing1" && PERSP.pfdRows.pfdOpt[7] === "Bearing2", "PFD Opt bearings pos6/8");
A(eq(PERSP.pfdRows.xpdrCode, ["0","1","2","3","4","5","6","7","Ident","BKSP","Back","Message"]), "XPDR Code row verbatim");
A(eq(PERSP.mfdGroups, ["Map","WPT","Aux","FPL","CHKLST","NRST","EIS"]), "MFD groups incl CHKLST");
A(eq(PERSP.mfdRows["Navigation Map"], ["Engine","","Map Opt","","","","","","Detail","All","Charts","Checklist"]),
  "MFD Nav Map row verbatim");
A(PERSP.mfdRows["Engine"][1] === "Anti-Ice" && PERSP.mfdRows["Engine"][5] === "Assist" &&
  !JSON.stringify(PERSP.mfdRows).includes("Lean"), "EIS Engine row, no Lean/System invented");
A(PERSP.airframes.SR20.eis.pwr === 67 && PERSP.airframes.SR20.fuelGal === 56 &&
  PERSP.airframes.SR22T.fuelGal === 92 && PERSP.airframes.SR22T.eis.egt === 1550, "EIS captured values");
A(PERSP.airframes.SR22.captured === false && PERSP.airframes.SR22.cyl === 6 &&
  PERSP.airframes.SR22.tit === false && PERSP.airframes.SR22.fuelScaleMax === 40 &&
  PERSP.airframes.SR22.ffBand === "black-rop-lop" && PERSP.airframes.SR22.v === null &&
  PERSP.airframes.SR22.eis.pwr === null && PERSP.airframes.SR22.eis.egt === null,
  "SR22 manual config 6bar/noTIT/F40/black band, V+demo unknown");
A(PERSP.airframes.SR22T.tit === true && PERSP.airframes.SR22T.fuelScaleMax === 40 &&
  PERSP.airframes.SR22T.ffBand === "cyan-lop" && PERSP.airframes.SR22T.eis.ess === 27.0 &&
  PERSP.airframes.SR22T.eis.m1 === 32.0 && PERSP.airframes.SR22T.eis.tks === 2.6 &&
  PERSP.airframes.SR22T.eis.o2 === 1750 && PERSP.airframes.SR20.fuelScaleMax === 25,
  "SR22T complete (TIT/F40/cyan/Ess27/M32/TKS2.6/O2 1750), SR20 F/25");
A(PERSP.gmcKeys.includes("LVL") && PERSP.gmcKeys.includes("VNV") && !PERSP.gmcKeys.includes("VNAV"), "GMC LVL+VNV");
A(PERSP.gcuAlpha.includes("Q") && PERSP.gcuAlpha.includes("BKSP") && PERSP.gcuKeys.includes("EMERG"), "GCU QWERTY+EMERG");
// State machine
P.perspPressPFD(1); A(S.pfdRow === "mapHsi", "Map/HSI opens sublevel");
P.perspPressPFD(0); A(S.pfdRow === "layout", "Layout sub-sublevel");
P.perspPressPFD(1); A(S.layout === "Inset Map", "Layout select");
P.perspPressPFD(10); P.perspPressPFD(10); A(S.pfdRow === "top", "Back x2 to top");
P.perspPressPFD(4); A(S.pfdRow === "top", "OBS greyed no-op");
P.perspPressPFD(5); A(S.cdi === "VOR1", "CDI GPS->VOR1");
P.perspOpenEngine(); A(S.engineWindow === true && S.pfdRow === "top", "SR20 Engine toggle, no sublevel (access capture-only)");
P.perspPressPFD(7); P.perspPressPFD(7); A(S.pfdRow === "xpdrCode", "XPDR Code entry");
[1,2,3,4].forEach(d => P.perspPressPFD(d));
A(S.xpdrCode === "1234" && S.pfdRow === "xpdr", "code entry 1234 returns to XPDR row");
P.perspBezelKey("PFD MENU"); A(S.popup === "setup", "MENU PFD Setup");
P.perspBezelKey("PFD MENU"); A(S.popup === "demo", "MENU again Demo POS/VEL");
P.perspSetAirframe("SR22T"); P.perspOpenEngine();
A(S.pfdRow === "engineT" && P.pfdRowLabels()[1] === "System", "SR22T Engine/System sublevel");
P.perspSetAirframe("SR22"); P.perspOpenEngine();
A(S.pfdRow === "engineT" && /inferred candidate/.test(S.status), "SR22 Engine row inferred candidate, labelled");
P.perspSetAirframe("SR20");
P.perspPressMFD(0); A(S.mfdGroup === "EIS" && S.mfdPage === "Engine", "MFD Engine softkey -> EIS page");
P.perspPressMFD(1); A(S.mfdRow === "Anti-Ice", "Anti-Ice sublevel");
P.perspPressMFD(11); A(S.mfdRow === null, "Anti-Ice Back");
P.perspPressMFD(10); A(S.mfdRow === "Initial Usable Fuel", "Fuel-W&B -> Initial Usable Fuel");
P.perspPressMFD(11); A(S.mfdGroup === "Aux", "W&B key -> Aux W&B");
A(P.perspSetMFD("FPL") && P.mfdRowLabels()[5] === "VNV Prof", "FPL page row");
A(!P.perspSetMFD("BOGUS") && !P.perspSetAirframe("C172"), "rejects non-Cirrus");
const html = fs.readFileSync(new URL("../app/perspective.html", import.meta.url), "utf8");
A(html.includes("Not affiliated with or endorsed by Garmin"), "disclaimer present");
A(!html.includes("perspective/full"), "no private gated path literal");
A(html.includes('id="persp-start"') && html.includes('id="persp-groups"'), "click-to-start + page tabs");
A(html.includes("MFD right bezel blank"), "MFD right bezel blank per capture");
// Slice 3 measured geometry (Dec 22, 2026 capture; aspect 1.402)
const g = PERSP.geom;
A(PERSP.raster.w === 1280 && PERSP.raster.h === 902 &&
  Math.abs(PERSP.raster.w / PERSP.raster.h - g.aspect) < 0.003, "raster 1280x902, native PNG aspect 1.419");
A(g.topBarH === 0.0726 && g.horizonY === 285 / 768 && g.softY === 0.961 && g.infoY === 0.887,
  "top bar/horizon(guest285)/info/softkey y slice10");
A(JSON.stringify(g.asiX) === JSON.stringify([154 / 1024, 241 / 1024]) &&
  JSON.stringify(g.altX) === JSON.stringify([703 / 1024, 809 / 1024]) &&
  JSON.stringify(g.vsiX) === JSON.stringify([808 / 1024, 863 / 1024]),
  "ASI/ALT/VSI x spans from guest field rects slice10");
A(g.hsi.x === 460 / 1024 && g.hsi.y === 582 / 768 && g.hsi.rW === 160.3 / 1024,
  "HSI centre guest(460,582) tick-outer 160.3 slice10");
A(g.eisW === 0.146 && g.inset.y[0] === 0.657 && g.inset.y[1] === 0.926, "EIS strip + inset native PNG");
A(g.sky[0] === "#191166" && g.ground[0] === "#a93a0e" && g.land === "#6b8021" && g.hsiDisc === "#1c1314" && g.font.xScale === 0.84 && g.softBg === "#191919",
  "SVT-off measured colours sky/ground/land/softkey");
A(g.svtLocked === true && S.svtLocked === true && !JSON.stringify(g).includes("runway"), "SVT locked out, no runway");
P.perspPressPFD(3); P.perspPressPFD(0); A(S.pfdRow === "svt", "PFD Opt > SVT sublevel");
P.perspPressPFD(1); A(S.pfdRow === "svt" && !S.toggles["svt:Terrain"], "Terrain toggle locked out no-op");
P.perspPressPFD(10); P.perspPressPFD(10); A(S.pfdRow === "top", "SVT Back x2 to top");
A((html.match(/width="1280" height="902"/g) || []).length === 2, "both canvases 1280x902");
A(html.includes("#343434"), "bezel colour in HTML");
A(g.land === "#6b8021", "land colour geom (slice7)");
const js8 = fs.readFileSync(new URL("../app/perspective.js", import.meta.url), "utf8");
A(js8.includes("Slice 8: MFD native-PNG rebuild (840x592"), "slice8 native MFD");
A(js8.includes("nPanel(c, 613, 62, 833, 243") && js8.includes("nPanel(c, 142, 62, 542, 292") &&
  js8.includes("S.fplView === \"Narrow\" ? 360 : 482") && js8.includes("nPanel(c, fpx, 52, 833, 372") && js8.includes("nPanel(c, 130, 140, 832, 563"),
  "MFD panel rects native PNG");
A(js8.includes('"141.8IN"') && js8.includes('"18.3%"') && PERSP.airframes.SR20.eis.used === 7.6,
  "W&B/GAL Used capture values");

// Slice 10 anisotropic full-frame transform (reverts slice 9 crop)
const gst = PERSP.guest;
A(gst.w === 1024 && gst.h === 768 && gst.sx === 0.8203125 &&
  Math.abs(gst.sy - 592 / 768) < 1e-12 && gst.y0 === 0 &&
  gst.display.w === 840 && gst.display.h === 592,
  "guest 1024x768 -> display 840x592 sx0.8203125 sy0.7708333 y0=0");
A(Math.abs(gst.sy / gst.sx - 0.9396) < 0.0001, "guest circles ellipse ry/rx 0.9396");
A(JSON.stringify(gst.fields.asi) === "[154,115,87,340]" &&
  JSON.stringify(gst.fields.alt) === "[703,114,106,342]" &&
  JSON.stringify(gst.fields.vsi) === "[808,131,55,307]",
  "PFD field rects ASI/ALT/VSI guest");
A(gst.horizon.cx === 460 && gst.horizon.cy === 285 &&
  gst.hsi.cx === 460 && gst.hsi.cy === 582 && gst.hsi.r === 146 &&
  gst.hsi.tickOuter === 160.3, "horizon (460,285), HSI (460,582) r146 tickOuter 160.3");
A(gst.tick.alt100 === 57.0 && gst.tick.asi10 === 56.4 &&
  gst.tick.vsi1000 === 67.6 && gst.tick.pitchDeg === 6.92,
  "tick/pitch guest scales ALT57 ASI56.4 VSI67.6 pitch6.92");
A(Math.abs(gst.softPitch - 85.333) < 0.001 &&
  P.advWidth("TMR/REF", 15, false) === 65 &&
  P.advWidth("TMR/REF", 15, false) < gst.softPitch,
  "TMR/REF advance 65 guest px fits 85.33 softkey pitch");
A(P.advWidth("0123456789", 15, false) === 110 &&
  P.advWidth("111", 17, true) === P.advWidth("888", 17, true),
  "tabular digit advances (regular + condensed)");
A(P.advWidth("Checklist", 15, false) === 65, "Checklist cap-15 advance 65");
A(JSON.stringify(gst.gauge.sweep) === "[150,375]" &&
  JSON.stringify(gst.gauge.needle) === "[0.4778,0.1194]" &&
  gst.gauge.arcSeg === 49 && gst.gauge.tickLenFrac === -0.2,
  "gauge arc model sweep/needle/49-seg/tick frac");
A(JSON.stringify(gst.hsiR) === "[1,0.8,0.44,0.25,0.055]" &&
  gst.hsiTickRatio === 0.57, "HSI radii fractions + tick ratio");
A(gst.tape.colCx === 34 && JSON.stringify(gst.tape.w) === "[71,70]" &&
  JSON.stringify(gst.tape.altRanges) === "[200,400,600,800,1000,1100]" &&
  gst.tape.altFieldH === 342 && Math.abs(gst.tape.altFieldH / gst.tape.altRange * 100 - 57) < 1e-9,
  "tape column/width + ALT range table, fieldH342/600=57px per100ft");
const js9 = fs.readFileSync(new URL("../app/perspective.js", import.meta.url), "utf8");
A(js9.includes("c.setTransform(1.25 * kx, 0, 0, (902 / 768) * ky, 0, 0)") &&
  !js9.includes("cropH") && !js9.includes("y0: 23.16"),
  "anisotropic guest transform, slice9 crop reverted");
A(js9.includes("function nGauge") && js9.includes("G.labelR[0] * rg + G.labelR[1]"),
  "gauge label radius 0.8r-10 guest");
A(!/garmin.*(font|texture|asset)|atlas_|\.rgba/.test(js9),
  "no proprietary asset/private references in perspective.js");
// Slice 12 popups/state/AFCS/bezel geometry
A(JSON.stringify(PERSP.bezel.display) === "[164,76,1024,768]" &&
  PERSP.bezel.w === 1352 && PERSP.bezel.h === 976 &&
  PERSP.bezel.softkeyY === 898 &&
  PERSP.bezel.softkeyX0 === 164 + 1024 / 24 &&
  PERSP.gmc.native[0] === 800 &&
  PERSP.gcu.native[0] === 748 && PERSP.gcu.wheels.length === 4,
  "bezel/GMC/GCU geometry constants (slice23 softkeyX0 display-derived, y898)");
A(JSON.stringify(PERSP.popupRect) === "[716,491,302,220]" &&
  PERSP.popupRectCandidate === true && PERSP.afcsCandidate === true,
  "popup/AFCS candidate-labelled");
P.perspSetAirframe("SR20");
A(P.pfdRowLabels()[11] === "Message", "slot12 Message unacknowledged");
P.perspPressPFD(11); A(S.popup === "alerts", "Alerts popup opens");
P.perspPressPFD(11); A(S.alertsAck === true && P.pfdRowLabels()[11] === "Alerts",
  "ack -> Alerts label");
P.perspPressPFD(9); A(S.popup === "tmr", "TMR/REF popup");
P.perspPressPFD(9); A(S.popup === null, "TMR/REF toggles off");
P.perspPressPFD(6); A(S.popup === "dme", "DME tuning popup");
P.perspPressPFD(6);
P.perspPressPFD(10); A(S.popup === "nearest", "Nearest popup");
P.perspPressPFD(10);
P.perspPressPFD(3); P.perspPressPFD(2);
A(S.aoa === "Auto" && P.pfdRowLabels()[2] === "Auto", "AOA value cycle Off->Auto");
P.perspPressPFD(4); A(S.dmeInfo === false, "PFD Opt DME info toggle off");
P.perspPressPFD(4); A(S.dmeInfo === true, "DME info toggle on");
P.perspPressPFD(9); A(S.baro === "29.92IN", "STD Baro");
P.perspPressPFD(8); P.perspPressPFD(7);
A(S.altUnits === "IN", "ALT Units select IN");
P.perspPressPFD(10); P.perspPressPFD(10);
P.perspPressPFD(1); P.perspPressPFD(1);
A(S.detail === "3" && P.pfdRowLabels()[2] === "3", "Detail cycle All->3");
P.perspPressPFD(3); A(S.toggles.Traffic === true, "Map overlay toggle");
P.perspPressPFD(10);
P.perspPressPFD(7); P.perspPressPFD(6);
A(S.xpdrCode === "1200" && /candidate value/.test(S.status),
  "slice28 VFR code 1200 candidate-labelled");
P.perspPressPFD(7); A(S.popup === "xpdr" && S.pfdRow === "xpdrCode", "XPDR code popup");
P.perspPressPFD(10); A(S.popup === null, "Back closes XPDR popup");
P.perspPressPFD(10);
S.lastPressMs = 1000;
A(P.perspExpireSublevel(1000 + 46000) === false, "top level no expiry");
P.perspPressPFD(1); S.lastPressMs = 1000;
A(P.perspExpireSublevel(1000 + 46000) === true && S.pfdRow === "top", "45s sublevel revert");
P.perspPressGMC("AP"); P.perspPressGMC("HDG"); P.perspPressGMC("ALT");
A(S.afcs.ap && S.afcs.lat === "HDG" && S.afcs.vert === "ALT", "AFCS AP/HDG/ALT state");
P.perspPressGMC("LVL");
A(S.afcs.lat === "LVL" && S.afcs.vert === "LVL", "LVL both axes");
P.perspPressGCU("HOME"); A(S.mfdPage === "Navigation Map", "GCU HOME");
const html12 = fs.readFileSync(new URL("../app/perspective.html", import.meta.url), "utf8");
A(html12.includes('id="persp-gmc-panel"') && html12.includes('id="persp-gcu-panel"') &&
  html12.includes("1352/976") && html12.includes("MFD right bezel blank"),
  "bezel/GMC/GCU panels in HTML");
// Slice 13 declutter + geometry/interaction/mobile
S.detail = "All"; A(P.detailDensity() === 1, "Detail All density 1");
S.detail = "1"; A(P.detailDensity() === 0.25, "Detail 1 density 0.25");
S.detail = "All";
P.perspSetMFD("Map", "Navigation Map"); P.perspPressMFD(8);
A(S.detail === "3" && P.mfdRowLabels()[9] === "3", "MFD Detail cycle + value cell");
S.detail = "All";
A(Math.abs(164 / 1352 - 0.1213) < 0.001 && Math.abs(1024 / 1352 - 0.7574) < 0.001 &&
  Math.abs(768 / 976 - 0.7869) < 0.001, "bezel display rect percentages");
const html13 = fs.readFileSync(new URL("../app/perspective.html", import.meta.url), "utf8");
A(html13.includes('name="viewport"') && html13.includes("@media (max-width:600px)") &&
  html13.includes("flex:1 1 340px") && html13.includes("aspect-ratio:1352/976") &&
  html13.includes("left:12.130178%") && html13.includes("width:75.739645%"),
  "mobile viewport + responsive bezel geometry (slice23 6dp canvas %)");
A(html13.includes('id="persp-start"'), "click-to-start retained (mobile)");

// Slice 14 private/full seam: markers, placeholder, synthetic fixture
const html14 = fs.readFileSync(new URL("../app/perspective.html", import.meta.url), "utf8");
A(html14.includes("<!--@persp-overlay-->") && html14.includes("__VARIANT__") &&
  html14.includes("<!--@full-only-->") && html14.includes("<!--@public-only-->"),
  "variant markers + overlay placeholder in HTML");
A(!js9.includes("std_hsi_") && !js9.includes("font-persp") &&
  !js9.includes("textures-persp"), "no private stems in perspective.js");
A(P.PERSP_ASSETS === null && P.drawPart({}, "hsiTicks", 0, 0, 10, 10) === false,
  "absent assets: drawPart no-op fallback");
// Synthetic data-only fixture atlas/part (generated in-test, no assets)
const fixture = {
  font: { pages: ["data:,fixture"], families: { cond: { 15: { cap: 15,
    baseline: 15, glyphs: { 65: [0, 0, 0, 10, 15, 12, 0],
                            66: [0, 10, 0, 9, 15, 9, 0] } } },
    reg: { 15: { cap: 15, baseline: 15, glyphs: { 65: [0, 0, 0, 10, 15, 14, 0] } } } } },
  parts: { hsiTicks: { src: "data:,part", w: 8, h: 16, anchor: [4, 16],
                       tintable: true } } };
const ctx2 = { console, Image: class { constructor() {
    this.complete = true; this.naturalWidth = 64; this.naturalHeight = 64; } },
  document: { addEventListener() {}, createElement: () => ({ width: 0, height: 0,
    getContext: () => ({ drawImage() {}, fillRect() {} }) }) },
  __PERSP_ASSETS__: fixture };
vm.createContext(ctx2); vm.runInContext(js, ctx2);
const P2 = ctx2.__PERSP;
A(P2.PERSP_ASSETS === fixture && P2.perspFontRow(true, 14).cap === 15,
  "fixture assets visible, nearest cap row");
const calls = [];
const stub = { save() {}, restore() {}, translate() {}, rotate() {},
  scale() {}, fillText(t) { calls.push(["fillText", t]); },
  drawImage(...a) { calls.push(["drawImage", a.length]); },
  measureText: () => ({ width: 10 }) };
A(P2.drawPart(stub, "hsiTicks", 100, 100, 28, 14) === true &&
  calls.some(c => c[0] === "drawImage"), "drawPart draws fixture part");
calls.length = 0;
// capGuest = fontPx*0.66/1.25 = 15 -> fontPx = 15*1.25/0.66
const wAB = P2.gtxt(stub, "AB", 0, 0, 15 * 1.25 / 0.66, "#fff",
                    "left", 1.25, true, "Arial", 700, 15);
A(wAB === P.advWidth("AB", 15, true) * 1.25 &&
  calls.filter(c => c[0] === "drawImage").length === 2 &&
  !calls.some(c => c[0] === "fillText"),
  "atlas text: 2 glyph blits, advance-sum width unchanged");
calls.length = 0;
P2.gtxt(stub, "A◆", 0, 0, 15 * 1.25 / 0.66, "#fff", "left", 1.25,
        true, "Arial", 700, 15);
A(calls.some(c => c[0] === "fillText") && ctx2.__PERSP_FALLBACKS__ === 1,
  "missing glyph per-glyph fallback counted");
// Slice 16: inset/info draw order, EIS gauge inverse-map, strip anchors
A(js8.indexOf("Bottom info strip background first") <
  js8.indexOf("Inset map + GS/TAS") &&
  js8.indexOf('ptxt(c, "TA OFF SCALE", ix + 79') > js8.indexOf("Inset map + GS/TAS"),
  "info background before inset (TA/UNRES not overpainted)");
A(js8.includes("const cy = 128, r = 62;") &&
  js8.includes("diameter 151 guest px"),
  "EIS gauge cy128 r62 inverse-mapped (guest d151, not 188)");
A(js8.includes('row("GAL Used"') && js8.includes(", 284, 19)") &&
  js8.includes('oilBar("Oil °F", e.oilF, 0.55, 308)'),
  "EIS strip anchors GAL Used284 OilF308 native");
A(html.includes("flex:1 1 340px") && !html.includes("97vw"),
  "mobile unit width no horizontal overflow");
// Slice 17 bezel/keyboard fidelity: exact panel rects + seam
A(PERSP.bezel.softkeyPitch === 1024 / 12 &&
  Math.abs(PERSP.bezel.softkeyX0 + 11 * PERSP.bezel.softkeyPitch -
           (164 + 23 * 1024 / 24)) < 1e-9 &&
  JSON.stringify(PERSP.bezel.softkeyRect) === "[54,29]" &&
  PERSP.bezel.pfdKnobs[3][1] === 1276 && PERSP.bezel.mfdKnobs[1][1] === 76 &&
  PERSP.bezel.screws.length === 6 && PERSP.bezel.garmin[0] === 676,
  "bezel softkey row/knob columns/screws/GARMIN header");
A(JSON.stringify(PERSP.bezel.pfdKeys.map(k => k[0])) ===
    JSON.stringify(["D\u2192","MENU","FPL","PROC","CLR","ENT"]) &&
  JSON.stringify(PERSP.bezel.pfdKeys[1][2]) === "[1284,663,1328,697]",
  "PFD bezel key grid exact rects");
A(PERSP.gmc.keys.length === 10 &&
  JSON.stringify(PERSP.gmc.keys.find(k => k[0] === "LVL")[1]) === "[371,83,434,129]" &&
  JSON.stringify(PERSP.gmc.keys.find(k => k[0] === "ALT")[1]) === "[662,199,725,245]" &&
  JSON.stringify(PERSP.gmc.pitchWheel) === "[478,62,546,208]" &&
  PERSP.gmc.hdgKnob[0] === 106 && PERSP.gmc.altKnob[0] === 693,
  "GMC exact key rects/knobs/pitch wheel");
A(PERSP.gcu.keys.length === 55 &&
  JSON.stringify(PERSP.gcu.keys.find(k => k[0] === "Q")[2]) === "[32,412,79,459]" &&
  JSON.stringify(PERSP.gcu.keys.find(k => k[0] === "BKSP")[2]) === "[642,412,706,459]" &&
  JSON.stringify(PERSP.gcu.keys.find(k => k[0] === "+/-")[2]) === "[651,334,696,379]" &&
  PERSP.gcu.keys.filter(k => k[3] === "num").length === 10 &&
  PERSP.gcu.keys.filter(k => k[3] === "alpha").length === 28,
  "GCU exact key rects (55 visual keys, numeric+QWERTY grids)");
const html17 = fs.readFileSync(new URL("../app/perspective.html", import.meta.url), "utf8");
const js17 = fs.readFileSync(new URL("../app/perspective.js", import.meta.url), "utf8");
A(html17.includes("container-type:inline-size") && html17.includes(".ghost button") &&
  js17.includes("bezelSVG") && js17.includes("panelImg") &&
  js17.includes('"GARMIN"') && !js17.includes("softkeyX0: 230"),
  "vector bezel/panel art + generic panel-image seam, slice17 softkey x230 gone (slice23)");
// Slice 18 motion/sim + control coupling
S.afcs = { ap: false, fd: false, lat: null, vert: null, armed: null };
P.perspSimStart(); S.sim.altSel = 4500; S.sim.hdgBug = 355;
A(S.sim.running && S.sim.ias > 100 && S.sim.alt === 4500, "demo flight airborne start");
const h0 = S.sim.hdg;
P.perspKnob("HDG", 30); A(S.sim.hdgBug === 25, "HDG knob bug 355+30=025");
P.perspPressGMC("AP"); P.perspPressGMC("HDG"); P.perspPressGMC("ALT");
for (let i = 0; i < 240; i++) P.perspSimStep(0.25);
A(Math.abs(((S.sim.hdg - 25 + 540) % 360) - 180) < 12,
  "AP HDG mode turns toward bug (hdg " + S.sim.hdg.toFixed(0) + ")");
A(Math.abs(S.sim.alt - S.sim.altSel) < 350, "AP ALT holds sel (alt " + Math.round(S.sim.alt) + ")");
P.perspKnob("ALT SEL", 5); A(S.sim.altSel === 5000, "ALT SEL knob +500");
P.perspKnob("BARO", -3); A(Math.abs(S.sim.baroIn - 29.89) < 0.001, "BARO knob");
P.perspKnobPush("BARO"); A(S.sim.baroIn === 29.92, "BARO push STD");
P.perspKnob("COM", 4); A(Math.abs(S.sim.com1Stby - 118.275) < 0.001, "COM tune standby");
P.perspFlipFlop("COM"); A(Math.abs(S.sim.com1 - 118.275) < 0.001,
  "COM flip-flop (bezel flip key; knob push is PUSH 1-2)");
P.perspPressGCU("NAV"); P.perspKnob("MULTI", -4);
A(Math.abs(S.sim.nav1Stby - 108.0) < 0.001, "GCU NAV + MULTI tune (clamped band)");
P.perspPressGCU("Direct-to");
"K81".split("").forEach(k => P.perspPressGCU(k));
A(S.sim.entry === "K81" && S.popup === "dto", "GCU QWERTY DTO entry");
P.perspPressGCU("ENT"); A(S.sim.dto === "K81" && S.popup === null, "DTO ENT accepts");
P.perspKnob("RANGE", 1); A(S.sim.rangeNm === 10, "RANGE knob 7.5->10NM");
const g0 = S.mfdGroup; P.perspKnob("FMS", 1, { coarse: true });
A(S.mfdGroup !== g0, "FMS outer knob page group");
P.perspPressGMC("LVL");
for (let i = 0; i < 120; i++) P.perspSimStep(0.25);
A(Math.abs(S.sim.roll) < 3, "LVL wings level (roll " + S.sim.roll.toFixed(1) + ")");
const eng = P.simEngine();
A(eng.pwr === 67 && eng.rpm > 2000 && eng.ff > 8, "live engine values from throttle");
A(html17.includes('id="persp-sim-controls"'), "sim controls in HTML");
P.perspSimStop();
// Slice 19 Aux candidate pages
for (const pg of ["XM Radio","System Status","System Setup","GPS Status",
                  "Utility","Trip Planning","Video","ADS-B Status",
                  "Connext Setup","Databases"]) {
  A(!!P.PAGE_DEFS[pg] && P.PAGE_DEFS[pg].row.length === 12 &&
    /manual/.test(P.PAGE_DEFS[pg].src), "Aux candidate page " + pg);
  A(P.perspSetMFD("Aux", pg) && P.mfdRowLabels().length === 12,
    "Aux page reachable " + pg);
}
P.perspSetMFD("Aux", "XM Radio"); P.perspPressMFD(4);
A(S.pageSub["XM Radio"] === "Channel" && /candidate/.test(S.status),
  "XM Channel candidate sublevel, labelled (slice25)");
P.perspSetMFD("Map", "Navigation Map");
// Slice 20 Map/WPT/NRST/FPL candidate pages
for (const [grp, pg] of [["Map","Traffic Map"],["Map","Stormscope"],
    ["Map","Weather Data Link"],["Map","TAWS-B"],["Map","IFR/VFR Charts"],
    ["WPT","VOR Info"],["WPT","User Waypoint"],["NRST","Nearest VOR"],
    ["NRST","Nearest Frequencies"],["FPL","Standby Flight Plan"],
    ["FPL","Flight Plan Catalog"]]) {
  A(PERSP.mfdPages[grp].includes(pg) && !!P.PAGE_DEFS[pg] &&
    P.perspSetMFD(grp, pg) && P.mfdRowLabels().length === 12,
    "candidate page " + grp + "/" + pg);
}
P.perspSetMFD("WPT", "Airport Info"); P.perspPressMFD(6);
A(/candidate/.test(S.status), "Airport DP subpage candidate-labelled");
P.perspSetMFD("Map", "Navigation Map");
// Slice 21 EIS subpages + PFD popups
P.perspSetMFD("EIS", "Engine"); P.perspPressMFD(10);
A(S.mfdRow === "Initial Usable Fuel", "Fuel-W&B subpage");
P.perspPressMFD(1); A(S.fuelInit === 56, "Full fuel SR20 56 GAL");
P.perspPressMFD(2); A(S.fuelInit === null && /unknown/.test(S.status), "Tabs value unknown ? (slice25, was invented 40)");
P.perspPressMFD(10); A(S.fuelInit === null, "Undo clears initial fuel");
P.perspPressMFD(11); A(S.mfdGroup === "Aux", "W&B key to Aux");
P.perspSetMFD("EIS", "Engine"); P.perspPressMFD(1);
A(S.mfdRow === "Anti-Ice", "Anti-Ice subpage");
P.perspPressMFD(0); A(S.antiIce === "Left", "Anti-Ice Left");
P.perspPressMFD(5); A(S.assist === false || S.mfdRow === "Anti-Ice", "Anti-Ice row stable");

// Slice 22 bezel label metrics + scalable layout
A(js9.includes('"VOL PUSH", 10') && js9.includes('top, 17, "lab strong"') &&
  js9.includes('"EMERG", 9') && js9.includes('"DEFAULT", 9') &&
  !js9.includes('top, 27') && !js9.includes('words[0], 18'),
  "slice22 bezel labels native-measured sizes, no collisions");
A(js9.includes("function perspFitCanvas") && js9.includes("devicePixelRatio"),
  "slice22 canvas backing follows display x DPR");
const html22 = fs.readFileSync(new URL("../app/perspective.html", import.meta.url), "utf8");
A(html22.includes("max-width:2400px") && html22.includes("flex:1 1 340px") &&
  html22.includes("max-width:1180px") && !html22.includes("min(680px"),
  "slice22 scalable stage/units to 2400px");
// Slice 23 softkey alignment: hardware button centre x == onscreen
// cell centre x for all 12 positions, both units (shared geometry).
// Cell centre artwork = display.x + (i+0.5)*display.w/12; button
// centre = softkeyX0 + i*softkeyPitch, %-positioned over the same
// unit box as the canvas, so equality here is equality at any scale.
{
  const Bz = PERSP.bezel;
  let maxOff = 0;
  for (let i = 0; i < 12; i++) {
    const cell = Bz.display[0] + (i + 0.5) * Bz.display[2] / 12;
    const btn = Bz.softkeyX0 + i * Bz.softkeyPitch;
    maxOff = Math.max(maxOff, Math.abs(btn - cell));
  }
  A(maxOff < 1e-9,
    "slice23 button centre == cell centre all 12 (max offset " +
    maxOff.toExponential(1) + " artwork px; was +23.33)");
  A(js9.includes("B.display[0] + (i + 0.5) * B.display[2] / 12"),
    "slice23 buildUnit derives button centre from display rect");
  const html23 = fs.readFileSync(
    new URL("../app/perspective.html", import.meta.url), "utf8");
  A(html23.includes("left:12.130178%") &&
    html23.includes("width:75.739645%") &&
    html23.includes("top:7.786885%") &&
    html23.includes("height:78.688525%"),
    "slice23 canvas display-rect % at 6dp (164/1352 etc.)");
}
// Slice 24 demo dynamics depth: invariants, not captured values.
// ESP/AOA/stall thresholds + annunciations are candidate-labelled.
{
  const step = sec => { for (let i = 0; i < sec * 4; i++) P.perspSimStep(0.25); };
  const near = (v, t, tol) => Math.abs(v - t) <= tol;
  P.perspSetAirframe("SR20");
  // Captured ground state untouched until the demo starts.
  S.sim = P.SIM0();
  S.afcs = { ap: false, fd: false, lat: null, vert: null, armed: null };
  A(!S.sim.running && S.sim.ias === 0 && S.sim.alt === 1100 &&
    S.sim.windKt === 0 && P.mapOffsetPx(20)[0] === 0 &&
    P.mapOffsetPx(20)[1] === 0, "slice24 ground capture state, map offset zero");
  A(Object.keys(P.SCENARIOS).join(",") ===
    "takeoff,cruise,approach,steep,stall" && !P.perspScenario("bogus"),
    "slice24 scenario presets takeoff/cruise/approach/steep/stall");
  // Engine spool lag + RPM/manifold/FF coupling.
  P.perspScenario("cruise"); P.perspSetThrottle(1);
  P.perspSimStep(0.25);
  A(S.sim.power > 0.67 && S.sim.power < 0.82,
    "slice24 spool lag: power chases lever (0.25s " +
    S.sim.power.toFixed(2) + ")");
  step(5);
  const engFull = P.simEngine();
  A(S.sim.power > 0.95 && engFull.rpm > 2600 && engFull.ff > 12 &&
    engFull.man <= 29.92 * Math.exp(-S.sim.alt / 27000) + 0.35,
    "slice24 full power RPM/manifold(capped at ambient)/FF");
  P.perspSetThrottle(0.2); P.perspSimStep(0.25);
  A(S.sim.power > 0.75, "slice24 spool-down lag");
  // Energy trade: pull = climb + decel, push = descend + accel.
  P.perspScenario("cruise"); P.perspPressGMC("AP");
  P.perspYokeInput({ pitch: 0.6, roll: 0 }); step(10);
  const pull = { ias: S.sim.ias, alt: S.sim.alt };
  P.perspScenario("cruise"); P.perspPressGMC("AP");
  P.perspYokeInput({ pitch: -0.6, roll: 0 }); step(10);
  A(pull.alt > 4600 && pull.ias < 112 && S.sim.alt < 4400 &&
    S.sim.ias > 124, "slice24 energy: pull climbs/decels, push descends/accels");
  // Trim flies the aircraft hands-off; yoke axes clamp.
  P.perspScenario("cruise"); P.perspPressGMC("AP");
  P.perspYokeInput({ pitch: 0, roll: 0 }); P.perspSetTrim(4); step(10);
  A(S.sim.pitch > 2, "slice24 nose-up trim raises pitch hands-off");
  P.perspSetTrim(-3); step(10);
  A(S.sim.pitch < -1, "slice24 nose-down trim lowers pitch");
  P.perspYokeInput({ roll: 5, pitch: -5, rudder: 5 });
  A(S.sim.yokeRoll === 1 && S.sim.yokePitch === -1 && S.sim.rudder === 1,
    "slice24 yoke/rudder axes clamp to +/-1");
  // FD alone displays, never flies; AP couples at standard rate.
  P.perspScenario("cruise"); P.perspPressGMC("AP");
  S.sim.hdgBug = 85; step(10);
  A(Math.abs(((S.sim.hdg - 355 + 540) % 360) - 180) < 2 &&
    S.sim.fdRoll > 10, "slice24 FD-only: chevron target, heading unchanged");
  P.perspScenario("cruise"); S.sim.hdgBug = 85;
  let maxRate = 0, maxBank = 0;
  for (let i = 0; i < 120; i++) { P.perspSimStep(0.25);
    maxRate = Math.max(maxRate, Math.abs(S.sim.turnRate));
    maxBank = Math.max(maxBank, Math.abs(S.sim.roll)); }
  A(maxRate <= 3.25 && maxBank <= P.stdBank(S.sim.tas) + 2.5 &&
    Math.abs(((S.sim.hdg - 85 + 540) % 360) - 180) < 25,
    "slice24 AP HDG standard-rate turn (max " + maxRate.toFixed(2) +
    "deg/s, bank " + maxBank.toFixed(1) + ")");
  // NAV cross-track capture + APR glidepath descent.
  P.perspScenario("cruise"); P.perspPressGMC("NAV");
  S.sim.navXtk = 1.2; const xtk0 = S.sim.navXtk; step(30);
  A(S.afcs.lat === "NAV" && S.sim.navXtk < xtk0 - 0.15,
    "slice24 AP NAV closes cross-track error");
  P.perspScenario("approach"); step(20);
  A(S.afcs.lat === "APR" && S.sim.vs < -250 && S.sim.alt < 2400,
    "slice24 APR lateral + glidepath descent");
  // VS -> ALT capture, FLC speed, VNV climb, LVL recovery.
  P.perspScenario("cruise"); P.perspPressGMC("VS");
  S.sim.vsSel = 600; S.sim.altSel = 5000;
  step(5);
  A(P.simAnnunciations().armed.includes("ALTS"),
    "slice24 ALTS armed (manual name, slice25) annunciation during VS climb");
  step(65);
  A(S.afcs.vert === "ALT" && Math.abs(S.sim.alt - 5000) < 160,
    "slice24 VS captures ALT at selected altitude");
  P.perspScenario("cruise"); P.perspPressGMC("FLC");
  S.sim.flcIas = 100; step(25);
  A(S.sim.ias < 112 && S.sim.alt > 4500,
    "slice24 FLC pitches for target IAS (climb at cruise power)");
  P.perspScenario("cruise"); P.perspPressGMC("VNV");
  S.sim.altSel = 5500; step(40);
  A(S.sim.alt > 4780, "slice24 VNV climbs toward selected altitude");
  P.perspScenario("steep"); P.perspPressGMC("LVL"); step(15);
  A(Math.abs(S.sim.roll) < 4 && S.afcs.ap,
    "slice24 LVL recovers wings level with AP engaged");
  // ESP roll/pitch protection (candidate limits), overrideable.
  P.perspScenario("cruise"); P.perspPressGMC("AP");
  S.sim.roll = 55; P.perspYokeInput({ roll: 0, pitch: 0 });
  P.perspSimStep(0.25);
  const espSeen = S.sim.espActive && S.sim.espRoll;
  step(10);
  A(espSeen && S.sim.roll < 46,
    "slice24 ESP roll protection nudges back toward candidate limit");
  P.perspScenario("cruise"); P.perspPressGMC("AP");
  S.sim.pitch = 32; P.perspYokeInput({ pitch: 0, roll: 0 });
  P.perspSimStep(0.25);
  A(S.sim.espPitch && P.simAnnunciations().candidate === true,
    "slice24 ESP pitch protection, candidate-labelled annunciation");
  // Stall/AOA + recovery.
  P.perspScenario("stall");
  A(S.aoa === "On" && S.sim.aoaPct >= P.SIM_CAND.aoaWarnPct,
    "slice24 stall preset: AOA indication on, warning band");
  step(6);
  A(S.sim.stall && S.sim.vs < -600,
    "slice24 stall break: AOA over candidate limit, sink develops");
  P.perspYokeInput({ pitch: -0.6, roll: 0, rudder: 0 });
  P.perspSetThrottle(0.85); step(12);
  A(!S.sim.stall && S.sim.aoaPct < P.SIM_CAND.aoaWarnPct && S.sim.ias > 85,
    "slice24 stall recovery: push + power restores AOA/speed");
  // Wind vector: head/tail/cross effects on GS and track.
  P.perspScenario("cruise"); P.perspSetWind(355, 30); step(1);
  const gsHead = S.sim.gs, tasC = S.sim.tas;
  P.perspSetWind(175, 30); step(1);
  A(gsHead < tasC - 20 && S.sim.gs > tasC + 20,
    "slice24 wind vector head/tail GS (" + Math.round(gsHead) +
    "/" + Math.round(S.sim.gs) + " vs TAS " + Math.round(tasC) + ")");
  P.perspScenario("cruise"); P.perspSetWind(270, 30); step(1);
  A(((S.sim.trk - S.sim.hdg + 540) % 360) - 180 > 8,
    "slice24 crosswind drifts track east of heading");
  // Coordinated turn: slip without rudder, less with rudder.
  P.perspScenario("steep"); P.perspYokeInput({ rudder: 0 }); step(3);
  const slipNoRudder = Math.abs(S.sim.slip);
  A(S.sim.roll > 30 && S.sim.turnRate > 5.5 && S.sim.loadFactor > 1.2,
    "slice24 steep turn bank/rate/load factor");
  P.perspYokeInput({ rudder: 0.42 }); step(1);
  A(Math.abs(S.sim.slip) < slipNoRudder,
    "slice24 rudder coordinates the turn (slip " +
    slipNoRudder.toFixed(1) + " -> " + S.sim.slip.toFixed(1) + ")");
  // Traffic relative motion + altitude trend.
  P.perspScenario("cruise");
  S.sim.traffic[0] = { dx: 0, dy: 5, dh: 175, spd: 100, vs: 500, alt: 4500 };
  step(10);
  A(S.sim.traffic[0].dy < 4.5 && S.sim.traffic[0].alt > 4550,
    "slice24 traffic closes head-on and climbs (relative motion)");
  // Map pan/range live.
  P.perspScenario("cruise"); step(20);
  const off1 = P.mapOffsetPx(150 / S.sim.rangeNm);
  A(Math.abs(off1[1]) > 5, "slice24 map ground offset moves with ownship");
  P.perspKnobPush("RANGE");
  A(S.sim.mapPan === true, "slice24 RANGE push enters map pan");
  P.perspMapPan(2, 1);
  const off2 = P.mapOffsetPx(150 / S.sim.rangeNm);
  A(off2[0] < off1[0] && off2[1] > off1[1],
    "slice24 map pan shifts ground symbology");
  P.perspKnob("RANGE", 1);
  A(S.sim.rangeNm === 10 &&
    Math.abs(P.mapOffsetPx(150 / S.sim.rangeNm)[1]) <
    Math.abs(off2[1]), "slice24 RANGE knob rescales map offset");
  P.perspKnobPush("GCU RANGE");
  A(S.sim.mapPan === false, "slice24 RANGE push exits map pan");
  // Fuel burn/quantity integration + EIS fuel calculation.
  P.perspScenario("cruise");
  const rem0 = S.sim.fuelL + S.sim.fuelR, used0 = S.sim.fuelUsed;
  step(60);
  const rem1 = S.sim.fuelL + S.sim.fuelR, eFuel = P.simEngine();
  A(rem1 < rem0 - 0.08 && near(S.sim.fuelUsed - used0, rem0 - rem1, 0.02) &&
    near(S.sim.fuelUsed + rem1, 56, 0.05),
    "slice24 fuel burn integrates (used+rem=capacity)");
  A(eFuel.rem !== undefined && eFuel.timeRemH > 3 &&
    eFuel.rangeNm > 400 && eFuel.econ > 8,
    "slice24 EIS fuel rem/time/range/econ live");
  // Scenario outcomes.
  P.perspScenario("takeoff"); step(30);
  A(!S.sim.onGround && S.sim.alt > 1300 && S.sim.ias > 70 &&
    S.sim.vs > 400, "slice24 takeoff preset rotates and climbs");
  P.perspScenario("cruise"); step(30);
  A(near(S.sim.alt, 4500, 60) && near(S.sim.ias, 118, 6),
    "slice24 cruise preset holds altitude/speed on AP");
  P.perspScenario("approach"); step(30);
  A(S.sim.vs < -250 && S.sim.ias > 72 && S.sim.ias < 98,
    "slice24 approach preset stable descent");
  // Input wiring present in the DOM layer.
  const js24 = fs.readFileSync(
    new URL("../app/perspective.js", import.meta.url), "utf8");
  A(js24.includes("persp-yoke") && js24.includes("dataset.scenario") &&
    js24.includes("heldKeys") && js24.includes("persp-telemetry") &&
    js24.includes("candidate") && js24.includes("ESP"),
    "slice24 drag-yoke/scenarios/held-keys/telemetry wired");
  const html24 = fs.readFileSync(
    new URL("../app/perspective.html", import.meta.url), "utf8");
  A(html24.includes("#persp-yoke") && html24.includes("slice 24"),
    "slice24 yoke styling + page note");
  P.perspSimStop();
}

// Slice 25 candidate refine / AFCS / popup geometry / font audit
{
  const js25 = fs.readFileSync(new URL("../app/perspective.js", import.meta.url), "utf8");
  // Unproven candidate values purged to ?/----
  for (const bad of ["184  Chill", "Flight ID|N8568S", "Kansas City Class B",
                     "Contrast|50%", "0+25", "SV 12"])
    A(!JSON.stringify(P.PAGE_DEFS).includes(bad), "slice25 invented candidate value removed: " + bad);
  A(js25.includes("CANDIDATE layout/values (?)"), "slice25 candidate ? labelling");
  // AFCS annunciation model (manual Fig 7-2 / Tables 7-1..7-5)
  P.perspSetAirframe("SR20");
  S.afcs = { ap: false, fd: false, lat: null, vert: null, flashUntil: 0 };
  P.perspPressGMC("FD");
  let ann = P.afcsAnnunciations();
  A(ann.lat.text === "ROL" && ann.vert.text === "PIT" && ann.centre === "FD" &&
    ann.candidate === true, "slice25 FD-only ROL/PIT defaults, candidate-labelled");
  P.perspPressGMC("HDG"); P.perspPressGMC("VS");
  S.sim.vs = 500; S.sim.alt = 3000; S.sim.altSel = 4500;
  ann = P.afcsAnnunciations();
  A(ann.lat.text === "HDG" && ann.lat.ref === "355°" &&
    ann.vert.text === "VS" && ann.armed.includes("ALTS"),
    "slice25 HDG ref + VS with ALTS armed");
  S.cdi = "GPS"; P.perspPressGMC("APR"); P.perspPressGMC("VNV");
  ann = P.afcsAnnunciations();
  A(ann.lat.text === "GPS" && ann.vert.text === "VPTH" &&
    ann.armed.includes("GP") && ann.armed.includes("ALTV"),
    "slice25 APR GPS+GP armed, VNV VPTH+ALTV");
  A(PERSP.afcsLimits.vs[0] === -3000 && PERSP.afcsLimits.vs[1] === 1500 &&
    PERSP.afcsLimits.flc[0] === 80 && PERSP.afcsLimits.flc[1] === 185 &&
    PERSP.afcsLimits.flashMs === 10000, "slice25 manual AFCS limits/flash");
  S.sim.vsSel = 0; for (let i = 0; i < 40; i++) P.perspKnob("DN/UP", -1);
  A(S.sim.vsSel === 1500, "slice25 VS wheel clamps +1500 (manual)");
  for (let i = 0; i < 80; i++) P.perspKnob("DN/UP", 1);
  A(S.sim.vsSel === -3000, "slice25 VS wheel clamps -3000 (manual)");
  S.afcs = { ap: false, fd: false, lat: null, vert: null, flashUntil: 0 };
  // Popup geometry from exemplar constants
  const L0 = P.popupLayout("Demo Mode", ["Group|POS/VEL"]);
  A(L0.right === 1018 && L0.bottom === 711 && L0.w === 302 && L0.h === 220 &&
    L0.x === 716 && L0.y === 491, "slice25 popup exemplar anchor exact");
  const L1 = P.popupLayout("Nearest Airports",
    ["KIXD|084°  0.1NM  TWR 133.000", "GCU FREQ auto-tune candidate"]);
  A(!L1.overflow && L1.right === 1018 && L1.bottom === 711 && L1.y > 56,
    "slice25 popup widens from content, no overflow, below top bar");
  const L2 = P.popupLayout("References", Array(7).fill("Vx|? unknown"));
  A(L2.h > 220 && L2.bottom === 711 && L2.y > 56,
    "slice25 popup height by row count from bottom anchor");
  // Font-anchor audit: every softkey label fits the 85.33 guest pitch
  const rows25 = [...Object.values(PERSP.pfdRows),
    ...Object.values(PERSP.mfdRows),
    ...Object.values(P.PAGE_DEFS).map(d => d.row)];
  let worst25 = 0, worstLab = "";
  for (const r of rows25) { A(r.length === 12, "slice25 softkey row 12 cells");
    for (const lab of r) if (lab) {
      const w = P.advWidth(lab, 15, true);
      if (w > worst25) { worst25 = w; worstLab = lab; } } }
  A(worst25 <= 1024 / 12 - 6,
    "slice25 softkey labels fit pitch (worst " + worstLab + " " +
    worst25.toFixed(1) + " guest px)");
  // Candidate sublevels navigate (Aux/Map/WPT/NRST/FPL)
  for (const [grp, pg, idx, sub] of [
      ["Aux", "System Setup", 3, "Setup 2"], ["Aux", "Utility", 4, "Scheduler"],
      ["Aux", "Trip Planning", 2, "Manual"], ["Aux", "Video", 2, "Setup"],
      ["Aux", "Connext Setup", 2, "Pair"], ["Aux", "Databases", 3, "Details"],
      ["Map", "Weather Data Link", 9, "More WX"], ["Map", "Traffic Map", 4, "ALT Mode"],
      ["Map", "Stormscope", 4, "Cell"], ["Map", "TAWS-B", 2, "Inhibit"],
      ["NRST", "Nearest Frequencies", 3, "FREQ"]]) {
    P.perspSetMFD(grp, pg); P.perspPressMFD(idx);
    A(S.pageSub[pg] === sub && /candidate/.test(S.status),
      "slice25 sublevel " + pg + ">" + sub);
  }
  // Nav Map Map Opt sublevel + overlays
  P.perspSetMFD("Map", "Navigation Map"); P.perspPressMFD(2);
  A(S.mfdRow === "Map Opt" && P.mfdRowLabels()[2] === "Traffic" &&
    P.mfdRowLabels()[10] === "Back", "slice25 Map Opt candidate row");
  P.perspPressMFD(9); A(S.mapOpts.Legend === true, "slice25 Map Opt Legend on");
  P.perspPressMFD(2); A(S.mapOpts.Traffic === false, "slice25 Map Opt Traffic off");
  P.perspPressMFD(10); A(S.mfdRow === null, "slice25 Map Opt Back");
  S.mapOpts.Traffic = true; S.mapOpts.Legend = false;
  // Airport Info subpages + FPL View
  P.perspSetMFD("WPT", "Airport Info"); P.perspPressMFD(8);
  A(S.airportSub === "APR" && /candidate/.test(S.status),
    "slice25 Airport APR subpage candidate");
  P.perspPressMFD(4); A(S.airportSub === "Info", "slice25 Airport Info default");
  P.perspSetMFD("FPL", "Active Flight Plan"); P.perspPressMFD(4);
  P.perspPressMFD(5);
  A(S.fplView === "Narrow", "slice25/29 FPL View Narrow candidate");
  P.perspPressMFD(4); P.perspPressMFD(11);
  A(S.fplView === "Wide", "slice25/29 FPL View Wide");
  // SR22 unknowns stay ? in candidate pages (no borrowed values)
  P.perspSetAirframe("SR22");
  A(PERSP.airframes.SR22.v === null && PERSP.airframes.SR22.eis.ess === null,
    "slice25 SR22 V/demo still unknown ?");
  P.perspSetAirframe("SR20"); P.perspSetMFD("Map", "Navigation Map");
  const html25 = fs.readFileSync(new URL("../app/perspective.html", import.meta.url), "utf8");
  A(html25.includes("Slice 25"), "slice25 page note");
}
// ---- Slice 26 real FAA data wiring ----
{
  A(P.perspHasData() && P.perspData().meta.cycle === "2026-11-26" &&
    P.perspData().wpts.length > 1500,
    "slice26 FAA CIFP/NASR module loaded (cycle 2026-11-26)");
  A(P.perspWpt("KCDW").name === "Essex County" &&
    P.perspWpt("SAX").kind === "VOR" && P.perspWpt("SAX").freq === 115.7,
    "slice26 real waypoint lookup KCDW/SAX");
  A(P.perspSearch("KCD")[0].id === "KCDW" &&
    P.perspProcs("KCDW", "APR").some(pr => pr.name.includes("RNAV")),
    "slice26 search + CIFP approaches for KCDW");
  A(P.perspCharts("KCDW", "APR").length >= 3 &&
    P.perspData().chartMeta.cycle === "2612",
    "slice26 FAA d-TPP chart list KCDW");
  A(!P.perspInCoverage(),
    "slice26 captured KIXD position outside KCDW coverage (honest)");
  A(P.perspGoDataArea() && P.perspInCoverage() && S.sim.running,
    "slice26 FAA data area repositions into coverage");
  const near = P.perspNearest("APT", 5);
  A(near[0].dist < 15 && near.some(w => w.id === "KCDW"),
    "slice26 nearest airports real (" + near[0].id + " " +
    near[0].dist.toFixed(1) + "NM)");
  A(P.perspNearest("VOR", 3)[0].kind === "VOR" &&
    P.nrstRows("FREQ").every(w => w.freq) &&
    P.nrstRows("AIRSPACE").length > 0,
    "slice26 NRST VOR/FREQ/AIRSPACE rows real");
  A(/FAA 2026-11-26/.test(P.dataAttribution()),
    "slice26 attribution label " + P.dataAttribution());
  // Declutter levels change symbology kinds (functional Detail).
  S.detail = "1"; const d1 = P.detailDensity();
  S.detail = "All"; const dAll = P.detailDensity();
  A(d1 < dAll, "slice26 Detail declutter density 1 < All");
  // Weather module adapter: wx.js sample METAR + winds via S getters.
  const wx = P.perspData().wx;
  A(wx && wx.metars.KCDW && wx.metars.KCDW.cat === "VFR" &&
    S.lat === S.sim.lat && S.fpl === S.nav.active,
    "slice26 wx.js SAMPLE METAR + legacy S adapter");
  // Charts/WX softkeys select real lists/products.
  P.perspSetMFD("Map", "IFR/VFR Charts"); P.perspPressMFD(7);
  A(S.chartTab === "APR", "slice26 Charts APR tab");
  P.perspSetMFD("Map", "Weather Data Link"); P.perspPressMFD(7);
  A(S.wxProd === "METAR" && S.mapOpts.METAR === true,
    "slice26 WX METAR product select");
  P.perspSetMFD("NRST", "Nearest Airports"); P.perspPressMFD(4);
  A(S.mfdPage === "Airport Info" && S.wptSel,
    "slice26 NRST APT softkey -> Airport Info " + S.wptSel);
  const html26 = fs.readFileSync(new URL("../app/perspective.html", import.meta.url), "utf8");
  A(html26.includes("Slice 26") && html26.includes("Open-Meteo") &&
    html26.includes("RainViewer") && html26.includes('src="data-faa.js"'),
    "slice26 page note + attribution + data script tags");
  // Restore captured ground state for any later harness use.
  S.sim = P.SIM0(); S.wptSel = null; S.detail = "All";
  P.perspSetMFD("Map", "Navigation Map");
}
// ---- Slice 27 FPL/PROC editing ----
{
  P.perspGoDataArea();
  S.nav.active = []; S.nav.standby = []; S.nav.catalog = [];
  A(P.perspFplAdd("KCDW") && P.perspFplAdd("SAX") &&
    P.perspFplAdd("KMMU") && S.nav.active.join() === "KCDW,SAX,KMMU",
    "slice27 FPL add legs");
  const legs = P.fplLegStats(S.nav.active);
  A(legs[1].dtk !== null && legs[1].dis > 5 && legs[2].cum > legs[1].cum,
    "slice27 leg DTK/DIS/cumulative real");
  S.nav.cursor = 1; A(P.perspFplMove(1) &&
    S.nav.active.join() === "KCDW,KMMU,SAX", "slice27 FPL move leg");
  P.perspFplMove(-1);
  A(P.perspFplDelete("active", 2) && S.nav.active.length === 2,
    "slice27 FPL delete leg");
  // GCU QWERTY add + DTO with match completion
  P.perspSetMFD("FPL", "Active Flight Plan"); P.perspPressMFD(3);
  A(S.sim.entryKind === "fpl-add", "slice27 New WPT GCU entry");
  "KTE".split("").forEach(k => P.perspPressGCU(k));
  P.perspPressGCU("ENT");
  A(S.nav.active.includes("KTEB"), "slice27 GCU entry match-completes KTEB");
  P.perspPressGCU("Direct-to");
  "KHP".split("").forEach(k => P.perspPressGCU(k));
  P.perspPressGCU("ENT");
  A(S.sim.dto === "KHPN" && P.navGuidance().dest === "KHPN",
    "slice27 DTO real guidance to KHPN");
  P.perspDtoCancel(); A(S.sim.dto === null, "slice27 DTO cancel");
  // Standby + catalog
  P.perspFplAdd("KEWR", "standby"); P.perspFplAdd("KJFK", "standby");
  A(P.perspActivateStandby() && S.nav.active[0] === "KEWR",
    "slice27 standby activate swaps");
  A(P.perspCatalogStore("NYC") && S.nav.catalog[0].legs[1] === "KJFK",
    "slice27 catalog store");
  S.nav.active = ["KCDW"];
  A(P.perspCatalogActivate(0) && S.nav.active.join() === "KEWR,KJFK",
    "slice27 catalog activate");
  A(P.perspCatalogDelete(0) && !S.nav.catalog.length,
    "slice27 catalog delete");
  // VNV profile maths
  S.nav.active = ["KCDW", "KTEB"]; S.nav.activeLeg = 1;
  const vc = P.perspVnvSet("KTEB", 2000, 0, 3.0);
  A(vc && vc.todDis > 0 && vc.vsReq < 0 && vc.dis > 0,
    "slice27 VNV TOD/VS-req computed");
  // PROC approach load with transition + missed + activate/remove
  const pw = P.perspProcOpen("APR", "KCDW");
  A(pw && P.perspProcs("KCDW", "APR").length >= 3 && S.popup === "proc",
    "slice27 PROC window CIFP approaches");
  P.perspPressGCU("ENT"); // -> transition stage
  A(S.procWin && S.procWin.stage === "trans",
    "slice27 PROC transition stage");
  P.perspPressGCU("ENT"); // load
  A(S.nav.proc.APR && S.nav.active.includes("KCDW") &&
    S.nav.proc.APR.missed.length > 0,
    "slice27 approach loaded with missed legs: " +
    S.nav.proc.APR.name);
  A(P.perspProcActivate() && S.afcs.lat === "APR",
    "slice27 approach activate");
  A(P.perspMissed() && S.nav.missed, "slice27 missed approach");
  A(P.perspProcRemove("APR") && !S.nav.proc.APR,
    "slice27 procedure remove");
  // ARR + DEP loading (CIFP STAR/SID where available)
  const starApt = Object.keys(P.perspData().procs)
    .find(a => P.perspProcs(a, "ARR").length);
  P.perspProcOpen("ARR", starApt); P.perspProcLoad("VECTORS");
  A(!!S.nav.proc.ARR, "slice27 STAR loaded " + starApt);
  const sidApt = Object.keys(P.perspData().procs)
    .find(a => P.perspProcs(a, "DEP").length);
  P.perspProcOpen("DEP", sidApt); P.perspProcLoad("VECTORS");
  A(!!S.nav.proc.DEP, "slice27 SID loaded " + sidApt);
  // User waypoint + guidance sequencing helpers
  const uw = P.perspNewUserWpt("USR99");
  A(P.perspWpt("USR99") === uw, "slice27 user waypoint stored");
  const g = P.navGuidance();
  A(g && g.dtk >= 0 && g.dis > 0, "slice27 guidance DTK/DIS");
  const html27 = fs.readFileSync(new URL("../app/perspective.html", import.meta.url), "utf8");
  A(html27.includes("Slice 27"), "slice27 page note");
  S.sim = P.SIM0(); S.nav.active = []; S.nav.standby = [];
  S.nav.catalog = []; S.nav.proc = { APR: null, ARR: null, DEP: null };
  S.nav.vnv = { wpt: null, alt: null, offset: 0, fpa: 3.0, active: false };
  S.userWpts = []; P.perspSetMFD("Map", "Navigation Map");
}
// ---- Slice 28 radio/nav tuning ----
{
  P.perspGoDataArea();
  // Bezel COM knob tunes selected standby; push 1-2 selects COM2.
  S.radio.comSel = 1; S.sim.com1Stby = 118.0;
  P.perspKnob("COM", 1); A(S.sim.com1Stby === 118.025,
    "slice28 COM knob fine tune standby");
  P.perspKnob("COM", 1, { coarse: true });
  A(S.sim.com1Stby === 119.025, "slice28 COM knob coarse MHz");
  P.perspKnobPush("COM"); A(S.radio.comSel === 2,
    "slice28 COM PUSH 1-2 selects COM2");
  P.perspFlipFlop("COM");
  A(S.sim.com2 === 118.0 || S.sim.com2Stby === 136.975,
    "slice28 COM2 flip-flop swaps");
  // GCU select + numeric entry + ENT load + flip-flop
  P.perspPressGCU("NAV"); P.perspPressGCU("NAV");
  A(S.radio.navSel === 2, "slice28 GCU NAV repeat toggles NAV2");
  "11570".split("").forEach(k => P.perspPressGCU(k));
  P.perspPressGCU("ENT");
  A(S.sim.nav2Stby === 115.7, "slice28 GCU numeric NAV entry 115.70");
  P.perspFlipFlop("NAV");
  A(S.sim.nav2 === 115.7 && P.navStation(2).id === "SAX",
    "slice28 NAV2 active SAX station identified");
  // CDI cycle + VOR deviation/TO-FROM
  S.cdi = "GPS"; P.perspCycleCdi(); A(S.cdi === "VOR1", "slice28 CDI VOR1");
  P.perspCycleCdi(); A(S.cdi === "VOR2", "slice28 CDI VOR2");
  const ci = P.cdiInfo();
  A(ci.station && ci.station.id === "SAX" && ci.devDeg !== null &&
    ["TO", "FROM"].includes(ci.toFrom),
    "slice28 VOR CDI deviation/TO-FROM real");
  P.perspCycleCdi(); A(S.cdi === "GPS", "slice28 CDI back to GPS");
  // OBS with active leg
  S.nav.active = ["KCDW", "KTEB"]; S.nav.activeLeg = 1;
  A(P.perspToggleObs() && S.radio.obs && S.nav.susp,
    "slice28 OBS suspends sequencing");
  A(P.perspToggleObs() === false && !S.radio.obs, "slice28 OBS off");
  // DME + bearings
  S.radio.dmeSrc = "NAV2";
  const dm = P.dmeInfo();
  A(dm.id === "SAX" && dm.dis > 0, "slice28 DME NAV2 SAX distance");
  S.bearing1 = "NAV2";
  const bi = P.bearingInfo("NAV2");
  A(bi.id === "SAX" && bi.brg !== null, "slice28 bearing pointer NAV2");
  A(P.perspCycleBearing(1) === "GPS", "slice28 bearing cycle to GPS");
  // XPDR GCU code entry + ident + EMERG candidate
  P.perspPressGCU("XPDR");
  "4521".split("").forEach(k => P.perspPressGCU(k));
  A(S.xpdrCode === "4521", "slice28 GCU XPDR code entry");
  P.perspPressGCU("IDENT");
  A(S.identUntil > Date.now(), "slice28 XPDR ident");
  P.perspPressGCU("EMERG");
  A(S.xpdrCode === "7700" && /candidate/.test(S.status),
    "slice28 EMERG 7700 candidate-labelled");
  // Auto-tune from NRST FREQ
  P.perspSetMFD("NRST", "Nearest Airports");
  S.nrstSel = 0; P.perspPressMFD(6);
  A(/auto-tuned/.test(S.status), "slice28 NRST FREQ auto-tune: " + S.status);
  const html28 = fs.readFileSync(new URL("../app/perspective.html", import.meta.url), "utf8");
  A(html28.includes("Slice 28"), "slice28 page note");
  S.sim = P.SIM0(); S.cdi = "GPS"; S.bearing1 = "NAV1";
  S.bearing2 = "NAV2"; S.nav.active = []; S.xpdrCode = "1234";
  S.xpdrMode = "STBY"; P.perspSetMFD("Map", "Navigation Map");
}

// Slice 29 phase-B de-candidating
{
  const js29 = fs.readFileSync(new URL("../app/perspective.js", import.meta.url), "utf8");
  A(PERSP.airframes.SR22T.v.vy === 103 && PERSP.airframes.SR22T.v.vglide === 92 &&
    PERSP.airframes.SR22T.v.vx === 88 && PERSP.airframes.SR22T.v.vrotate === 77,
    "slice29 SR22T V-speeds Vy103 Vglide92 Vx88 Vrotate77");
  A(PERSP.airframes.SR22.v === null && PERSP.airframes.SR22.fuelGalInferred === true &&
    Object.values(PERSP.airframes.SR22.eis).every(v => v === null),
    "slice29 SR22 structure only, numerics ?/null, fuel inferred");
  A(eq(PERSP.mfdPages.WPT, ["Airport Info","Intersection Info","NDB Info","VOR Info","VRP Info","User Waypoint"]) &&
    PERSP.mfdPages.NRST.includes("Nearest VRP") &&
    PERSP.mfdPages.Aux.includes("Maintenance WiFi Setup") &&
    PERSP.mfdPages.Aux.includes("Connext") &&
    PERSP.mfdPages.FPL.includes("SurfaceWatch Setup") &&
    !JSON.stringify(PERSP.mfdPages).includes("Weather Radar") &&
    PERSP.mfdPages.Map.includes("TAWS-B"),
    "slice29 descriptor titles/groups, VRP, no Weather Radar page");
  A(P.perspSetMFD("WPT", "VRP Info") && P.PAGE_DEFS["VRP Info"] &&
    P.perspSetMFD("Aux", "Connext") && P.perspSetMFD("FPL", "SurfaceWatch Setup"),
    "slice29 new descriptor pages navigable candidate");
  const hv = PERSP.guest.hsiVariants;
  A(hv.std.cx === 460 && hv.std.cy === 582 && hv.std.r === 146 &&
    hv.arc.cy === 641 && hv.arc.r === 175 && hv.arc.inner === 75 &&
    hv.ovrly.cy === 641 && hv.ovrly.r === 175, "slice29 HSI std/arc/ovrly geometry");
  S.layout = "Inset Map";
  A(P.hsiVariant().name === "std" && P.hsiVariant().candidate === false,
    "slice29 HSI std default proven");
  S.layout = "HSI Map";
  A(P.hsiVariant().name === "arc" && P.hsiVariant().candidate === true,
    "slice29 HSI arc mode candidate-labelled");
  S.layout = "Inset Map";
  A(!js29.includes('"ADF/DME"') && !js29.includes('"Option3"') &&
    !js29.includes('"XPDR1"') && !PERSP.mfdRows["Initial Usable Fuel"].includes("Enter") &&
    PERSP.mfdRows["Initial Usable Fuel"][11] === "W&B" &&
    PERSP.mfdRows.Engine[10] === "Fuel-W&B",
    "slice29 softkey label reconciliations oracle wins");
  A(eq(PERSP.mfdRows["FPL View"].filter(Boolean),
       ["Narrow","Leg-Leg","CUM","Back","Wide"]) &&
    PERSP.mfdRows["FPL View"][11] === "Wide" &&
    PERSP.mfdRows["W&B Graph"].includes("Zoom") &&
    PERSP.mfdRows["Checklist Ops"].includes("Check"),
    "slice29 FPL View/W&B Graph/Checklist proven vocabulary candidate slots");
  P.perspSetMFD("FPL", "Active Flight Plan"); P.perspPressMFD(4);
  A(S.mfdRow === "FPL View", "slice29 View opens sublevel");
  P.perspPressMFD(5);
  A(S.fplView === "Narrow" && S.mfdRow === null, "slice29 FPL View Narrow select");
  P.perspSetMFD("FPL", "Flight Plan Catalog");
  A(["New","Activate","Invert","Edit","Copy","Delete","Import","Export"]
      .every(l => P.mfdRowLabels().includes(l)),
    "slice29 Catalog proven vocabulary");
  P.perspSetMFD("Aux", "Weight and Balance"); P.perspPressMFD(2);
  A(S.mfdRow === "W&B Graph", "slice29 W&B Graph sublevel");
  P.perspPressMFD(10); A(S.mfdRow === null, "slice29 W&B Graph Back");
  A(js29.includes('popupBox(c, "Direct To"') &&
    js29.includes('"DME Tuning Mode "') &&
    js29.includes('popupBox(c, "References"') &&
    js29.includes('popupBox(c, "Nearest Airports"') &&
    js29.includes('"FUEL QTY"') && js29.includes('"SIMULATOR"'),
    "slice29 popup titles/fields proven");
  A(P.afcsClamp("pit", 25) === 20 && P.afcsClamp("pit", 3.26) === 3.5 &&
    P.afcsClamp("vs", 9999) === 1500 && P.afcsClamp("vs", -9999) === -3000 &&
    P.afcsClamp("flc", 50) === 80 && P.afcsClamp("flc", 200) === 185 &&
    P.afcsClamp("roll", 40) === 25,
    "slice29 AFCS manual ranges/steps PIT/VS/FLC/roll");
  const ann29 = P.afcsAnnunciations();
  A(ann29.armedColor === "#fff" && ann29.esp.minAgl === 200 &&
    eq(ann29.hypoxia, [14900, 14000, 12500]) && ann29.candidate === true,
    "slice29 AFCS state model armed white, ESP/hypoxia, candidate form");
  A(P.advanceFit("TMR/REF").width === 65 && P.advanceFit("TMR/REF").fits &&
    P.advanceFit("CHRT Opt").fits && P.advanceFit("Fuel-W&B").fits &&
    !P.advanceFit("Weight and Balance").fits &&
    P.advanceFit("bogus") === null,
    "slice29 atlas advance fit vs 85.33 pitch");
  const html29 = fs.readFileSync(new URL("../app/perspective.html", import.meta.url), "utf8");
  A(html29.includes("Slice 29"), "slice29 page note");
  P.perspSetMFD("Map", "Navigation Map"); S.fplView = "Wide";
}
// Slice 30: text overrun root-cause fix (Guy screenshot Dec 23).
// gtxt maxW fit caps rendered advance; halo for arc/map text;
// EIS R/FFlow, DEST/ETE, 1C/2M, tape-edge, AUTO-box anchors fixed.
{
  const stub30 = { save() {}, restore() {}, translate() {}, scale() {},
    fillText() {}, strokeText() {}, measureText: () => ({ width: 100 }) };
  const wFit = P.gtxt(stub30, "FFlow GPH", 0, 0, 13, "#fff", "right",
    PERSP.guest.s, false, "Arial", 600, null, { maxW: 30 });
  A(wFit === 30, "slice30 gtxt maxW fit caps advance at field width");
  const wNat = P.gtxt(stub30, "FFlow GPH", 0, 0, 13, "#fff", "right",
    PERSP.guest.s, false, "Arial", 600, null, { maxW: 999 });
  A(wNat > 30 && wNat < 60, "slice30 gtxt natural advance under wide maxW");
  const js30 = fs.readFileSync(new URL("../app/perspective.js", import.meta.url), "utf8");
  A(js30.includes('mtxt(c, q(e.ff), 102, 246') &&
    js30.includes("{ halo: true, maxW: 40 }") &&
    js30.includes('ptxt(c, "2M", X(0.995)') &&
    js30.includes("yy < y + 14 || yy > y + h - 14") &&
    js30.includes("prect(c, 286, 262, 52, 36"),
    "slice30 EIS/top-bar/tape/AUTO anchors fixed");
  A(js30.includes("{ maxW: 92 }") && js30.includes("cell(annM.lat, 0.327)") &&
    js30.includes("S.assist ? 558 : 56") && js30.includes("maxW: b ? 128 : 192") &&
    js30.includes("{ maxW: 200 }") && js30.includes('y2="76"'),
    "slice30 audit-B risks fixed (XPDR/AFCS/SR22-banner/WX/WPT/GMC)");
  const html30 = fs.readFileSync(new URL("../app/perspective.html", import.meta.url), "utf8");
  A(html30.includes("Slice 30"), "slice30 page note");
}
console.log("ALL PASS (perspective)");
