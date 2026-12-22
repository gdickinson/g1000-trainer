// Cirrus Perspective+ (G1000 NXi) — additive second app, first slice.
// Clean-room original drawing code. Labels/layout facts sourced from the
// Garmin Pilot's Guide 190-02183-03 Rev. A (see docs/perspective-plus.md
// for provenance per element). Native raster is UNKNOWN (manual figures
// are 1024x768-class captures); 1024x768 here is a measured-from-figure
// placeholder, not a claimed native resolution. No proprietary assets.
"use strict";
const PERSP = {
  raster: { w: 1024, h: 768, provenance: "measured-from-manual-figure, native unknown" },
  airframes: {
    SR20:  { cyl: 4, fuelGal: 25, tit: false },
    SR22:  { cyl: 6, fuelGal: 40, tit: false },
    SR22T: { cyl: 6, fuelGal: 40, tit: true },
  },
  // PFD level-1 softkeys, left->right. Manual Fig 1-9 p21 / Table 1-3.
  pfdSoftL1: ["", "Map/HSI", "TFC Map", "PFD Opt", "OBS", "CDI", "DME",
              "XPDR", "Ident", "TMR/REF", "Nearest", "Alerts"],
  // MFD Navigation Map level-1. Manual Table 1-4 pp24-25 + Fig 3-1 p95:
  // Engine/Map Opt far left, Detail/Charts/Checklist far right; exact
  // positions of Detail..Alerts are NOT tabulated — placement provisional.
  mfdSoftL1: ["Engine", "Map Opt", "", "", "", "", "", "",
              "Detail", "Charts", "Checklist", "Alerts"],
  // MFD page groups, Manual Table 1-5 pp28-29.
  pageGroups: ["Map", "WPT", "Aux", "FPL", "NRST", "EIS"],
  // GMC 707 keys, Manual Fig 7-1 p389 (+ oracle panel inventory).
  gmcKeys: ["APR", "HDG", "NAV", "AP", "LVL", "FD", "FLC", "VNV", "VS", "ALT"],
  // GCU 479 keys (subset shown), Manual Fig 1-3 p6.
  gcuKeys: ["DRCT TO", "MENU", "FPL", "PROC", "CLR", "ENT", "HOME",
            "COM", "NAV", "CRS", "XPDR", "IDENT"],
};
let perspAirframe = "SR22";

function ptxt(c, s, x, y, size, color, align) {
  c.fillStyle = color || "#fff"; c.font = `600 ${size}px Arial, sans-serif`;
  c.textAlign = align || "left"; c.textBaseline = "middle"; c.fillText(s, x, y);
}
function prect(c, x, y, w, h, fill, stroke) {
  if (fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.strokeRect(x, y, w, h); }
}
function softRow(c, labels) {
  const w = PERSP.raster.w / 12;
  labels.forEach((s, i) => {
    prect(c, i * w + 2, 724, w - 4, 40, "#111", "#555");
    if (s) ptxt(c, s, i * w + w / 2, 744, s.length > 8 ? 15 : 18, "#fff", "center");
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

function drawPFD(c) {
  const W = PERSP.raster.w, H = PERSP.raster.h;
  // Attitude: sky/ground (colours are original approximations, flagged in spec)
  const grad = c.createLinearGradient(0, 56, 0, 430);
  grad.addColorStop(0, "#2b4bd8"); grad.addColorStop(1, "#6f9be8");
  c.fillStyle = grad; c.fillRect(0, 56, W, 374);
  c.fillStyle = "#6b4a1f"; c.fillRect(0, 430, W, H - 430);
  c.fillStyle = "#fff"; c.fillRect(0, 428, W, 3);
  // Pitch ladder (majors 10 deg, minors 5 deg — manual p50)
  c.strokeStyle = "#fff"; c.lineWidth = 2;
  for (let d = -20; d <= 20; d += 5) {
    if (!d) continue;
    const y = 430 - d * 7, half = d % 10 === 0 ? 70 : 35;
    c.beginPath(); c.moveTo(512 - half, y); c.lineTo(512 + half, y); c.stroke();
    if (d % 10 === 0) ptxt(c, String(Math.abs(d)), 512 - half - 22, y, 16, "#fff", "center");
  }
  // Roll scale + caret (manual p50)
  c.beginPath(); c.arc(512, 430, 300, Math.PI * 1.22, Math.PI * 1.78); c.stroke();
  c.fillStyle = "#fff"; c.beginPath();
  c.moveTo(512, 118); c.lineTo(500, 138); c.lineTo(524, 138); c.closePath(); c.fill();
  // Aircraft symbol + single-cue FD bars (manual p392) — original shapes
  c.fillStyle = "#ffe600";
  c.fillRect(392, 424, 90, 10); c.fillRect(542, 424, 90, 10); c.fillRect(504, 420, 16, 16);
  c.strokeStyle = "#ff00ff"; c.lineWidth = 5;
  c.beginPath(); c.moveTo(412, 452); c.lineTo(512, 438); c.lineTo(612, 452); c.stroke();
  // Top bar: % Power | nav status / AFCS | COM (manual Fig 2-1 p46; no NAV box on PFD)
  prect(c, 0, 0, W, 56, "#000");
  prect(c, 4, 4, 150, 48, "#000", "#888");
  ptxt(c, "69% Power", 79, 28, 24, "#0f0", "center");
  ptxt(c, "GPS  KCDW  DIS 12.4NM  ETE 0:07", 512, 16, 17, "#fff", "center");
  ptxt(c, "HDG", 400, 40, 20, "#0f0", "center");
  ptxt(c, "AP", 512, 40, 20, "#0f0", "center");
  ptxt(c, "ALT 5500", 624, 40, 20, "#0f0", "center");
  prect(c, 700, 4, 320, 48, "#000", "#888");
  ptxt(c, "COM1 124.700", 790, 16, 18, "#0f0", "center");
  ptxt(c, "121.900", 940, 16, 18, "#0ff", "center");
  ptxt(c, "COM2 118.300", 790, 40, 18, "#aaa", "center");
  ptxt(c, "124.000", 940, 40, 18, "#aaa", "center");
  // Tapes: IAS left (56 kt viewable p48), ALT right (600 ft p51), VSI (p54)
  tape(c, 150, 150, 84, 430, 128, 10, v => String(v));
  ptxt(c, "GS 132  TAS 141", 192, 596, 16, "#fff", "center");
  tape(c, 790, 150, 92, 430, 5500, 100, v => String(v));
  prect(c, 786, 112, 100, 30, "#000", "#0ff");
  ptxt(c, "5500", 836, 127, 20, "#0ff", "center");
  ptxt(c, "29.92 IN", 836, 606, 16, "#fff", "center");
  prect(c, 896, 210, 44, 310, "rgba(0,0,0,.55)", "#ccc");
  [2000, 1000, 0, -1000, -2000].forEach(v =>
    ptxt(c, v === 0 ? "0" : String(Math.abs(v) / 1000), 918, 365 - v * 0.062, 15, "#fff", "center"));
  ptxt(c, "0", 918, 365, 18, "#fff", "center");
  // Inset map lower-left (manual p147) — depiction placeholder, labelled
  prect(c, 8, 520, 210, 196, "#0a1a0a", "#888");
  ptxt(c, "INSET MAP", 113, 545, 16, "#0f0", "center");
  ptxt(c, "(depiction TBD", 113, 600, 14, "#aaa", "center");
  ptxt(c, "from oracle)", 113, 622, 14, "#aaa", "center");
  ptxt(c, "OAT 8°C", 60, 700, 16, "#fff", "center");
  // HSI 360 rose bottom-centre (manual pp56-58)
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
  c.strokeStyle = "#ff00ff"; c.lineWidth = 4;
  c.beginPath(); c.moveTo(hx, hy + 70); c.lineTo(hx, hy - 88); c.stroke();
  prect(c, hx - 42, hy - r - 26, 84, 30, "#000", "#fff");
  ptxt(c, "360°", hx, hy - r - 11, 20, "#fff", "center");
  ptxt(c, "BRG1 GPS KCDW 12.4NM", 300, 700, 15, "#0ff", "center");
  ptxt(c, "XPDR 1200 ALT", 880, 700, 15, "#fff", "center");
  softRow(c, PERSP.pfdSoftL1);
}

function drawEIS(c, x, y, w, h) {
  const af = PERSP.airframes[perspAirframe];
  prect(c, x, y, w, h, "#000", "#666");
  ptxt(c, perspAirframe, x + w / 2, y + 18, 17, "#fff", "center");
  // % Power arc (manual Fig 3-2/3-3 pp96-97)
  c.strokeStyle = "#0f0"; c.lineWidth = 7;
  c.beginPath(); c.arc(x + w / 2, y + 86, 46, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * 0.69); c.stroke();
  c.strokeStyle = "#444"; c.beginPath();
  c.arc(x + w / 2, y + 86, 46, Math.PI * 0.75 + Math.PI * 1.5 * 0.69, Math.PI * 2.25); c.stroke();
  ptxt(c, "69%", x + w / 2, y + 86, 26, "#fff", "center");
  ptxt(c, "% Power", x + w / 2, y + 112, 14, "#aaa", "center");
  ptxt(c, "RPM  2400", x + w / 2, y + 142, 19, "#fff", "center");
  ptxt(c, 'MAN  24.5"', x + w / 2, y + 170, 19, "#fff", "center");
  // Fuel L/R + FF bars (manual p98); scale per airframe figure
  const bars = [["L", 0.62], ["FF", 0.45], ["R", 0.58]];
  bars.forEach(([lab, f], i) => {
    const bx = x + 22 + i * 42;
    prect(c, bx, y + 196, 24, 118, "#222", "#888");
    prect(c, bx, y + 196 + 118 * (1 - f), 24, 118 * f, "#0a0");
    ptxt(c, lab, bx + 12, y + 330, 15, "#fff", "center");
  });
  ptxt(c, `F/${af.fuelGal}`, x + w / 2, y + 192, 13, "#aaa", "center");
  ptxt(c, "GAL Used 12.4", x + w / 2, y + 354, 15, "#fff", "center");
  ptxt(c, "Oil 182°F", x + w / 2, y + 382, 16, "#fff", "center");
  prect(c, x + 16, y + 394, w - 32, 10, "#222", "#888");
  prect(c, x + 16, y + 394, (w - 32) * 0.55, 10, "#0a0");
  ptxt(c, "Oil 64 PSI", x + w / 2, y + 420, 16, "#fff", "center");
  prect(c, x + 16, y + 432, w - 32, 10, "#222", "#888");
  prect(c, x + 16, y + 432, (w - 32) * 0.6, 10, "#0a0");
  ptxt(c, "Batt1  2 A", x + w / 2, y + 462, 15, "#fff", "center");
  ptxt(c, "Ess Bus 28.1 V", x + w / 2, y + 484, 15, "#fff", "center");
  // CHT/EGT per-cylinder bars (4 SR20 / 6 SR22/T, +TIT SR22T — manual p98)
  const bw = (w - 28) / af.cyl;
  for (let i = 0; i < af.cyl; i++) {
    const bx = x + 14 + i * bw;
    prect(c, bx, y + 508, bw - 5, 52, "#222", "#666");
    prect(c, bx, y + 508 + 52 * 0.35, bw - 5, 52 * 0.65, "#c80");
    prect(c, bx, y + 574, bw - 5, 52, "#222", "#666");
    prect(c, bx, y + 574 + 52 * 0.3, bw - 5, 52 * 0.7, "#a60");
  }
  ptxt(c, "CHT 384°F", x + w / 2, y + 500, 14, "#fff", "center");
  ptxt(c, af.tit ? "EGT/TIT 1520°F" : "EGT 1420°F", x + w / 2, y + 642, 14, "#fff", "center");
}

function drawMFD(c) {
  const W = PERSP.raster.w, H = PERSP.raster.h;
  c.fillStyle = "#061206"; c.fillRect(0, 0, W, H);
  // Top: NAV box top-left (Fig 4-2 p113), title, data bar, dest top-right
  prect(c, 0, 0, W, 56, "#000");
  prect(c, 154, 4, 300, 48, "#000", "#888");
  ptxt(c, "NAV1 109.35", 250, 16, 18, "#0f0", "center");
  ptxt(c, "110.60", 400, 16, 18, "#0ff", "center");
  ptxt(c, "NAV2 111.40", 250, 40, 18, "#aaa", "center");
  ptxt(c, "Map - Navigation Map", 700, 16, 18, "#fff", "center");
  ptxt(c, "DIS 12.4  ETE 0:07  GS 132  TRK 360°", 700, 40, 16, "#0ff", "center");
  drawEIS(c, 2, 58, 148, 662);
  // Nav map depiction placeholder — range rings + ownship, labelled TBD
  const mx = 587, my = 390;
  c.strokeStyle = "#2a5"; c.lineWidth = 1.5;
  [110, 220, 330].forEach(r => { c.beginPath(); c.arc(mx, my, r, 0, 7); c.stroke(); });
  ptxt(c, "5 NM", mx + 78, my - 78, 15, "#0f0", "center");
  c.strokeStyle = "#ff00ff"; c.lineWidth = 3;
  c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + 40, my - 300); c.stroke();
  c.fillStyle = "#fff"; c.beginPath();
  c.moveTo(mx, my - 16); c.lineTo(mx - 11, my + 14); c.lineTo(mx + 11, my + 14);
  c.closePath(); c.fill();
  ptxt(c, "KCDW", mx + 58, my - 300, 18, "#ff00ff", "center");
  ptxt(c, "MAP DEPICTION PLACEHOLDER", mx, 668, 17, "#ff0", "center");
  ptxt(c, "pending oracle captures — not invented symbology", mx, 692, 14, "#aaa", "center");
  softRow(c, PERSP.mfdSoftL1);
}

function perspRender() {
  if (typeof document === "undefined") return;
  const p = document.getElementById("persp-pfd"), m = document.getElementById("persp-mfd");
  if (p) drawPFD(p.getContext("2d"));
  if (m) drawMFD(m.getContext("2d"));
}
function perspSetAirframe(a) {
  if (!PERSP.airframes[a]) return false;
  perspAirframe = a; perspRender(); return true;
}
if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    perspRender();
    document.querySelectorAll("[data-airframe]").forEach(b =>
      b.addEventListener("click", () => {
        perspSetAirframe(b.dataset.airframe);
        document.getElementById("persp-status").textContent =
          "Airframe " + perspAirframe + " (EIS cylinder count / fuel scale per manual Figs 3-2/3-3)";
      }));
    document.querySelectorAll("[data-soft]").forEach(b =>
      b.addEventListener("click", () => {
        b.classList.add("pressed");
        setTimeout(() => b.classList.remove("pressed"), 220);
        document.getElementById("persp-status").textContent =
          b.dataset.soft + " — sublevel rows inventoried in docs/perspective-plus.md; " +
          "positions pending oracle captures, not invented here.";
      }));
    const start = document.getElementById("persp-start");
    if (start) start.addEventListener("click", () => start.remove());
  });
}
if (typeof globalThis !== "undefined") globalThis.__PERSP = { PERSP, perspSetAirframe, drawPFD, drawMFD };
