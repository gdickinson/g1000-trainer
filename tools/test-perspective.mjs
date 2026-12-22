// Perspective+ first-slice asserts: inventory fidelity + bundle guards.
// Labels sourced from Pilot's Guide 190-02183-03 Rev. A (docs/perspective-plus.md).
import fs from "fs"; import vm from "vm";
const A = (c, m) => { if (!c) throw new Error("ASSERT " + m); console.log("ok -", m); };
const js = fs.readFileSync(new URL("../app/perspective.js", import.meta.url), "utf8");
const ctx = { console }; vm.createContext(ctx); vm.runInContext(js, ctx);
const { PERSP, perspSetAirframe } = ctx.__PERSP;
A(PERSP.pfdSoftL1.length === 12 && PERSP.pfdSoftL1[0] === "", "PFD L1 12 keys, pos1 blank (Fig 1-9)");
A(PERSP.pfdSoftL1[1] === "Map/HSI" && PERSP.pfdSoftL1[11] === "Alerts", "PFD L1 Map/HSI..Alerts");
A(!PERSP.pfdSoftL1.includes("ENGINE") && !PERSP.pfdSoftL1.includes("INSET"),
  "no legacy ENGINE/INSET softkeys invented on Perspective PFD");
A(PERSP.mfdSoftL1[0] === "Engine" && PERSP.mfdSoftL1[1] === "Map Opt", "MFD nav-map L1 Engine/Map Opt left (Fig 3-1)");
A(JSON.stringify(PERSP.pageGroups) === JSON.stringify(["Map","WPT","Aux","FPL","NRST","EIS"]),
  "MFD page groups Table 1-5");
A(PERSP.airframes.SR20.cyl === 4 && PERSP.airframes.SR22.cyl === 6 && PERSP.airframes.SR22T.tit,
  "EIS cylinders/TIT per airframe Figs 3-2/3-3");
A(PERSP.gmcKeys.includes("LVL") && PERSP.gmcKeys.includes("VNV") && !PERSP.gmcKeys.includes("VNAV"),
  "GMC 707 LVL + VNV naming (not VNAV)");
A(perspSetAirframe("SR20") && !perspSetAirframe("C172"), "airframe selector rejects non-Cirrus");
const html = fs.readFileSync(new URL("../app/perspective.html", import.meta.url), "utf8");
A(html.includes("Not affiliated with or endorsed by Garmin"), "disclaimer present");
A(!html.includes("/full"), "no private-variant link");
A(html.includes('id="persp-start"'), "click-to-start overlay present");
console.log("ALL PASS (perspective)");
