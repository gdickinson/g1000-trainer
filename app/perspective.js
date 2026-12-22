// Cirrus Perspective+ (G1000 NXi) — additive second app, slice 3.
// Clean-room original drawing code. Softkey rows, EIS values, page groups
// and panel labels are verbatim from the Dec 22, 2026 oracle capture
// (docs/perspective-plus.md provenance). Slice 3: rendering rebuilt to
// geometry measured from that capture (display aspect 1.402; adopted
// raster 1280x912, normalized coords in PERSP.geom). Native raster exact
// value and font face remain unknown.
// SR22 was not captured: its EIS is an explicit placeholder, not invented.
// No proprietary assets.
"use strict";
const B = "";
const PERSP = {
  raster: { w: 1280, h: 912, provenance: "adopted; measured display aspect 1.402, native exact unknown" },
  // Normalized geometry measured Dec 22, 2026 oracle capture (fraction of
  // display w/h). Colours median-sampled from capture (JPEG, approx).
  geom: { aspect: 1.402, topBarH: 0.079, horizonY: 0.371,
    softY: 0.960, infoY: 0.925, asiX: [0.152, 0.233], altX: [0.687, 0.788],
    vsiX: [0.788, 0.840], tapeY: [0.150, 0.720],
    hsi: { x: 0.448, y: 0.790, rW: 0.143 },
    inset: { x: [0, 0.233], y: [0.620, 0.925] }, eisW: 0.146,
    sky: ["#130c59", "#2c2886", "#4745b3"], ground: "#444c1b",
    runway: "#323232", land: "#6e7e30", softBg: "#191919", bezel: "#343434" },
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

// ---- Slice 3 rendering: normalized measured geometry (PERSP.geom) ----
// X/Y scale fractions of display w/h onto the adopted 1280x912 raster.
const X = f => f * PERSP.raster.w, Y = f => f * PERSP.raster.h;
const CYAN = "#00e5ee", MAG = "#ff00ff", GRN = "#00e600", YEL = "#ffe600";
function ptxt(c, s, x, y, size, color, align) {
  c.fillStyle = color || "#fff"; c.font = `600 ${size}px Arial, sans-serif`;
  c.textAlign = align || "left"; c.textBaseline = "middle"; c.fillText(s, x, y);
}
function prect(c, x, y, w, h, fill, stroke) {
  if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.strokeRect(x, y, w, h); }
}
function pline(c, pts, color, w, dash) {
  c.strokeStyle = color; c.lineWidth = w || 2; c.setLineDash(dash || []);
  c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.stroke(); c.setLineDash([]);
}
function ownship(c, x, y, s) {
  c.fillStyle = "#fff"; c.strokeStyle = "#225"; c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(x, y - s); c.lineTo(x + s * 0.22, y - s * 0.1); c.lineTo(x + s, y + s * 0.35);
  c.lineTo(x + s, y + s * 0.6); c.lineTo(x + s * 0.22, y + s * 0.45);
  c.lineTo(x + s * 0.22, y + s * 0.85); c.lineTo(x + s * 0.5, y + s);
  c.lineTo(x - s * 0.5, y + s); c.lineTo(x - s * 0.22, y + s * 0.85);
  c.lineTo(x - s * 0.22, y + s * 0.45); c.lineTo(x - s, y + s * 0.6);
  c.lineTo(x - s, y + s * 0.35); c.lineTo(x - s * 0.22, y - s * 0.1);
  c.closePath(); c.fill(); c.stroke();
}
function softRow(c, labels, active) {
  const g = PERSP.geom, w = PERSP.raster.w / 12, y = Y(g.softY), h = Y(1 - g.softY);
  labels.forEach((s, i) => {
    const inv = s === "Message" || (active && active(i, s));
    prect(c, i * w, y, w, h, inv ? "#fff" : g.softBg, "#555");
    if (s) ptxt(c, s, i * w + w / 2, y + h / 2, s.length > 8 ? 19 : 22,
      inv ? "#000" : (s === "OBS" && S.pfdRow === "top" ? "#777" : "#fff"), "center");
  });
}
// Vertical tape: x span + y span normalized; current box protrudes left at
// horizon height. Ticks on the right edge, labels right-aligned inside.
function tape(c, x0, x1, value, step, fmt, curFmt, span) {
  const g = PERSP.geom, x = X(x0), w = X(x1 - x0), y = Y(g.tapeY[0]), h = Y(g.tapeY[1] - g.tapeY[0]);
  const per = h / (span || step * 7); // visible span measured from capture
  prect(c, x, y, w, h, "rgba(0,0,25,.45)");
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  for (let v = Math.ceil((value - step * 4) / step) * step; v <= value + step * 4; v += step) {
    const yy = Y(g.horizonY) - (v - value) * per;
    if (yy < y - 20 || yy > y + h + 20 || v < 0) continue;
    pline(c, [[x + w - 14, yy], [x + w, yy]], "#fff", 2);
    ptxt(c, fmt(v), x + w - 20, yy, 30, "#fff", "right");
  }
  c.restore();
  const cy = Y(g.horizonY);
  prect(c, x - 18, cy - 26, w + 18, 52, "#000", "#fff");
  pline(c, [[x + w, cy], [x + w + 26, cy - 14], [x + w + 26, cy + 14], [x + w, cy]], "#fff", 2);
  ptxt(c, (curFmt || fmt)(value), x + w - 12, cy, 34, "#fff", "right");
}
function popupBox(c, title, lines) {
  prect(c, X(0.30), Y(0.20), X(0.40), 70 + lines.length * 36, "rgba(0,0,0,.92)", "#aaa");
  ptxt(c, title, X(0.5), Y(0.20) + 34, 26, "#fff", "center");
  lines.forEach((s, i) => ptxt(c, s, X(0.5), Y(0.20) + 82 + i * 36, 22, "#ddd", "center"));
}
function topBarPFD(c, af) {
  const g = PERSP.geom, h = Y(g.topBarH);
  prect(c, 0, 0, X(1), h, "#000");
  prect(c, 2, 2, X(0.25), h - 4, "#0a0a05", "#555");
  ptxt(c, af.eis ? af.eis.pwr + "% Power" : "% Power ?", X(0.125), h / 2, 34, "#fff", "center");
  prect(c, X(0.255), 2, X(0.40), h - 4, "#050510", "#555");
  ptxt(c, "DIS", X(0.495), h * 0.30, 20, "#ccc", "right");
  ptxt(c, "___NM", X(0.50), h * 0.30, 20, MAG);
  ptxt(c, "ETE", X(0.595), h * 0.30, 20, "#ccc", "right");
  ptxt(c, "__:__", X(0.60), h * 0.30, 20, MAG);
  ptxt(c, S.cdi + (S.cdi === "GPS" ? "  ENR" : ""), X(0.455), h * 0.74, 20, MAG, "center");
  prect(c, X(0.66), 2, X(0.338), h - 4, "#050510", "#555");
  ptxt(c, "136.975 ↔", X(0.665), h * 0.28, 30, "#fff");
  ptxt(c, "118.175", X(0.845), h * 0.28, 30, CYAN);
  ptxt(c, "1C", X(0.975), h * 0.28, 22, "#fff");
  ptxt(c, "136.975", X(0.665), h * 0.74, 30, "#bbb");
  ptxt(c, "118.000", X(0.845), h * 0.74, 30, "#bbb");
  ptxt(c, "2M", X(0.975), h * 0.74, 22, "#bbb");
}
function topBarMFD(c, title) {
  const g = PERSP.geom, h = Y(g.topBarH);
  prect(c, 0, 0, X(1), h, "#000");
  prect(c, 2, 2, X(0.255), h - 4, "#050510", "#555");
  ptxt(c, "N1", X(0.008), h * 0.28, 22, "#fff");
  ptxt(c, "108.10↔", X(0.045), h * 0.28, 30, CYAN);
  ptxt(c, "117.95", X(0.165), h * 0.28, 30, "#fff");
  ptxt(c, "N2", X(0.008), h * 0.74, 22, "#bbb");
  ptxt(c, "108.00", X(0.045), h * 0.74, 30, "#bbb");
  ptxt(c, "117.95", X(0.165), h * 0.74, 30, "#bbb");
  prect(c, X(0.262), 2, X(0.40), h - 4, "#050510", "#555");
  ptxt(c, "GS", X(0.27), h * 0.28, 20, "#ccc");
  ptxt(c, "0KT", X(0.30), h * 0.28, 24, MAG);
  ptxt(c, "DTK ___°", X(0.40), h * 0.28, 20, "#ccc");
  ptxt(c, "TRK", X(0.50), h * 0.28, 20, "#ccc");
  ptxt(c, "358°", X(0.535), h * 0.28, 24, MAG);
  ptxt(c, "ETE __:__", X(0.59), h * 0.28, 20, "#ccc");
  ptxt(c, title, X(0.462), h * 0.74, 26, CYAN, "center");
  prect(c, X(0.667), 2, X(0.331), h - 4, "#050510", "#555");
  ptxt(c, "DEST", X(0.672), h * 0.28, 22, "#fff");
  ptxt(c, "ETE __:__  FOD __GAL", X(0.735), h * 0.28, 20, MAG);
  ptxt(c, "___DIS ___NM BRG ___°", X(0.672), h * 0.74, 20, MAG);
}
function drawPFD(c) {
  const g = PERSP.geom, af = PERSP.airframes[perspAirframe], cx = X(g.hsi.x), hy = Y(g.horizonY);
  // SVT sky gradient + ground + runway trapezoid (depiction placeholder
  // geometry; colours measured)
  const grad = c.createLinearGradient(0, Y(g.topBarH), 0, hy);
  grad.addColorStop(0, g.sky[0]); grad.addColorStop(0.55, g.sky[1]); grad.addColorStop(1, g.sky[2]);
  c.fillStyle = grad; c.fillRect(0, Y(g.topBarH), X(1), hy - Y(g.topBarH));
  c.fillStyle = g.ground; c.fillRect(0, hy, X(1), Y(g.infoY) - hy);
  c.fillStyle = g.runway; c.beginPath();
  c.moveTo(cx - 30, hy); c.lineTo(cx + 38, hy); c.lineTo(X(1.04), Y(g.infoY)); c.lineTo(X(-0.16), Y(g.infoY));
  c.closePath(); c.fill();
  pline(c, [[cx - 30, hy], [X(-0.16), Y(g.infoY)]], "#ddd", 8);
  pline(c, [[cx + 38, hy], [X(1.04), Y(g.infoY)]], "#ddd", 8);
  for (let i = 0; i < 5; i++) { // centreline dashes, perspective
    const t0 = 0.06 + i * 0.17, t1 = t0 + 0.08, w0 = 2 + t0 * 26;
    const y0 = hy + (Y(g.infoY) - hy) * t0 * t0, y1 = hy + (Y(g.infoY) - hy) * t1 * t1;
    const x0 = cx + 4 + (X(0.48) - cx) * t0;
    c.fillStyle = "#eee"; c.fillRect(x0 - w0 / 2, y0, w0, Math.max(3, y1 - y0));
  }
  c.fillStyle = YEL; c.fillRect(cx - 150, hy + 4, 74, 7); c.fillRect(cx + 92, hy + 4, 74, 7);
  // Pitch ladder + roll arc (centre horizon, r measured from capture)
  c.strokeStyle = "#fff"; c.lineWidth = 2.5;
  [[10, 74], [5, 44], [-5, 44]].forEach(([d, half]) => {
    const y = hy - d * 11;
    pline(c, [[cx - half, y], [cx + half, y]], "#fff", 2.5);
    ptxt(c, String(Math.abs(d)), cx - half - 24, y, 24, "#fff", "center");
    ptxt(c, String(Math.abs(d)), cx + half + 24, y, 24, "#fff", "center");
  });
  const rr = X(0.168);
  c.beginPath(); c.arc(cx, hy, rr, Math.PI * 1.18, Math.PI * 1.82); c.stroke();
  [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60].forEach(d => {
    const a = (-90 + d) * Math.PI / 180, r1 = rr - (d % 30 === 0 ? 26 : 16);
    pline(c, [[cx + r1 * Math.cos(a), hy + r1 * Math.sin(a)],
              [cx + rr * Math.cos(a), hy + rr * Math.sin(a)]], "#fff", 2.5);
  });
  c.fillStyle = "#fff"; c.beginPath(); // roll pointer + sky pointer
  c.moveTo(cx, hy - rr + 34); c.lineTo(cx - 15, hy - rr + 62); c.lineTo(cx + 15, hy - rr + 62);
  c.closePath(); c.fill();
  c.beginPath(); c.moveTo(cx, hy - rr - 4); c.lineTo(cx - 13, hy - rr + 24);
  c.lineTo(cx + 13, hy - rr + 24); c.closePath(); c.fill();
  // Aircraft symbol
  c.fillStyle = YEL;
  c.fillRect(cx - 168, hy - 6, 104, 11); c.fillRect(cx + 64, hy - 6, 104, 11);
  c.fillRect(cx - 9, hy - 9, 18, 18);
  ptxt(c, "330", X(0.085), hy - 18, 22, "#fff", "center");
  ptxt(c, "360", cx + 8, hy - 22, 20, "#fff", "center");
  prect(c, cx + 52, hy - 62, 58, 32, "rgba(0,0,0,.4)", "#fff");
  ptxt(c, "51K", cx + 81, hy - 46, 24, "#fff", "center");
  prect(c, X(0.885), Y(0.095), X(0.11), 34, "#000");
  ptxt(c, "ID N8568S", X(0.94), Y(0.095) + 17, 24, "#fff", "center");
  topBarPFD(c, af);
  // Tapes: ASI (value 0 at capture, box dashes), ALT 1100, VSI
  tape(c, g.asiX[0], g.asiX[1], 0, 10, v => String(v), () => "---", 135);
  tape(c, g.altX[0], g.altX[1], 1100, 100, v => String(v), null, 850);
  const vx = X(g.vsiX[0]), vw = X(g.vsiX[1] - g.vsiX[0]);
  prect(c, vx, Y(0.20), vw, Y(0.52), "rgba(0,0,0,.45)");
  [2, 1, -1, -2].forEach(v =>
    ptxt(c, String(Math.abs(v)), vx + vw / 2, hy - v * Y(0.105), 26, "#fff", "center"));
  c.fillStyle = "#000"; c.beginPath();
  c.moveTo(vx + vw + 34, hy); c.lineTo(vx + vw, hy - 15); c.lineTo(vx + vw, hy + 15);
  c.closePath(); c.fill();
  if (af.v) [[af.v.vglide, "G"], [af.v.vy, "Y"], [af.v.vx, "X"], [af.v.vrotate, "R"]]
    .forEach(([v, l], i) => {
      ptxt(c, String(v), X(g.asiX[1]) - 34, Y(0.478 + i * 0.038), 28, CYAN, "right");
      ptxt(c, l, X(g.asiX[1]) + 8, Y(0.478 + i * 0.038), 22, "#9f9");
    });
  else ptxt(c, "V-speeds ?", X(0.19), Y(0.55), 22, "#fa8", "center");
  prect(c, X(g.altX[0]), Y(0.665), X(g.altX[1] - g.altX[0]), Y(0.075), "#000");
  ptxt(c, "FEET", X(0.738), Y(0.685), 22, CYAN, "center");
  ptxt(c, "29.92IN", X(0.738), Y(0.722), 28, CYAN, "center");
  // Inset map (styled placeholder) + GS/TAS + wind + DME boxes
  if (S.layout !== "Map Off") {
    const ix = X(g.inset.x[0]), iw = X(g.inset.x[1]), iy = Y(g.inset.y[0]), ih = Y(g.inset.y[1] - g.inset.y[0]);
    prect(c, ix, iy, iw, ih, S.tfcInset || S.layout.includes("Trfc") ? "#101820" : g.land, "#666");
    c.strokeStyle = "#35c"; c.lineWidth = 2.5; c.setLineDash([7, 7]);
    c.beginPath(); c.arc(ix + iw * 0.72, iy + ih * 0.62, iw * 0.42, 0, 7); c.stroke();
    c.beginPath(); c.arc(ix + iw * 0.30, iy + ih * 0.30, iw * 0.30, 0, 7); c.stroke();
    c.setLineDash([]);
    ownship(c, ix + iw * 0.52, iy + ih * 0.66, 20);
    prect(c, ix + 4, iy + 4, 96, 30, "#000");
    ptxt(c, "HDG UP", ix + 52, iy + 19, 22, CYAN, "center");
    prect(c, ix + 4, iy + 38, 92, 52, "#000", CYAN);
    ptxt(c, "AUTO", ix + 50, iy + 54, 20, CYAN, "center");
    ptxt(c, "7.5NM", ix + 50, iy + 78, 22, "#fff", "center");
    ptxt(c, S.tfcInset || S.layout.includes("Trfc") ? "TRAFFIC" : "KIXD",
         ix + iw * 0.66, iy + ih * 0.52, 24, "#000", "center");
    prect(c, ix, iy + ih - 34, iw * 0.62, 34, "#000");
    ptxt(c, "TA OFF SCALE", ix + iw * 0.31, iy + ih - 17, 22, YEL, "center");
    ptxt(c, "UNRES ◆", ix + iw * 0.82, iy + ih - 17, 20, "#fff", "center");
    prect(c, ix, iy - 38, iw, 38, "#000");
    ptxt(c, "GS  0KT  TAS  0KT", ix + iw / 2, iy - 19, 24, "#fff", "center");
    prect(c, iw + 4, iy - 38, 128, 76, "#000");
    ptxt(c, "NO WIND", iw + 68, iy - 16, 24, "#fff", "center");
    ptxt(c, "DATA", iw + 68, iy + 14, 24, "#fff", "center");
    prect(c, iw + 4, Y(0.735), 104, Y(0.115), "rgba(0,0,0,.85)");
    ptxt(c, "DME", iw + 14, Y(0.758), 22, "#fff");
    ptxt(c, S.bearing1, iw + 14, Y(0.788), 24, CYAN);
    ptxt(c, "117.95", iw + 14, Y(0.818), 24, CYAN);
    ptxt(c, "---NM", iw + 14, Y(0.848) - 14, 22, "#fff");
  }
  // HSI
  const hx = cx, hyy = Y(g.hsi.y), r = X(g.hsi.rW);
  c.fillStyle = "rgba(0,0,0,.72)"; c.beginPath(); c.arc(hx, hyy, r, 0, 7); c.fill();
  c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.beginPath(); c.arc(hx, hyy, r, 0, 7); c.stroke();
  for (let d = 0; d < 360; d += 5) {
    const a = (d - 355 - 90) * Math.PI / 180, r1 = d % 30 === 0 ? r - 30 : r - 16;
    pline(c, [[hx + r1 * Math.cos(a), hyy + r1 * Math.sin(a)],
              [hx + r * Math.cos(a), hyy + r * Math.sin(a)]], "#fff", 2.5);
    if (d % 30 === 0) {
      const lab = d === 0 ? "N" : d === 90 ? "E" : d === 180 ? "S" : d === 270 ? "W" : String(d / 10);
      ptxt(c, lab, hx + (r - 58) * Math.cos(a), hyy + (r - 58) * Math.sin(a), 30, "#fff", "center");
    }
  }
  const cc = S.cdi === "GPS" ? MAG : GRN;
  pline(c, [[hx, hyy + r * 0.55], [hx, hyy - r * 0.72]], cc, 6);
  c.fillStyle = cc; c.beginPath();
  c.moveTo(hx, hyy - r * 0.92); c.lineTo(hx - 16, hyy - r * 0.68); c.lineTo(hx + 16, hyy - r * 0.68);
  c.closePath(); c.fill();
  pline(c, [[hx, hyy + r * 0.62], [hx, hyy + r * 0.97]], cc, 6);
  ptxt(c, S.cdi, hx - r * 0.42, hyy - r * 0.28, 28, cc, "center");
  ptxt(c, "ENR", hx + r * 0.42, hyy - r * 0.28, 28, cc, "center");
  ownship(c, hx, hyy, 26);
  [-0.55, -0.3, 0.3, 0.55].forEach(f => {
    c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath();
    c.arc(hx + r * f, hyy, 7, 0, 7); c.stroke();
  });
  prect(c, hx - 58, hyy - r - 52, 116, 48, "#000", "#fff");
  ptxt(c, "355°", hx, hyy - r - 28, 36, "#fff", "center");
  c.fillStyle = CYAN; c.beginPath();
  c.moveTo(hx, hyy - r + 2); c.lineTo(hx - 14, hyy - r - 22); c.lineTo(hx + 14, hyy - r - 22);
  c.closePath(); c.fill();
  // Bottom info strip
  prect(c, 0, Y(g.infoY), X(1), Y(g.softY - g.infoY), "#000");
  ptxt(c, "OAT  13°C    OAT  55°F", X(0.012), Y(0.942), 26, "#fff");
  ptxt(c, `XPDR  ${S.pfdRow === "xpdrCode" ? (S.codeEntry + "____").slice(0, 4) : S.xpdrCode}  ${S.xpdrMode}`,
       X(0.615), Y(0.942), 26, "#fff");
  ptxt(c, "FLT  0:11:30", X(0.815), Y(0.934), 21, "#fff");
  ptxt(c, "UTC 19:17:06", X(0.815), Y(0.953), 21, "#fff");
  if (S.engineWindow) drawEIS(c, 0, Y(g.topBarH), X(g.eisW), Y(g.softY - g.topBarH));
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
// EIS strip, measured layout: %Pwr arc, RPM/Man, fuel L/R + FFlow bars,
// GAL Used, Oil F/PSI bars, Batt/Ess (or TIT/Alt/TKS/O2), CHT/EGT bars.
function drawEIS(c, x, y, w, h) {
  const af = PERSP.airframes[perspAirframe], e = af.eis, cx = x + w / 2;
  prect(c, x, y, w, h, "#000", "#444");
  if (!e) {
    ptxt(c, perspAirframe, cx, y + 30, 24, "#fff", "center");
    ptxt(c, "EIS not", cx, y + 150, 24, "#fa8", "center");
    ptxt(c, "captured", cx, y + 184, 24, "#fa8", "center");
    ptxt(c, "(SR22 placeholder)", cx, y + 218, 18, "#aaa", "center");
    return;
  }
  const q = v => v === null || v === undefined ? "—" : v;
  const row = (lab, val, yy, size) => {
    ptxt(c, lab, x + 8, yy, size || 24, "#ddd");
    ptxt(c, String(val), x + w - 8, yy, (size || 24) + 6, "#fff", "right");
  };
  c.strokeStyle = GRN; c.lineWidth = 9;
  c.beginPath(); c.arc(cx, y + 74, w * 0.36, Math.PI * 0.95, Math.PI * 0.95 + Math.PI * 1.1 * e.pwr / 100); c.stroke();
  c.strokeStyle = "#333"; c.beginPath();
  c.arc(cx, y + 74, w * 0.36, Math.PI * 0.95 + Math.PI * 1.1 * e.pwr / 100, Math.PI * 2.05); c.stroke();
  c.fillStyle = "#fff"; c.beginPath();
  c.moveTo(cx, y + 22); c.lineTo(cx - 11, y + 46); c.lineTo(cx + 11, y + 46); c.closePath(); c.fill();
  ptxt(c, "% Pwr", cx - 34, y + 92, 24, "#fff", "center");
  ptxt(c, String(e.pwr), cx + 44, y + 92, 44, "#fff", "center");
  row("RPM", q(e.rpm), y + 142, 23);
  row('Man "Hg', q(e.man), y + 182, 23);
  // Fuel L/R + FFlow vertical bars
  const by = y + 205, bh = 118;
  [["L", 0.62], ["R", 0.58]].forEach(([lab, f], i) => {
    const bx = x + 22 + i * 52;
    prect(c, bx, by, 26, bh, "#151515", "#666");
    prect(c, bx, by + bh * (1 - f), 26, bh * f, "#2ee62e");
    ptxt(c, lab, bx + 13, by + bh + 20, 24, "#fff", "center");
  });
  [25, 20, 15, 10, 5, 0].forEach(v =>
    ptxt(c, String(v), x + 62, by + bh * (1 - v / 28), 17, "#bbb", "center"));
  ptxt(c, "F", x + 62, by - 14, 18, "#bbb", "center");
  prect(c, x + w - 44, by, 18, bh, "#151515", "#666");
  prect(c, x + w - 44, by + bh * 0.55, 18, bh * 0.45, CYAN);
  ptxt(c, q(e.ff), x + w - 52, by + bh + 20, 28, "#fff", "right");
  ptxt(c, "GAL", x + 44, by + bh + 46, 20, "#bbb", "center");
  ptxt(c, "FFlow GPH", x + w - 8, by + bh + 46, 20, "#bbb", "right");
  pline(c, [[x + 4, by + bh + 66], [x + w - 4, by + bh + 66]], "#555", 1.5);
  row("GAL Used", q(e.used), by + bh + 92, 24);
  const oilBar = (lab, val, frac, yy) => {
    row(lab, q(val), yy, 24);
    prect(c, x + 8, yy + 22, w - 16, 12, "#151515", "#555");
    prect(c, x + 8, yy + 22, (w - 16) * 0.72, 12, "#2ee62e");
    prect(c, x + 8 + (w - 16) * 0.72, yy + 22, (w - 16) * 0.28, 12, "#c00");
    c.fillStyle = "#fff"; c.beginPath();
    const tx = x + 8 + (w - 16) * frac;
    c.moveTo(tx, yy + 36); c.lineTo(tx - 9, yy + 20); c.lineTo(tx + 9, yy + 20);
    c.closePath(); c.fill();
  };
  oilBar("Oil °F", e.oilF, 0.55, by + bh + 136);
  oilBar("Oil PSI", e.oilPsi, 0.5, by + bh + 202);
  let yy = by + bh + 262;
  if (e.titLR) {
    row("TIT L/R", q(e.egt), yy, 22); yy += 40;
    row("Alt1/Alt2", e.buses, yy, 20); yy += 40;
    row("TKS gal", e.tks, yy, 22); yy += 40;
    row("O2 psi", e.o2, yy, 22); yy += 34;
  } else {
    row("Batt1 A", q(e.batt), yy, 24); yy += 42;
    row("Ess Bus V", q(e.ess), yy, 24); yy += 36;
  }
  const barPanel = (lab, val, top) => {
    const bw = (w - 44) / af.cyl, bhh = 62;
    for (let i = 0; i < af.cyl; i++) {
      const bx = x + 10 + i * bw;
      prect(c, bx, top, bw - 8, bhh, "#101010");
      prect(c, bx, top + bhh * 0.32, bw - 8, bhh * 0.68, "#2ee62e");
      ptxt(c, String(i + 1), bx + (bw - 8) / 2, top + bhh + 15, 19, i === 0 ? CYAN : "#ddd", "center");
      if (S.assist && lab === "EGT") { c.fillStyle = CYAN; c.fillRect(bx, top + bhh * 0.28, bw - 8, 4); }
    }
    ptxt(c, lab + " °F", x + 8, top + bhh + 42, 22, "#ddd");
    ptxt(c, String(q(val)), x + w - 8, top + bhh + 42, 28, "#fff", "right");
    return top + bhh + 62;
  };
  yy = barPanel("CHT", e.cht, yy + 6);
  barPanel(af.tit ? "EGT/TIT" : "EGT", e.egt, yy + 2);
}
function roundGauge(c, cx, cy, r, label, value, min, max, ticks, fmt) {
  c.fillStyle = "#000"; c.strokeStyle = "#555"; c.lineWidth = 3;
  c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.stroke();
  const a0 = Math.PI * 0.75, sweep = Math.PI * 1.5;
  c.strokeStyle = GRN; c.lineWidth = 7;
  c.beginPath(); c.arc(cx, cy, r - 12, a0, a0 + sweep * 0.92); c.stroke();
  c.strokeStyle = "#c00"; c.beginPath(); c.arc(cx, cy, r - 12, a0 + sweep * 0.92, a0 + sweep); c.stroke();
  ticks.forEach(v => {
    const a = a0 + sweep * (v - min) / (max - min);
    pline(c, [[cx + (r - 24) * Math.cos(a), cy + (r - 24) * Math.sin(a)],
              [cx + (r - 6) * Math.cos(a), cy + (r - 6) * Math.sin(a)]], "#fff", 2.5);
    ptxt(c, String(v), cx + (r - 44) * Math.cos(a), cy + (r - 44) * Math.sin(a), 21, "#fff", "center");
  });
  if (value !== null && value !== undefined) {
    const a = a0 + sweep * Math.min(1, Math.max(0, (value - min) / (max - min)));
    pline(c, [[cx, cy], [cx + (r - 30) * Math.cos(a), cy + (r - 30) * Math.sin(a)]], "#fff", 5);
  }
  c.fillStyle = "#222"; c.beginPath(); c.arc(cx, cy, 12, 0, 7); c.fill();
  ptxt(c, label, cx, cy + r * 0.40, 22, "#ddd", "center");
  const vs = value === null || value === undefined ? "—" : fmt(value);
  if (vs !== "") ptxt(c, vs, cx, cy + r * 0.74, 40, "#fff", "center");
}
function drawEnginePage(c) {
  const g = PERSP.geom, af = PERSP.airframes[perspAirframe], e = af.eis;
  prect(c, 0, Y(g.topBarH), X(1), Y(g.softY - g.topBarH), "#000");
  if (!e) {
    ptxt(c, "ENGINE — SR22 EIS not captured (placeholder)", X(0.5), Y(0.4), 30, "#fa8", "center");
    return;
  }
  const q = v => v === null || v === undefined ? "—" : v;
  const cy = Y(0.205), r = X(0.088);
  roundGauge(c, X(0.105), cy, r, "% Power", e.pwr, 0, 100, [0, 20, 40, 60, 80, 100], v => v);
  roundGauge(c, X(0.305), cy, r, "RPM x100", e.rpm === null ? null : e.rpm / 100, 0, 30, [0, 5, 10, 15, 20, 25, 30], () => e.rpm);
  roundGauge(c, X(0.505), cy, r, 'Man "Hg', e.man, 0, 35, [10, 15, 20, 25, 30, 35], v => v);
  roundGauge(c, X(0.705), cy, r, "FFlow GPH", e.ff, 0, 25, [0, 5, 10, 15, 20, 25], v => Number(v).toFixed(1));
  // Oil dual gauge: temp left scale, pressure right scale
  const ox = X(0.905);
  roundGauge(c, ox, cy, r, "Oil  °F   PSI", 0, 0, 1, [], () => "");
  ptxt(c, "250", ox - r * 0.55, cy - r * 0.45, 22, "#fff", "center");
  ptxt(c, "200", ox - r * 0.72, cy, 22, "#fff", "center");
  ptxt(c, "150", ox - r * 0.62, cy + r * 0.42, 22, "#fff", "center");
  ptxt(c, "115", ox + r * 0.42, cy - r * 0.62, 22, "#fff", "center");
  ptxt(c, "90", ox + r * 0.68, cy - r * 0.3, 22, "#fff", "center");
  ptxt(c, "60", ox + r * 0.74, cy + r * 0.05, 22, "#fff", "center");
  ptxt(c, "30", ox + r * 0.66, cy + r * 0.42, 22, "#fff", "center");
  if (e.oilF !== null) pline(c, [[ox, cy], [ox - r * 0.62, cy - r * 0.05]], "#fff", 5);
  if (e.oilPsi !== null) pline(c, [[ox, cy], [ox + r * 0.66, cy + r * 0.02]], "#fff", 5);
  ptxt(c, q(e.oilF) + "  " + q(e.oilPsi), ox, cy + r * 0.78, 38, "#fff", "center");
  // CHT / EGT bar panels
  const panel = (x0, x1, y0, y1, title) => {
    prect(c, X(x0), Y(y0), X(x1 - x0), Y(y1 - y0), "#000", "#666");
    ptxt(c, title, X(x0) + 14, Y(y0) - 2, 24, "#ddd");
  };
  panel(0.02, 0.60, 0.395, 0.685, "Engine Temperatures");
  const tempBars = (x0, lab, val, lo, hi, axis) => {
    ptxt(c, lab + " °F", X(x0), Y(0.425), 24, "#ddd");
    axis.forEach(v => ptxt(c, String(v), X(x0) + 8, Y(0.665) - (v - lo) / (hi - lo) * Y(0.20), 21, "#bbb", "right"));
    for (let i = 0; i < af.cyl; i++) {
      const bx = X(x0) + 44 + i * 58, frac = val === null ? 0 : (val - lo) / (hi - lo);
      prect(c, bx, Y(0.665) - Y(0.20) * frac, 34, Y(0.20) * frac, "#2ee62e");
      ptxt(c, String(q(val)), bx + 17, Y(0.665) - Y(0.20) * frac - 44 - (i % 2) * 26, 22, "#fff", "center");
      pline(c, [[bx + 17, Y(0.665) - Y(0.20) * frac - 26 - (i % 2) * 26],
                [bx + 17, Y(0.665) - Y(0.20) * frac]], "#888", 1.5, [4, 4]);
      ptxt(c, String(i + 1), bx + 17, Y(0.678), 20, "#ddd", "center");
      if (S.assist && lab !== "CHT") { c.fillStyle = CYAN; c.fillRect(bx, Y(0.665) - Y(0.20) * frac - 6, 34, 4); }
    }
  };
  tempBars(0.035, "CHT", e.cht, 100, 500, [100, 200, 300, 400, 500]);
  tempBars(0.335, af.tit ? "EGT/TIT" : "EGT", e.egt, 1000, 1600, [1000, 1100, 1200, 1300, 1400, 1500, 1600]);
  // Electrical + fuel boxes (values from Engine-page capture)
  panel(0.615, 0.985, 0.395, 0.575, "Electrical");
  ptxt(c, "Current (A)", X(0.70), Y(0.425), 24, "#fff", "center");
  ptxt(c, "Bus Volts (V)", X(0.885), Y(0.425), 24, "#fff", "center");
  const elec = [["Alt1", "+110"], ["Alt2", "+110"], ["Batt1", q(e.batt)],
                ["Ess", q(e.ess)], ["M1", "32.0"], ["M2", "32.0"]];
  elec.forEach(([lab, val], i) => {
    const bx = X(0.635 + i * 0.058);
    ptxt(c, lab, bx + 16, Y(0.452), 21, "#ddd", "center");
    prect(c, bx, Y(0.47), 32, Y(0.075), "#101010", "#555");
    prect(c, bx, Y(0.47) + Y(0.075) * 0.25, 32, Y(0.075) * 0.75, i < 3 ? "#2ee62e" : "#d8d832");
    ptxt(c, String(val), bx + 16, Y(0.562), 22, "#fff", "center");
  });
  panel(0.615, 0.985, 0.595, 0.775, "Fuel Qty        Fuel Calculation");
  [["L", 0.62], ["R", 0.58]].forEach(([lab, f], i) => {
    const bx = X(0.635 + i * 0.045);
    prect(c, bx, Y(0.625), 26, Y(0.105), "#101010", "#555");
    prect(c, bx, Y(0.625) + Y(0.105) * (1 - f), 26, Y(0.105) * f, "#2ee62e");
    ptxt(c, lab, bx + 13, Y(0.748), 22, "#fff", "center");
  });
  ptxt(c, "GAL", X(0.662), Y(0.768), 20, "#bbb", "center");
  const used = e.used === null ? null : Math.max(e.used, 2.0);
  [["Used", used === null ? "—" : used.toFixed(1) + " GAL"], ["Rem", af.fuelGal === null || used === null ? "—" : (af.fuelGal - used).toFixed(1) + " GAL"],
   ["Time Rem", "5+24 (H+MM)"], ["Range", "0 NM"], ["Econ", "0.0 NMPG"]]
    .forEach(([lab, val], i) => {
      ptxt(c, lab, X(0.74), Y(0.632 + i * 0.033), 23, "#ddd");
      ptxt(c, val, X(0.975), Y(0.632 + i * 0.033), 23, "#fff", "right");
    });
  // Anti-Ice TKS + Oxygen + Air Data (captured Engine-page boxes)
  panel(0.02, 0.295, 0.715, 0.925, "Anti Ice – TKS");
  ptxt(c, "Anti-Ice: " + S.antiIce, X(0.035), Y(0.745), 22, "#ddd");
  [["L", e.tks !== undefined && e.tks !== null ? e.tks : 2.6],
   ["R", e.tks !== undefined && e.tks !== null ? e.tks : 2.6]].forEach(([lab, v], i) => {
    const bx = X(0.045 + i * 0.07);
    ptxt(c, lab, bx + 14, Y(0.772), 22, "#fff", "center");
    prect(c, bx, Y(0.79), 28, Y(0.09), "#101010", "#555");
    prect(c, bx, Y(0.79) + Y(0.09) * 0.35, 28, Y(0.09) * 0.65, "#2ee62e");
    ptxt(c, v + " GAL", bx + 14, Y(0.905), 21, "#fff", "center");
  });
  [["Max", "0+25"], ["High", "0+51"], ["Norm", "1+43"], ["Range", "0 NM"]]
    .forEach(([lab, val], i) => {
      if (lab === "Norm") prect(c, X(0.185), Y(0.83 + i * 0.026) - 15, X(0.10), 30, "#000", CYAN);
      ptxt(c, lab, X(0.19), Y(0.83 + i * 0.026), 21, "#ddd");
      ptxt(c, val, X(0.282), Y(0.83 + i * 0.026), 21, "#fff", "right");
    });
  ptxt(c, "Time Rem (H+MM)", X(0.185), Y(0.772), 17, "#bbb");
  panel(0.31, 0.50, 0.715, 0.925, "Oxygen");
  roundGauge(c, X(0.405), Y(0.825), X(0.062), "Oxy PSI x100",
             (e.o2 !== undefined && e.o2 !== null ? e.o2 : 1750) / 100, 0, 20,
             [0, 4, 8, 12, 16, 20], v => Math.round(v * 100));
  panel(0.615, 0.985, 0.795, 0.925, "Air Data");
  ptxt(c, "Density Alt  _____ FT", X(0.80), Y(0.845), 24, "#ddd", "center");
  ptxt(c, "OAT  55°F  13°C  (ISA +0°C)", X(0.80), Y(0.895), 24, "#fff", "center");
}
function drawMFD(c) {
  const g = PERSP.geom;
  const title = S.mfdRow || (S.mfdGroup === "Map" ? "Map – " + S.mfdPage :
                S.mfdGroup === "EIS" ? "EIS – " + S.mfdPage : S.mfdPage);
  const engine = S.mfdPage === "Engine" && !S.mfdRow;
  if (engine) drawEnginePage(c);
  else {
    prect(c, 0, Y(g.topBarH), X(1), Y(g.softY - g.topBarH), "#000");
    if (S.mfdPage === "Navigation Map" && !S.mfdRow) {
      const mx0 = X(g.eisW);
      prect(c, mx0, Y(g.topBarH), X(1 - g.eisW), Y(g.softY - g.topBarH), g.land);
      // Airspace-ish dashed circles + range arc (placeholder symbology)
      c.strokeStyle = "#2470d8"; c.lineWidth = 3; c.setLineDash([9, 8]);
      c.beginPath(); c.arc(X(0.60), Y(0.62), X(0.155), 0, 7); c.stroke();
      c.beginPath(); c.arc(X(0.82), Y(0.60), X(0.135), 0, 7); c.stroke();
      c.setLineDash([]);
      c.strokeStyle = "#ddd"; c.lineWidth = 2.5;
      c.beginPath(); c.arc(X(0.60), Y(0.66), X(0.20), Math.PI * 1.15, Math.PI * 1.85); c.stroke();
      ptxt(c, "360", X(0.60), Y(0.435), 24, "#222", "center");
      ptxt(c, "AUTO 7.5NM", X(0.40), Y(0.50), 22, "#000", "center");
      prect(c, mx0 + 6, Y(g.topBarH) + 6, 104, 34, "#000");
      ptxt(c, "HDG UP", mx0 + 58, Y(g.topBarH) + 23, 24, CYAN, "center");
      c.fillStyle = "#fff"; c.strokeStyle = "#333"; c.beginPath();
      c.moveTo(mx0 + 58, Y(g.topBarH) + 52); c.lineTo(mx0 + 40, Y(g.topBarH) + 104);
      c.lineTo(mx0 + 58, Y(g.topBarH) + 90); c.lineTo(mx0 + 76, Y(g.topBarH) + 104);
      c.closePath(); c.fill(); c.stroke();
      ptxt(c, "N", mx0 + 58, Y(g.topBarH) + 76, 22, "#000", "center");
      ownship(c, X(0.60), Y(0.66), 30);
      prect(c, X(0.615), Y(0.615), 84, 34, "#fff", "#333");
      ptxt(c, "KIXD", X(0.648), Y(0.615) + 17, 26, "#000", "center");
      ptxt(c, "map depiction placeholder", X(0.57), Y(0.935), 19, "#234", "center");
    } else {
      ptxt(c, title.toUpperCase(), X(0.57), Y(0.35), 34, "#fff", "center");
      ptxt(c, PERSP.mfdRows[S.mfdRow || S.mfdPage] ?
        "page contents depiction placeholder; softkey row verbatim" :
        "page + softkey row not captured — placeholder, not invented",
        X(0.57), Y(0.42), 22, "#fa8", "center");
      if (S.mfdRow === "Anti-Ice") ptxt(c, "Anti-Ice: " + S.antiIce, X(0.57), Y(0.50), 26, "#ddd", "center");
      if (S.mfdRow === "Initial Usable Fuel")
        ptxt(c, "Initial Usable Fuel (behaviour not captured)", X(0.57), Y(0.50), 24, "#ddd", "center");
    }
    drawEIS(c, 0, Y(g.topBarH), X(g.eisW), Y(g.softY - g.topBarH));
  }
  topBarMFD(c, title);
  softRow(c, mfdRowLabels(), (i, s) =>
    (s === "Assist" && S.assist) || (S.mfdRow === "Anti-Ice" && s === S.antiIce) ||
    (engine && s === "Engine"));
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
  if (y < PERSP.geom.softY * PERSP.raster.h) return -1;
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
