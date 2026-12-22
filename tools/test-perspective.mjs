// Perspective+ asserts: oracle-capture fidelity (Dec 22, 2026) + guards.
// Rows/EIS verbatim from capture; SR22 uncaptured placeholder.
import fs from "fs"; import vm from "vm";
const A = (c, m) => { if (!c) throw new Error("ASSERT " + m); console.log("ok -", m); };
const js = fs.readFileSync(new URL("../app/perspective.js", import.meta.url), "utf8");
const ctx = { console }; vm.createContext(ctx); vm.runInContext(js, ctx);
const P = ctx.__PERSP, { PERSP, S } = P;
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
A(eq(PERSP.pfdRows.top, ["Engine","Map/HSI","TFC Map","PFD Opt","OBS","CDI","DME","XPDR","Ident","TMR/REF","Nearest","Alerts"]),
  "PFD top row verbatim (Engine first, OBS greyed pos5)");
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
A(PERSP.airframes.SR22.captured === false && PERSP.airframes.SR22.eis === null, "SR22 placeholder, not invented");
A(PERSP.gmcKeys.includes("LVL") && PERSP.gmcKeys.includes("VNV") && !PERSP.gmcKeys.includes("VNAV"), "GMC LVL+VNV");
A(PERSP.gcuAlpha.includes("Q") && PERSP.gcuAlpha.includes("BKSP") && PERSP.gcuKeys.includes("EMERG"), "GCU QWERTY+EMERG");
// State machine
P.perspPressPFD(1); A(S.pfdRow === "mapHsi", "Map/HSI opens sublevel");
P.perspPressPFD(0); A(S.pfdRow === "layout", "Layout sub-sublevel");
P.perspPressPFD(1); A(S.layout === "Inset Map", "Layout select");
P.perspPressPFD(10); P.perspPressPFD(10); A(S.pfdRow === "top", "Back x2 to top");
P.perspPressPFD(4); A(S.pfdRow === "top", "OBS greyed no-op");
P.perspPressPFD(5); A(S.cdi === "VOR1", "CDI GPS->VOR1");
P.perspPressPFD(0); A(S.engineWindow === true && S.pfdRow === "top", "SR20 Engine toggle, no sublevel");
P.perspPressPFD(7); P.perspPressPFD(7); A(S.pfdRow === "xpdrCode", "XPDR Code entry");
[1,2,3,4].forEach(d => P.perspPressPFD(d));
A(S.xpdrCode === "1234" && S.pfdRow === "xpdr", "code entry 1234 returns to XPDR row");
P.perspBezelKey("PFD MENU"); A(S.popup === "setup", "MENU PFD Setup");
P.perspBezelKey("PFD MENU"); A(S.popup === "demo", "MENU again Demo POS/VEL");
P.perspSetAirframe("SR22T"); P.perspPressPFD(0);
A(S.pfdRow === "engineT" && P.pfdRowLabels()[1] === "System", "SR22T Engine/System sublevel");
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
A(!html.includes("/full"), "no private-variant link");
A(html.includes('id="persp-start"') && html.includes('id="persp-groups"'), "click-to-start + page tabs");
A(html.includes("MFD right bezel blank"), "MFD right bezel blank per capture");
// Slice 3 measured geometry (Dec 22, 2026 capture; aspect 1.402)
const g = PERSP.geom;
A(PERSP.raster.w === 1280 && PERSP.raster.h === 902 &&
  Math.abs(PERSP.raster.w / PERSP.raster.h - g.aspect) < 0.003, "raster 1280x902, native PNG aspect 1.419");
A(g.topBarH === 0.0726 && g.horizonY === 0.370 && g.softY === 0.961 && g.infoY === 0.887,
  "top bar/horizon/info/softkey y native PNG slice6");
A(JSON.stringify(g.asiX) === "[0.151,0.235]" && JSON.stringify(g.altX) === "[0.688,0.789]" &&
  JSON.stringify(g.vsiX) === "[0.789,0.843]", "ASI/ALT/VSI x spans native PNG");
A(g.hsi.x === 0.449 && g.hsi.y === 0.767 && g.hsi.rW === 0.156, "HSI centre/radius native PNG");
A(g.eisW === 0.146 && g.inset.y[0] === 0.657 && g.inset.y[1] === 0.926, "EIS strip + inset native PNG");
A(g.sky[0] === "#191166" && g.ground[0] === "#a93a0e" && g.land === "#738421" && g.hsiDisc === "#1c1314" && g.font.xScale === 0.84 && g.softBg === "#191919",
  "SVT-off measured colours sky/ground/land/softkey");
A(g.svtLocked === true && S.svtLocked === true && !JSON.stringify(g).includes("runway"), "SVT locked out, no runway");
P.perspPressPFD(3); P.perspPressPFD(0); A(S.pfdRow === "svt", "PFD Opt > SVT sublevel");
P.perspPressPFD(1); A(S.pfdRow === "svt" && !S.toggles["svt:Terrain"], "Terrain toggle locked out no-op");
P.perspPressPFD(10); P.perspPressPFD(10); A(S.pfdRow === "top", "SVT Back x2 to top");
A((html.match(/width="1280" height="902"/g) || []).length === 2, "both canvases 1280x902");
A(html.includes("#343434"), "bezel colour in HTML");
A(g.land === "#738421", "land colour geom (slice7)");
const js8 = fs.readFileSync(new URL("../app/perspective.js", import.meta.url), "utf8");
A(js8.includes("Slice 8: MFD native-PNG rebuild (840x592"), "slice8 native MFD");
A(js8.includes("nPanel(c, 613, 62, 833, 243") && js8.includes("nPanel(c, 142, 62, 542, 292") &&
  js8.includes("nPanel(c, 482, 52, 833, 372") && js8.includes("nPanel(c, 130, 140, 832, 563"),
  "MFD panel rects native PNG");
A(js8.includes('"141.8IN"') && js8.includes('"18.3%"') && PERSP.airframes.SR20.eis.used === 7.6,
  "W&B/GAL Used capture values");

// Slice 9 guest-coordinate model + advance text + gauge/HSI/tape facts
const gst = PERSP.guest;
A(gst.w === 1024 && gst.h === 768 && gst.s === 0.8203125 && gst.y0 === 23.16 &&
  Math.abs(gst.cropH - 592 / gst.s) < 0.01, "guest 1024x768, s=0.8203125, centred crop y0=23.16");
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
  JSON.stringify(gst.tape.altRanges) === "[200,400,600,800,1000,1100]",
  "tape column centre/width + ALT range table");
const js9 = fs.readFileSync(new URL("../app/perspective.js", import.meta.url), "utf8");
A(js9.includes("setTransform(1.25, 0, 0, 1.25, 0, -1.25 * PERSP.guest.y0)"),
  "guest-coordinate ctx transform PFD+MFD");
A(js9.includes("function nGauge") && js9.includes("G.labelR[0] * rg + G.labelR[1]"),
  "gauge label radius 0.8r-10 guest");
A(!/garmin.*(font|texture|asset)|atlas_|\.rgba/.test(js9),
  "no proprietary asset/private references in perspective.js");
console.log("ALL PASS (perspective)");
