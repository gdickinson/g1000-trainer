// Cirrus Perspective+ (G1000 NXi) — additive second app, slice 2.
// Clean-room original drawing code. Softkey rows, EIS values, page groups
// and panel labels are verbatim from the Dec 22, 2026 oracle capture
// (docs/perspective-plus.md provenance). Native raster/geometry/fonts/
// colours remain UNKNOWN; 1024x768 is a measured-from-figure placeholder.
// SR22 was not captured: its EIS is an explicit placeholder, not invented.
// No proprietary assets.
"use strict";
const B = "";
const PERSP = {
  raster: { w: 1024, h: 768, provenance: "measured-from-manual-figure, native unknown" },
  airframes: {
    SR20: { cyl: 4, fuelGal: 56, tit: false, captured: true,
      eis: { pwr: 67, rpm: 2300, man: 25.1, ff: 10.0, used: 0.0, oilF: 169,
             oilPsi: 58, batt: "+45", ess: 27.0, cht: 348, egt: 1350 },
      v: { vx: 81, vy: 96, vglide: 100, vrotate: 75 } },
    // SR22 not captured Dec 22, 2026 — placeholder only, do not invent.
    SR22: { cyl: 6, fuelGal: null, tit: false, captured: false, eis: null, v: null },
    SR22T: { cyl: 6, fuelGal: 92, tit: true, captured: true,
      eis: { pwr: 44, rpm: null, man: null, ff: null, used: null, oilF: null,
             oilPsi: null, batt: null, ess: null, cht: null, egt: 1550,
             titLR: true, alt12: true, buses: "Ess/M1/M2", tks: 2.6, o2: 1750 },
      v: { vx: 88, vy: 92, vglide: 103, vrotate: 77 } },
  },
  // PFD softkey rows verbatim, oracle capture Dec 22, 2026 (12 positions).
  pfdRows: {
    top: ["Engine","Map/HSI","TFC Map","PFD Opt","OBS","CDI","DME","XPDR",
          "Ident","TMR/REF","Nearest","Alerts"],
    engineT: ["Engine","System",B,B,B,B,B,B,B,B,"Back","Alerts"],
    mapHsi: ["Layout","Detail","All","Traffic","TER","WX LGND","NEXRAD",
             "METAR","Lightning",B,"Back","Message"],
    layout: ["Map Off","Inset Map","HSI Map","Inset Trfc","HSI Trfc",
             B,B,B,B,B,"Back","Message"],
    pfdOpt: ["SVT","AOA","Off","Wind","DME","Bearing1","Sensors","Bearing2",
             "ALT Units","STD Baro","Back","Message"],
    wind: ["Off","Option1","Option2",B,B,B,B,B,B,B,"Back","Message"],
    sensors: [B,"ADC",B,B,"AHRS",B,B,B,B,B,"Back","Message"],
    svt: ["Pathways","Terrain","HDG LBL","APT Sign",B,B,"Wire",B,B,B,
          "Back","Message"],
    altUnits: [B,B,B,B,B,B,"Meters","IN","HPA",B,"Back","Message"],
    xpdr: [B,B,"Standby","On","ALT",B,"VFR","Code","Ident",B,"Back","Message"],
    xpdrCode: ["0","1","2","3","4","5","6","7","Ident","BKSP","Back","Message"],
  },
  // MFD page groups via GCU FMS knob, oracle capture Dec 22, 2026.
  mfdGroups: ["Map","WPT","Aux","FPL","CHKLST","NRST","EIS"],
  mfdPages: {
    Map: ["Navigation Map","IFR/VFR Charts","Traffic Map","Stormscope",
          "Weather Data Link","TAWS-B"],
    WPT: ["Airport Info"],
    Aux: ["Weight and Balance","Trip Planning","Utility","GPS Status",
          "System Status","XM Radio","System Setup","Video","ADS-B Status",
          "Connext Setup","Databases"],
    FPL: ["Active Flight Plan"],
    CHKLST: ["Checklist"],
    NRST: ["Nearest Airports"],
    EIS: ["Engine"],
  },
  // MFD softkey rows verbatim per captured page; uncaptured pages get a
  // labelled placeholder row, never invented labels.
  mfdRows: {
    "Navigation Map": ["Engine",B,"Map Opt",B,B,B,B,B,"Detail","All","Charts","Checklist"],
    "Engine": ["Engine","Anti-Ice",B,"DCLTR",B,"Assist",B,B,B,B,"Fuel-W&B",B],
    "Anti-Ice": ["Left","Auto","Right",B,B,B,B,B,B,B,B,"Back"],
    "Initial Usable Fuel": [B,"Full","Tabs",B,B,B,B,B,B,B,"Undo","W&B"],
    "Checklist": ["Engine",B,"Group","Checklist",B,B,B,B,B,B,B,"EMER"],
    "Weight and Balance": ["Engine",B,"Graph",B,B,B,"Fuel",B,B,B,"Confirm","Checklist"],
    "Active Flight Plan": ["Engine",B,"Map Opt","New WPT","View","VNV Prof",
                           "Cncl VNV","VNV D->","ATK OFS","ACT Leg","Charts","Checklist"],
    "Airport Info": ["Engine",B,"Map Opt","Chart","Info","1","DP","STAR","APR","WX",B,"Checklist"],
    "Nearest Airports": ["Engine",B,"Map Opt",B,"APT","RNWY","FREQ","APR",B,"LD APR","Charts","Checklist"],
  },
  // GMC 707 / GCU 479 labels verbatim, oracle capture Dec 22, 2026.
  gmcKeys: ["APR","HDG","NAV","AP","FD","LVL","FLC","VNV","VS","ALT"],
  gmcKnobs: ["HDG PUSH SYNC","DN/UP","ALT SEL PUSH SYNC"],
  gcuKeys: ["Direct-to","MENU","FPL","PROC","CLR","ENT","HOME","EMERG","IDENT",
            "COM","CRS","NAV","XPDR","VFR"],
  gcuKnobs: ["RANGE PUSH PAN","FMS PUSH CRSR","COM/NAV/CRS/XPDR PUSH 1/2",
             "CRS CTR","VOL PUSH SQ/ID"],
  gcuAlpha: "QWERTYUIOPASDFGHJKLZXCVBNM".split("").concat(["BKSP","CLR","SPC",".","ENT"]),
  gcuNumeric: "0123456789".split(""),
};
let perspAirframe = "SR20";
const S = { // interaction state
  pfdRow: "top", pfdStack: [], popup: null, menuPresses: 0,
  engineWindow: false, tfcInset: false, cdi: "GPS", xpdrMode: "STBY",
  xpdrCode: "1234", codeEntry: "", bearing1: "NAV1", bearing2: "NAV2",
  layout: "Inset Map", wind: "Off", toggles: {},
  mfdGroup: "Map", mfdPage: "Navigation Map", mfdRow: null, // row override
  assist: false, antiIce: "Auto", status: "",
};
function pfdRowLabels() { return PERSP.pfdRows[S.pfdRow]; }
function mfdRowLabels() {
  if (S.mfdRow) return PERSP.mfdRows[S.mfdRow];
  return PERSP.mfdRows[S.mfdPage] || Array(12).fill(B);
}
function setStatus(t) {
  S.status = t;
  if (typeof document !== "undefined") {
    const el = document.getElementById("persp-status");
    if (el) el.textContent = t;
  }
}
function goRow(row) { S.pfdStack.push(S.pfdRow); S.pfdRow = row; }
function perspPressPFD(i) {
  const label = pfdRowLabels()[i];
  if (!label) return;
  const row = S.pfdRow;
  if (label === "Back") { S.pfdRow = S.pfdStack.pop() || "top"; }
  else if (label === "Message" || label === "Alerts") S.popup = "alerts";
  else if (row === "top") {
    if (label === "Engine") {
      if (perspAirframe === "SR22T") goRow("engineT");
      else if (perspAirframe === "SR20") S.engineWindow = !S.engineWindow;
      else setStatus("SR22 Engine softkey behaviour not captured — placeholder.");
    }
    else if (label === "Map/HSI") goRow("mapHsi");
    else if (label === "TFC Map") S.tfcInset = !S.tfcInset;
    else if (label === "PFD Opt") goRow("pfdOpt");
    else if (label === "OBS") setStatus("OBS greyed in capture — no-op.");
    else if (label === "CDI") S.cdi = S.cdi === "GPS" ? "VOR1" : "GPS";
    else if (label === "DME") S.popup = S.popup === "dme" ? null : "dme";
    else if (label === "XPDR") goRow("xpdr");
    else if (label === "Ident") setStatus("XPDR Ident.");
    else if (label === "TMR/REF") S.popup = S.popup === "tmr" ? null : "tmr";
    else if (label === "Nearest") S.popup = S.popup === "nearest" ? null : "nearest";
  }
  else if (row === "mapHsi" && label === "Layout") goRow("layout");
  else if (row === "layout") S.layout = label;
  else if (row === "pfdOpt") {
    if (label === "Wind") goRow("wind");
    else if (label === "Sensors") goRow("sensors");
    else if (label === "SVT") goRow("svt");
    else if (label === "ALT Units") goRow("altUnits");
    else if (label === "Bearing1") S.bearing1 = S.bearing1 === "NAV1" ? "NAV2" : "NAV1";
    else if (label === "Bearing2") S.bearing2 = S.bearing2 === "NAV2" ? "NAV1" : "NAV2";
    else S.toggles[label] = !S.toggles[label];
  }
  else if (row === "wind") S.wind = label;
  else if (row === "xpdr") {
    if (label === "Code") { S.codeEntry = ""; goRow("xpdrCode"); }
    else if (label === "VFR") S.xpdrCode = "1200";
    else if (label === "Ident") setStatus("XPDR Ident.");
    else S.xpdrMode = label === "Standby" ? "STBY" : label.toUpperCase();
  }
  else if (row === "xpdrCode") {
    if (/^[0-7]$/.test(label) && S.codeEntry.length < 4) S.codeEntry += label;
    else if (label === "BKSP") S.codeEntry = S.codeEntry.slice(0, -1);
    else if (label === "Ident") setStatus("XPDR Ident.");
    if (S.codeEntry.length === 4) { S.xpdrCode = S.codeEntry; S.pfdRow = S.pfdStack.pop() || "top"; }
  }
  else S.toggles[row + ":" + label] = !S.toggles[row + ":" + label];
  perspRender();
}
function perspSetMFD(group, page) {
  if (!PERSP.mfdGroups.includes(group)) return false;
  S.mfdGroup = group;
  S.mfdPage = page && PERSP.mfdPages[group].includes(page) ? page : PERSP.mfdPages[group][0];
  S.mfdRow = null; perspRender(); return true;
}
function perspPressMFD(i) {
  const label = mfdRowLabels()[i];
  if (!label) return;
  if (S.mfdRow === "Anti-Ice") {
    if (label === "Back") S.mfdRow = null; else S.antiIce = label;
  } else if (S.mfdRow === "Initial Usable Fuel") {
    if (label === "W&B") perspSetMFD("Aux", "Weight and Balance");
    else setStatus("Initial Usable Fuel: " + label + " (behaviour not captured).");
  } else if (label === "Engine") perspSetMFD("EIS", "Engine");
  else if (label === "Checklist") perspSetMFD("CHKLST", "Checklist");
  else if (label === "Charts") perspSetMFD("Map", "IFR/VFR Charts");
  else if (S.mfdPage === "Engine" && label === "Anti-Ice") S.mfdRow = "Anti-Ice";
  else if (S.mfdPage === "Engine" && label === "Assist") S.assist = !S.assist;
  else if (S.mfdPage === "Engine" && label === "Fuel-W&B") S.mfdRow = "Initial Usable Fuel";
  else setStatus(label + " — sublevel/behaviour not captured; not invented.");
  perspRender();
}
function perspBezelKey(k) { // HTML bezel buttons: MENU / FPL captured on PFD
  if (k === "PFD MENU") {
    S.menuPresses++;
    S.popup = S.menuPresses % 2 === 1 ? "setup" : "demo";
  } else if (k === "PFD FPL") S.popup = S.popup === "fpl" ? null : "fpl";
  else if (k === "PFD CLR") { S.popup = null; S.menuPresses = 0; }
  else setStatus(k + " — behaviour not captured; not invented.");
  perspRender();
}

function ptxt(c, s, x, y, size, color, align) {
  c.fillStyle = color || "#fff"; c.font = `600 ${size}px Arial, sans-serif`;
  c.textAlign = align || "left"; c.textBaseline = "middle"; c.fillText(s, x, y);
}
function prect(c, x, y, w, h, fill, stroke) {
  if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.strokeRect(x, y, w, h); }
}
function softRow(c, labels, active) {
  const w = PERSP.raster.w / 12;
  labels.forEach((s, i) => {
    prect(c, i * w + 2, 724, w - 4, 40, active && active(i, s) ? "#145" : "#111", "#555");
    if (s) ptxt(c, s, i * w + w / 2, 744, s.length > 8 ? 14 : 17,
                s === "OBS" && S.pfdRow === "top" ? "#777" : "#fff", "center");
  });
}
function tape(c, x, y, w, h, value, step, fmt) {
  prect(c, x, y, w, h, "rgba(0,0,0,.55)", "#ccc");
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  for (let v = Math.floor((value - step * 4) / step) * step; v < value + step * 5; v += step) {
    const yy = y + h / 2 - (v - value) * (h / (step * 8));
    ptxt(c, fmt(v), x + w / 2, yy, 17, "#fff", "center");
  }
  c.restore();
  prect(c, x - 4, y + h / 2 - 16, w + 8, 32, "#000", "#fff");
  ptxt(c, fmt(value), x + w / 2, y + h / 2, 22, "#fff", "center");
}
function popupBox(c, title, lines) {
  prect(c, 312, 180, 400, 60 + lines.length * 30, "rgba(0,0,0,.92)", "#aaa");
  ptxt(c, title, 512, 208, 20, "#fff", "center");
  lines.forEach((s, i) => ptxt(c, s, 512, 248 + i * 30, 17, "#ddd", "center"));
}

function drawPFD(c) {
  const W = PERSP.raster.w, H = PERSP.raster.h, af = PERSP.airframes[perspAirframe];
  const grad = c.createLinearGradient(0, 56, 0, 430);
  grad.addColorStop(0, "#2b4bd8"); grad.addColorStop(1, "#6f9be8");
  c.fillStyle = grad; c.fillRect(0, 56, W, 374);
  c.fillStyle = "#6b4a1f"; c.fillRect(0, 430, W, H - 430);
  c.fillStyle = "#fff"; c.fillRect(0, 428, W, 3);
  c.strokeStyle = "#fff"; c.lineWidth = 2;
  for (let d = -20; d <= 20; d += 5) {
    if (!d) continue;
    const y = 430 - d * 7, half = d % 10 === 0 ? 70 : 35;
    c.beginPath(); c.moveTo(512 - half, y); c.lineTo(512 + half, y); c.stroke();
    if (d % 10 === 0) ptxt(c, String(Math.abs(d)), 512 - half - 22, y, 16, "#fff", "center");
  }
  c.beginPath(); c.arc(512, 430, 300, Math.PI * 1.22, Math.PI * 1.78); c.stroke();
  c.fillStyle = "#fff"; c.beginPath();
  c.moveTo(512, 118); c.lineTo(500, 138); c.lineTo(524, 138); c.closePath(); c.fill();
  c.fillStyle = "#ffe600";
  c.fillRect(392, 424, 90, 10); c.fillRect(542, 424, 90, 10); c.fillRect(504, 420, 16, 16);
  // Top bar (% Power captured value; no NAV box on PFD)
  prect(c, 0, 0, W, 56, "#000");
  prect(c, 4, 4, 150, 48, "#000", "#888");
  ptxt(c, af.eis ? af.eis.pwr + "% Power" : "% Power ?", 79, 28, 23, "#0f0", "center");
  ptxt(c, S.cdi + "  DIS ___NM  ETE __:__", 512, 16, 17, "#fff", "center");
  ptxt(c, "TAWS TEST", 512, 40, 17, "#ff0", "center");
  prect(c, 700, 4, 320, 48, "#000", "#888");
  ptxt(c, "COM1 136.975", 790, 16, 17, "#0f0", "center");
  ptxt(c, "118.175", 940, 16, 17, "#0ff", "center");
  ptxt(c, "COM2 136.975", 790, 40, 17, "#aaa", "center");
  ptxt(c, "118.000", 940, 40, 17, "#aaa", "center");
  tape(c, 170, 150, 84, 430, 0, 10, v => String(v));
  if (af.v) { // captured V-speeds beside IAS tape
    ptxt(c, `Vx${af.v.vx} Vy${af.v.vy}`, 272, 596, 15, "#fff", "center");
    ptxt(c, `Vg${af.v.vglide} Vr${af.v.vrotate}`, 272, 618, 15, "#fff", "center");
  } else ptxt(c, "V-speeds ?", 212, 596, 15, "#fa8", "center");
  tape(c, 790, 150, 92, 430, 0, 100, v => String(v));
  ptxt(c, "29.92 IN", 836, 606, 16, "#fff", "center");
  prect(c, 896, 210, 44, 310, "rgba(0,0,0,.55)", "#ccc");
  [2000, 1000, 0, -1000, -2000].forEach(v =>
    ptxt(c, v === 0 ? "0" : String(Math.abs(v) / 1000), 918, 365 - v * 0.062, 15, "#fff", "center"));
  // Inset / traffic inset per Layout + TFC Map state; depiction placeholder
  if (S.layout !== "Map Off") {
    prect(c, 8, 520, 210, 196, "#0a1a0a", "#888");
    ptxt(c, S.tfcInset || S.layout.includes("Trfc") ? "TRAFFIC INSET" : "INSET MAP",
         113, 545, 16, "#0f0", "center");
    ptxt(c, "(depiction placeholder)", 113, 600, 13, "#aaa", "center");
    ptxt(c, S.layout, 113, 626, 14, "#ddd", "center");
  }
  ptxt(c, "OAT 13°C", 60, 700, 16, "#fff", "center");
  const hx = 512, hy = 618, r = 104;
  c.fillStyle = "rgba(0,0,0,.65)"; c.beginPath(); c.arc(hx, hy, r, 0, 7); c.fill();
  c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath(); c.arc(hx, hy, r, 0, 7); c.stroke();
  for (let d = 0; d < 360; d += 5) {
    const a = (d - 90) * Math.PI / 180, r1 = d % 30 === 0 ? r - 18 : r - 10;
    c.beginPath();
    c.moveTo(hx + r1 * Math.cos(a), hy + r1 * Math.sin(a));
    c.lineTo(hx + r * Math.cos(a), hy + r * Math.sin(a)); c.stroke();
    if (d % 30 === 0) ptxt(c, d === 0 ? "N" : String(d / 10),
      hx + (r - 34) * Math.cos(a), hy + (r - 34) * Math.sin(a), 17, "#fff", "center");
  }
  c.strokeStyle = S.cdi === "GPS" ? "#ff00ff" : "#0f0"; c.lineWidth = 4;
  c.beginPath(); c.moveTo(hx, hy + 70); c.lineTo(hx, hy - 88); c.stroke();
  prect(c, hx - 42, hy - r - 26, 84, 30, "#000", "#fff");
  ptxt(c, "357°", hx, hy - r - 11, 20, "#fff", "center");
  ptxt(c, "BRG1 " + S.bearing1 + "  BRG2 " + S.bearing2, 320, 700, 15, "#0ff", "center");
  ptxt(c, `XPDR ${S.pfdRow === "xpdrCode" ? (S.codeEntry + "____").slice(0, 4) : S.xpdrCode} ${S.xpdrMode}`,
       880, 700, 15, "#fff", "center");
  if (S.engineWindow) drawEIS(c, 2, 58, 148, 662);
  if (S.popup === "dme") popupBox(c, "DME", ["DME Tuning Mode NAV1"]);
  if (S.popup === "tmr") popupBox(c, "References", af.v ?
    ["Timer 0:00", `Vx ${af.v.vx}`, `Vy ${af.v.vy}`, `Vglide ${af.v.vglide}`,
     `Vrotate ${af.v.vrotate}`, "MINS"] : ["Timer 0:00", "V-speeds not captured (SR22)", "MINS"]);
  if (S.popup === "nearest") popupBox(c, "Nearest Airports", ["(list depiction placeholder)"]);
  if (S.popup === "alerts") popupBox(c, "Alerts", ["FUEL QTY", "SIMULATOR"]);
  if (S.popup === "setup") popupBox(c, "PFD Setup Menu", ["(menu contents not captured)"]);
  if (S.popup === "demo") popupBox(c, "Demo Mode", ["POS / VEL", "(defaults not captured)"]);
  if (S.popup === "fpl") popupBox(c, "Flight Plan", ["(FPL window on PFD; contents placeholder)"]);
  softRow(c, pfdRowLabels(), (i, s) =>
    (s === "TFC Map" && S.tfcInset) || (s === "Engine" && S.engineWindow) ||
    (S.pfdRow === "layout" && s === S.layout) || (S.pfdRow === "wind" && s === S.wind));
}

function drawEIS(c, x, y, w, h) {
  const af = PERSP.airframes[perspAirframe], e = af.eis;
  prect(c, x, y, w, h, "#000", "#666");
  ptxt(c, perspAirframe, x + w / 2, y + 18, 17, "#fff", "center");
  if (!e) { // SR22 placeholder — not captured, not invented
    ptxt(c, "EIS not", x + w / 2, y + 120, 16, "#fa8", "center");
    ptxt(c, "captured", x + w / 2, y + 146, 16, "#fa8", "center");
    ptxt(c, "(SR22)", x + w / 2, y + 172, 14, "#aaa", "center");
    return;
  }
  const q = v => v === null || v === undefined ? "—" : v;
  c.strokeStyle = "#0f0"; c.lineWidth = 7;
  c.beginPath(); c.arc(x + w / 2, y + 86, 46, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * e.pwr / 100); c.stroke();
  c.strokeStyle = "#444"; c.beginPath();
  c.arc(x + w / 2, y + 86, 46, Math.PI * 0.75 + Math.PI * 1.5 * e.pwr / 100, Math.PI * 2.25); c.stroke();
  ptxt(c, e.pwr + "%", x + w / 2, y + 86, 26, "#fff", "center");
  ptxt(c, "% Power", x + w / 2, y + 112, 14, "#aaa", "center");
  ptxt(c, "RPM  " + q(e.rpm), x + w / 2, y + 142, 19, "#fff", "center");
  ptxt(c, 'Man  ' + q(e.man) + '"Hg', x + w / 2, y + 170, 18, "#fff", "center");
  const bars = [["L", 0.62], ["FF", 0.45], ["R", 0.58]];
  bars.forEach(([lab, f], i) => {
    const bx = x + 22 + i * 42;
    prect(c, bx, y + 200, 24, 110, "#222", "#888");
    prect(c, bx, y + 200 + 110 * (1 - f), 24, 110 * f, "#0a0");
    ptxt(c, lab, bx + 12, y + 326, 15, "#fff", "center");
  });
  ptxt(c, "Fuel " + af.fuelGal + " gal", x + w / 2, y + 194, 13, "#aaa", "center");
  ptxt(c, "FFlow " + q(e.ff) + " GPH", x + w / 2, y + 348, 15, "#fff", "center");
  ptxt(c, "GAL Used " + q(e.used), x + w / 2, y + 372, 15, "#fff", "center");
  ptxt(c, "Oil " + q(e.oilF) + "°F  " + q(e.oilPsi) + " PSI", x + w / 2, y + 398, 15, "#fff", "center");
  if (e.titLR) {
    ptxt(c, "TIT L/R", x + w / 2, y + 424, 15, "#fff", "center");
    ptxt(c, "Alt1/Alt2  " + e.buses, x + w / 2, y + 448, 14, "#fff", "center");
    ptxt(c, "TKS " + e.tks + " gal", x + w / 2, y + 472, 15, "#fff", "center");
    ptxt(c, "O2 " + e.o2 + " psi", x + w / 2, y + 496, 15, "#fff", "center");
  } else {
    ptxt(c, "Batt1  " + q(e.batt) + " A", x + w / 2, y + 424, 15, "#fff", "center");
    ptxt(c, "Ess Bus " + q(e.ess) + " V", x + w / 2, y + 448, 15, "#fff", "center");
  }
  const bw = (w - 28) / af.cyl;
  for (let i = 0; i < af.cyl; i++) {
    const bx = x + 14 + i * bw;
    prect(c, bx, y + 532, bw - 5, 46, "#222", "#666");
    prect(c, bx, y + 532 + 46 * 0.35, bw - 5, 46 * 0.65, "#c80");
    prect(c, bx, y + 596, bw - 5, 46, "#222", "#666");
    prect(c, bx, y + 596 + 46 * 0.3, bw - 5, 46 * 0.7, "#a60");
    if (S.assist) { c.fillStyle = "#0ff"; c.fillRect(bx, y + 592, bw - 5, 3); }
  }
  ptxt(c, "CHT " + q(e.cht) + "°F", x + w / 2, y + 522, 14, "#fff", "center");
  ptxt(c, (af.tit ? "EGT/TIT " : "EGT ") + q(e.egt) + "°F", x + w / 2, y + 654, 14, "#fff", "center");
}

function drawMFD(c) {
  const W = PERSP.raster.w, H = PERSP.raster.h;
  c.fillStyle = "#061206"; c.fillRect(0, 0, W, H);
  prect(c, 0, 0, W, 56, "#000");
  prect(c, 154, 4, 300, 48, "#000", "#888");
  ptxt(c, "NAV1 108.10", 250, 16, 17, "#0f0", "center");
  ptxt(c, "117.95", 400, 16, 17, "#0ff", "center");
  ptxt(c, "NAV2 108.00", 250, 40, 17, "#aaa", "center");
  ptxt(c, "117.95", 400, 40, 17, "#aaa", "center");
  const title = S.mfdRow || (S.mfdGroup === "Map" ? "Map – " + S.mfdPage : S.mfdPage);
  ptxt(c, title, 720, 16, 18, "#fff", "center");
  ptxt(c, "HDG UP  TRK 358°  GS 0KT", 720, 40, 15, "#0ff", "center");
  drawEIS(c, 2, 58, 148, 662);
  const mx = 587, my = 390;
  if (S.mfdPage === "Navigation Map" && !S.mfdRow) {
    c.strokeStyle = "#2a5"; c.lineWidth = 1.5;
    [110, 220, 330].forEach(r => { c.beginPath(); c.arc(mx, my, r, 0, 7); c.stroke(); });
    c.strokeStyle = "#ff00ff"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + 40, my - 300); c.stroke();
    c.fillStyle = "#fff"; c.beginPath();
    c.moveTo(mx, my - 16); c.lineTo(mx - 11, my + 14); c.lineTo(mx + 11, my + 14);
    c.closePath(); c.fill();
    ptxt(c, "MAP DEPICTION PLACEHOLDER", mx, 668, 17, "#ff0", "center");
    ptxt(c, "softkeys/EIS verbatim from oracle; symbology not invented", mx, 692, 14, "#aaa", "center");
  } else if (S.mfdPage === "Engine" && !S.mfdRow) {
    ptxt(c, "ENGINE PAGE", mx, 200, 26, "#fff", "center");
    ptxt(c, "full-page gauge layout not captured —", mx, 250, 16, "#aaa", "center");
    ptxt(c, "EIS strip left is verbatim; Assist " + (S.assist ? "ON (lean markers)" : "off"),
         mx, 278, 16, "#aaa", "center");
    ptxt(c, "Anti-Ice: " + S.antiIce, mx, 320, 17, "#ddd", "center");
  } else {
    ptxt(c, title.toUpperCase(), mx, 220, 24, "#fff", "center");
    ptxt(c, PERSP.mfdRows[S.mfdRow || S.mfdPage] ?
      "page contents depiction placeholder; softkey row verbatim" :
      "page + softkey row not captured — placeholder, not invented",
      mx, 268, 15, "#fa8", "center");
  }
  softRow(c, mfdRowLabels(), (i, s) =>
    (s === "Assist" && S.assist) || (S.mfdRow === "Anti-Ice" && s === S.antiIce));
}

function perspRender() {
  if (typeof document === "undefined") return;
  const p = document.getElementById("persp-pfd"), m = document.getElementById("persp-mfd");
  if (p) drawPFD(p.getContext("2d"));
  if (m) drawMFD(m.getContext("2d"));
  const pt = document.getElementById("persp-pages");
  if (pt && pt.dataset.group !== S.mfdGroup) {
    pt.dataset.group = S.mfdGroup; pt.innerHTML = "";
    PERSP.mfdPages[S.mfdGroup].forEach(pg => {
      const b = document.createElement("button");
      b.className = "key"; b.textContent = pg; b.dataset.page = pg;
      b.addEventListener("click", () => perspSetMFD(S.mfdGroup, pg));
      pt.appendChild(b);
    });
  }
  document.querySelectorAll("[data-group]").forEach(b =>
    b.classList.toggle("pressed", b.dataset.group === S.mfdGroup));
  document.querySelectorAll("[data-page]").forEach(b =>
    b.classList.toggle("pressed", b.dataset.page === S.mfdPage && !S.mfdRow));
}
function perspSetAirframe(a) {
  if (!PERSP.airframes[a]) return false;
  perspAirframe = a;
  S.pfdRow = "top"; S.pfdStack = []; S.popup = null; S.engineWindow = false;
  perspRender(); return true;
}
function canvasSoftIndex(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  const x = (ev.clientX - r.left) * PERSP.raster.w / r.width;
  const y = (ev.clientY - r.top) * PERSP.raster.h / r.height;
  if (y < 720) return -1;
  return Math.min(11, Math.max(0, Math.floor(x / (PERSP.raster.w / 12))));
}
if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    // MFD page-group tabs + page tabs (captured groups/pages)
    const gt = document.getElementById("persp-groups"), pt = document.getElementById("persp-pages");
    function buildPages() {
      if (!pt) return; pt.innerHTML = "";
      PERSP.mfdPages[S.mfdGroup].forEach(pg => {
        const b = document.createElement("button");
        b.className = "key"; b.textContent = pg; b.dataset.page = pg;
        b.addEventListener("click", () => perspSetMFD(S.mfdGroup, pg));
        pt.appendChild(b);
      });
    }
    if (gt) PERSP.mfdGroups.forEach(g => {
      const b = document.createElement("button");
      b.className = "key"; b.textContent = g; b.dataset.group = g;
      b.addEventListener("click", () => { perspSetMFD(g); buildPages(); perspRender(); });
      gt.appendChild(b);
    });
    buildPages();
    // GMC/GCU panels from verbatim label inventories
    const fill = (id, labels, prefix) => {
      const el = document.getElementById(id); if (!el) return;
      labels.forEach(s => {
        const b = document.createElement("button");
        b.className = "key" + (s === "LVL" ? " lvl" : ""); b.textContent = s;
        b.addEventListener("click", () => {
          b.classList.add("pressed"); setTimeout(() => b.classList.remove("pressed"), 220);
          setStatus(prefix + " " + s + " — label verbatim; behaviour not yet modelled.");
        });
        el.appendChild(b);
      });
    };
    fill("persp-gmc", PERSP.gmcKeys, "GMC");
    fill("persp-gmc-knobs", PERSP.gmcKnobs, "GMC");
    fill("persp-gcu", PERSP.gcuKeys, "GCU");
    fill("persp-gcu-knobs", PERSP.gcuKnobs, "GCU");
    fill("persp-gcu-num", PERSP.gcuNumeric, "GCU");
    fill("persp-gcu-alpha", PERSP.gcuAlpha, "GCU");
    const pfd = document.getElementById("persp-pfd"), mfd = document.getElementById("persp-mfd");
    if (pfd) pfd.addEventListener("click", ev => {
      const i = canvasSoftIndex(pfd, ev); if (i >= 0) perspPressPFD(i);
    });
    if (mfd) mfd.addEventListener("click", ev => {
      const i = canvasSoftIndex(mfd, ev); if (i >= 0) perspPressMFD(i);
    });
    document.querySelectorAll("[data-airframe]").forEach(b =>
      b.addEventListener("click", () => {
        perspSetAirframe(b.dataset.airframe);
        setStatus("Airframe " + perspAirframe + (PERSP.airframes[perspAirframe].captured ?
          " (EIS/softkeys from oracle capture)" : " (not captured — EIS placeholder)"));
      }));
    document.querySelectorAll("[data-soft]").forEach(b =>
      b.addEventListener("click", () => {
        b.classList.add("pressed"); setTimeout(() => b.classList.remove("pressed"), 220);
        perspBezelKey(b.dataset.soft);
      }));
    const start = document.getElementById("persp-start");
    if (start) start.addEventListener("click", () => start.remove());
    perspRender();
  });
}
if (typeof globalThis !== "undefined") globalThis.__PERSP = {
  PERSP, S, perspSetAirframe, perspPressPFD, perspPressMFD, perspSetMFD,
  perspBezelKey, pfdRowLabels, mfdRowLabels, drawPFD, drawMFD,
  get airframe() { return perspAirframe; },
};
