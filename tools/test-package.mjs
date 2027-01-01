// Package test: node tools/build-package.mjs && node tools/test-package.mjs
// Verifies the downstream contract: isolated instances, host-driven
// state/flight plan, no globals leaked, core + charts entries, global build.
import fs from "fs";

let drawCalls = 0;
function ctx2d() {
  return new Proxy(
    { measureText: () => ({ width: 10 }),
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }) },
    { get(t, k) { if (k in t) return t[k]; return () => { drawCalls++; }; },
      set(t, k, v) { t[k] = v; return true; } });
}
const byId = new Map();
class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.children = []; this.style = {}; this.dataset = {}; }
  appendChild(c) { this.children.push(c); if (c.id) byId.set(c.id, c); return c; }
  addEventListener() {}
  getContext() { return ctx2d(); }
  querySelectorAll() { return []; }
  setAttribute() {}
  remove() { this.removed = true; }
}
globalThis.document = {
  createElement: t => new El(t),
  getElementById: id => byId.get(id) || new El("div"),
  body: new El("body"),
};
let fetches = 0;
globalThis.fetch = () => { fetches++; return Promise.reject(new Error("no fetch in test")); };

const A = (cond, msg) => { if (!cond) throw new Error("ASSERT " + msg); console.log("ok -", msg); };

const { createG1000, VERSION, DISPLAY_WIDTH } = await import("../dist/index.js");
const pkgVersion = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
A(typeof createG1000 === "function" && VERSION === pkgVersion && DISPLAY_WIDTH === 1024, "ESM entry exports");

const a = createG1000({ aircraft: "172S" });
const b = createG1000();
A(a.state !== b.state && a.state.aircraft === "172S", "instances isolated, aircraft option");

// Host-driven replay, like a downstream flight-review app.
a.setFlightPlan(
  [{ id: "KWITE", lat: 40.92, lon: -74.42 }, { id: "HOSBE", lat: 40.85, lon: -74.40 }, "KMMU"],
  { activeLeg: 1 });
a.setState({ lat: 40.83, lon: -74.36, alt: 828, hdg: 43, trk: 43, pitch: 0, roll: 2, ias: 89, tas: 89, gs: 89, vs: -450 });
A(a.state.fpl.join() === "KWITE,HOSBE,KMMU" && a.state.fplActive === 1, "coordinate flight plan registered");
A(a.state.altTrue === 828, "altTrue defaults from alt");
{ const g = createG1000(), sees = o => { g.setState({ paused: true, ...o }); g.step(1 / 40); return Math.round(g.state.alt); };
  A(sees({ alt: 5000, baro: 30.42 }) === 5000, "an altitude and an altimeter setting together: that altitude"); A(sees({ alt: 5000, baro: 29.42 }) === 5000, "also when only the setting is another"); A(sees({ baro: 29.92 }) === 5500, "the setting alone moves it"); }
A(a.state.crs === 205, "flight plan sets the course pointer to the DTK (" + a.state.crs + ")");
a.setState({ magvar: 5 }); a.setFlightPlan(["KCDW", "KMMU"]); const east = a.state.crs; a.setState({ magvar: -13 }); a.setFlightPlan(["KCDW", "KMMU"]);
A(a.state.crs - east === 18, "variation set by the host");
a.setState({ lat: 33.68, lon: -117.87 }); A(a.state.magvar === -13, "and kept, wherever the airplane goes");
a.setState({ magvar: null }); A(a.state.magvar > 10.8 && a.state.magvar < 11.6, "null: the model's where it is, " + a.state.magvar.toFixed(1));
a.setState({ lat: 40.83, lon: -74.36 }); A(a.state.magvar < -12 && a.state.magvar > -12.7, "and it follows");
a.setFlightPlan(["KWITE", "HOSBE", "KMMU"], { activeLeg: 1 });
a.setState({ crs: 200 }); a.knob("CRS", 5);
A(a.state.crs === 200, "host crs kept, CRS knob leaves the GPS DTK alone");
a.setState({ cdiSource: "VOR1" }); a.knob("CRS", 5);
A(a.state.crs === 205, "CRS knob sets the VOR course");
a.setState({ cdiSource: "GPS" });

// Weather from a server of the host's own.
{
  const asked = [], was = globalThis.fetch, w = createG1000();
  globalThis.fetch = u => { asked.push(String(u)); return Promise.reject(new Error("no fetch in test")); };
  await w.fetchWeather(); A(!asked.some(u => /product=/.test(u)), "without a server, nothing is asked of one");
  await w.fetchWeather({ server: "/api/wx" }); await w.fetchWeather();
  A(asked.filter(u => u === "/api/wx?product=tfr").length === 2 && asked.filter(u => u === "/api/wx?product=airep").length === 2, "the host's server, asked each time");
  // One source fails: it alone is asked again, a minute later, and twice at most.
  const timers = [], set = globalThis.setTimeout, x = createG1000(); asked.length = 0;
  globalThis.setTimeout = (f, ms, ...r) => ms === 70e3 ? timers.push(f) : set(f, ms, ...r);
  globalThis.fetch = async u => { asked.push(String(u)); if (/product=tfr/.test(u)) return { ok: true, json: async () => ({ at: Date.now(), areas: [] }) }; throw new Error("busy"); };
  const hub = globalThis.fetch; globalThis.fetch = async u => { asked.push(String(u)); if (/nhc|cyclone/i.test(u)) return { ok: true, json: async () => ({ activeStorms: [], features: [] }), text: async () => "" }; throw new Error("busy"); };
  A(await x.fetchWeather(null) && !timers.length && !asked.some(u => /product=/.test(u)), "without a server each call asks once"); globalThis.fetch = hub; x.destroy();
  A(await w.fetchWeather() && timers.length === 1, "one source is enough, and the others are asked again later");
  asked.length = 0; timers[0](); await new Promise(r => set(r, 50));
  A(asked.length && !asked.some(u => /product=tfr/.test(u)) && timers.length === 2, "only what failed");
  timers[1](); await new Promise(r => set(r, 50)); A(timers.length === 2, "twice, no more");
  globalThis.setTimeout = set; w.destroy(); globalThis.fetch = was;
}

// The example weather server, without a network: made-up records.
{
  const from = "../examples/weather-server/", { areas } = await import(from + "tfr.js"), { reports } = await import(from + "airep.js"), { runs, fields, gather, turbulenceLevel } = await import(from + "dafs.js"), { GET } = await import(from + "wx.js");
  const at = (la, lo) => `<Avx><geoLat>${la}</geoLat><geoLong>${lo}</geoLong></Avx>`, now = Date.UTC(2026, 11, 29, 12);
  const xml = `<codeFacility>ZNY</codeFacility><dateIndexYear>2026</dateIndexYear><noSeqNo>0001</noSeqNo><dateEffective>2026-12-29T00:00:00</dateEffective><dateExpire>2026-12-30T00:00:00</dateExpire><TfrNot><TFRAreaGroup><codeDistVerUpper>ALT</codeDistVerUpper><valDistVerUpper>999</valDistVerUpper><uomDistVerUpper>FL</uomDistVerUpper><codeDistVerLower>HEI</codeDistVerLower><valDistVerLower>0</valDistVerLower><uomDistVerLower>FT</uomDistVerLower><abdMergedArea>${at("41.0N", "074.5W")}${at("41.0N", "074.0W")}${at("40.5N", "074.0W")}</abdMergedArea></TFRAreaGroup></TfrNot>`;
  const [t] = areas(xml, now, "VIP");
  A(t.id === "ZNY 6/0001" && t.floor.agl && t.ceiling.ft === 99999 && t.poly[0].join() === "41,-74.5" && !areas(xml, now + 864e5).length, "example server: a TFR in effect, and none once it is over");
  A(reports([{ pirepType: "AIREP", lat: 40, lon: -74, obsTime: now / 1000, fltLvl: 330 }, { pirepType: "PIREP", lat: 40, lon: -74, obsTime: now / 1000 }], now).map(r => r.fl).join() === "33000", "example server: AIREPs only, in feet");
  A(runs([0, 0, 2, 2, 2, 0]).join() === "0,2,2,3,0,1" && gather({ values: [0.1, 0.4, NaN] }, [0, 0, 1], turbulenceLevel, { w: 2, h: 1 }).join() === "3,0" && fields("1:0:d=1:EDPARM:3048 m above mean sea level:\n2:500:d=1:EDPARM:3353 m")[0].to === 499, "example server: the worst in a cell, and runs of them");
  A((await GET({ url: "/?product=icing&alt=9001" })).status === 400, "example server: only what the unit asks for");
}

// The example chart server, and the page's side of it, without a network.
{
  const { GET, lists } = await import("../examples/chart-server/charts.js"), { openCharts } = await import("../examples/chart-server/browser.js"), was = globalThis.fetch;
  const rec = (code, name, pdf) => `<record><chart_code>${code}</chart_code><chart_name>${name}</chart_name><useraction/><pdf_name>${pdf}</pdf_name></record>`;
  const xml = `<digital_tpp cycle="2613" from_edate="0901Z  12/24/26" to_edate="0901Z  01/21/27"><airport_name ID="A" apt_ident="TEB" icao_ident="KTEB">${rec("MIN", "TAKEOFF MINIMUMS", "NE2TO.PDF")}${rec("APD", "AIRPORT DIAGRAM", "AD.PDF")}${rec("IAP", "A &amp; B", "IL19.PDF")}${rec("IAP", "GONE", "DELETED_JOB.PDF")}</airport_name><airport_name ID="B" apt_ident="1N7" icao_ident="">${rec("ODP", "X ONE", "X-ONE.PDF")}</airport_name></digital_tpp>`;
  const l = lists(xml); A(JSON.stringify(l.CHARTS) === '{"KTEB":[{"tab":"INFO","name":"AIRPORT DIAGRAM","pdf":"AD.PDF"},{"tab":"APR","name":"A & B","pdf":"IL19.PDF"}],"1N7":[{"tab":"DP","name":"X ONE","pdf":"X-ONE.PDF"}]}' && l.CHART_META.cycle === "2613", "example chart server: the unit's lists from the FAA's index");
  const asked = []; let answer = () => new Response("%PDF", { headers: { "content-type": "application/pdf" } }); globalThis.fetch = async u => { asked.push(String(u)); return answer(); };
  const got = await GET({ url: "/?cycle=2613&file=IL19.PDF" }); A(got.status === 200 && /immutable/.test(got.headers.get("cache-control")) && asked.join() === "https://aeronav.faa.gov/d-tpp/2613/IL19.PDF", "and a chart, to keep");
  const bad = []; for (const q of ["cycle=2613", "file=A.PDF", "cycle=26&file=A.PDF", "cycle=2613&file=../A.PDF", "cycle=2613&file=A.PDF%3Fx", "cycle=2613&file=https://example.com/A.PDF"]) bad.push((await GET({ url: "/?" + q })).status); A(bad.every(s => s === 400) && asked.length === 1, "and nothing else");
  answer = () => new Response("", { status: 404 }); const none = await GET({ url: "/?cycle=2613&file=A.PDF" }); A(none.status === 404 && none.headers.get("cache-control") === "no-store", "a failure isn't kept");
  answer = () => new Response(JSON.stringify(l)); let t = 0, ok = false; const drawn = [], c = await openCharts({ server: "/c", now: () => t, draw: async u => { drawn.push(u); if (!ok) throw new Error("offline"); return { width: 1, height: 1 }; } }), turn = () => new Promise(r => setTimeout(r, 0)); globalThis.fetch = was;
  A(c.image("AD.PDF") === null && c.image("AD.PDF") === null && drawn.join() === "/c?cycle=2613&file=AD.PDF", "the page's side: fetched once"); await turn();
  A(c.image("AD.PDF") === false && drawn.length === 1, "false when it failed"); ok = true; t = 6000; c.image("AD.PDF"); await turn(); A(c.image("AD.PDF").width === 1 && drawn.length === 2, "and there after another try");
}

// FPL closes to the page it was opened from, by way of PROC too.
{
  const k = createG1000(), pages = (...keys) => keys.map(x => { k.key(x); return k.state.mfd.page; }).join();
  A(pages("FPL", "FPL") === "FPL,NAVMAP", "FPL again closes the flight plan");
  A(pages("PROC", "FPL", "FPL") === "PROC,FPL,NAVMAP" && pages("FPL", "PROC", "FPL", "FPL") === "FPL,PROC,FPL,NAVMAP", "after PROC as well");
  k.setState({ mfd: { ...k.state.mfd, page: "TRIP" } }); A(pages("PROC", "FPL", "FPL") === "PROC,FPL,TRIP", "and to another page than the map"); k.destroy();
}

// An empty flight plan takes what was loaded with it.
{
  const k = createG1000({ flightPlan: ["KCDW", "TUGGZ", "KTEB"] }), s = k.state;
  Object.assign(s.proc, { active: true, vtf: true }); s.proc.loaded.APR = { apt: "KTEB", name: "ILS RWY 19", faf: "TUGGZ", start: 1, mapIdx: 2, missed: [] };
  Object.assign(s, { directTo: "TUGGZ", hold: { fix: "TUGGZ", active: true }, holds: [{ fix: "TUGGZ" }] });
  k.setFlightPlan([]);
  A(!s.fpl.length && !s.proc.loaded.APR && !s.proc.active && !s.proc.vtf && !s.directTo && !s.hold && !s.holds.length, "an empty flight plan: no approach, Direct-To or hold either");
  k.setFlightPlan(["KCDW", "KTEB"]); A(s.fpl.join() === "KCDW,KTEB" && !s.proc.loaded.APR, "nor in the next one"); k.destroy();
}

// Big circles on a map are chords: iPadOS Safari draws a lone arc's outline outside the clip.
{
  let path = [], big = 0, chords = 0;
  const c = new Proxy(ctx2d(), { get: (t, k) => k in t ? t[k] : (...v) => { if (k === "beginPath") path = []; else if (/^(arc|moveTo|lineTo|rect)$/.test(k)) path.push([k, ...v]);
    else if (k === "stroke") { if (path.length === 1 && path[0][0] === "arc" && path[0][3] > 25) big++; if (path.length > 180 && path.slice(1).every(p => p[0] === "lineTo")) chords++; } } });
  const k = createG1000(), s = k.state;
  k.setState({ lat: 40.9, lon: -74.3, alt: 2500, altBug: 4000, vs: 500, gs: 110 }); k.drawMFD(c); s.mfd.mapCfg.fuelRng.on = s.mfd.mapCfg.altArc = true; s.engine.ff = 10; chords = big = 0;
  s.mfd.rangeIdx = 16; s.mfd.range = 20; k.drawMFD(c);
  A(chords >= 4 && !big, "VOR roses, fuel rings and the altitude arc are chords: " + [chords, big]); k.destroy();
}

// Nav data of a host's own, around Denver: made up here, two of its places share an identifier.
{
  const { createG1000: core } = await import("../dist/core.js"), M = "\u2060";
  const P = (id, kind, lat, lon, more = {}) => ({ id, name: id.replace(M, "") + " " + kind, city: "TOWN", kind, lat, lon, ...more });
  const near = [P("KAAA", "APT", 39.5, -104.8, { freq: "118.3", elev: 5000, rwy: "18/36 8000FT" }), P("AB", "NDB", 39.6, -104.7, { freq: 350 }),
    P("FAA", "VOR", 40.6, -104.6, { freq: 114.7 }), P("DVV", "VOR", 39.8, -104.6, { freq: 114.7 }), P("FIXAA", "FIX", 39.7, -104.8)];
  const all = [...near, P("AB" + M, "NDB", 30, -90, { freq: 350 }), P("KBBB", "APT", 30.1, -90.1, { freq: "119.1", elev: 10 })];
  const map = { meta: { bbox: [-110, 35, -99, 44] }, geo: { land: [], lakes: [], urban: [], rivers: [], states: [], roads: [], cities: [] }, airspace: [] };
  const data = { points: near, procedures: { KAAA: { APR: [], ARR: [], DEP: [] } }, airways: [{ id: "V1", cls: "L", f: ["DVV", "AWYFX"], p: [-104.6, 39.8, -104.2, 39.9] }],
    mora: { lat: 39, lon: -105, rows: [[143]] }, obstacles: [395100, -1048000, 300, 5300, 1], map, region: "MOUNTAIN USA", cycle: "2026-12-24" };
  const source = { point: id => all.find(p => p.id === id), starting: (t, k) => all.filter(p => p.id.startsWith(t) && (!k || p.kind === k)), named: t => all.filter(p => p.name.startsWith(t)) };
  for (const [entry, make] of [["index", createG1000], ["core", core]]) {
    const n = make({ aircraft: "182T" }), s = n.state, draw = () => { n.drawPFD(ctx2d()); n.drawMFD(ctx2d()); };
    n.setFlightPlan([]); n.setState({ lat: 39.55, lon: -104.8, magvar: 8 }); n.setNavData(data); draw();
    A(!n.waypoint("KCDW") && n.waypoint("KAAA") && n.waypoint("AWYFX"), entry + ": the host's places in place of the bundled ones");
    A(!n.waypoint("KBBB"), entry + ": what isn't near is not known by itself"); n.setNavSource(source);
    A(n.waypoint("KBBB") && !n.waypoint("KZZZ"), entry + ": and is asked for with a source");
    n.setFlightPlan(["KAAA", "AB" + M, "KBBB"]); n.setNavData({ points: near }); draw(); n.step(0.1);
    A(s.fpl.length === 3 && n.waypoint("AB" + M).lat === 30 && n.waypoint("AB").lat === 39.6, entry + ": a flight plan out of the data means the places it was made with");
    n.setNavSource(null); n.setNavData({ points: near }); A(n.waypoint("KBBB") && n.waypoint("AB" + M), entry + ": they stay while in use, without a source too");
    n.setFlightPlan(["KAAA", "AWYFX"]); n.setNavData({ airways: [] }); A(n.waypoint("AWYFX"), entry + ": an airway's fix as well"); n.setNavSource(source);
    n.key("D→"); for (const outer of [false, false, true, false, false]) n.knob("FMS", 1, { outer }); draw(); A(s.wpe && s.wpe.text === "AB", entry + ": an identifier entered with the knobs");
    n.key("ENT"); draw(); A(s.wpe && s.wpe.dup && s.wpe.dup.l.map(w => w.lat).join() === "39.6,30", entry + ": two places have it, the nearest first");
    n.knob("FMS", 1); n.key("ENT"); A(!s.wpe && s.dtoWin.id === "AB" + M, entry + ": the one chosen is the one meant"); draw(); n.destroy();
  }
  // How far the needle is from the course to a VOR tells which of the two is received. Whole pictures are compared, so the PFD's clock stands still
  const Now = Date; globalThis.Date = class extends Now { constructor(...a) { super(...(a.length ? a : [0])); } static now() { return 0; } };
  const v = core(), s = v.state, cdi = (lat, lon) => { v.setState({ lat, lon }); const d = []; v.drawPFD(new Proxy(ctx2d(), { get: (t, k) => k in t ? t[k] : (...a) => { d.push(k + a.filter(x => typeof x === "number").map(x => x.toFixed(2))); } })); return d.join(); };
  v.setFlightPlan([]); v.setNavData(data); s.nav[0].a = 114.7; v.setState({ cdiSource: "VOR1", crs: 0 }); const two = [cdi(39.5, -104.65), cdi(40.9, -104.65)], one = id => { v.setNavData({ points: near.filter(p => p.id !== id) }); };
  one("FAA"); A(cdi(39.5, -104.65) === two[0], "two VORs on a frequency: the nearest is received"); one("DVV"); A(cdi(40.9, -104.65) === two[1] && cdi(39.5, -104.65) !== two[0], "and the other one near it");
  const gone = cdi(37.5, -104.65); v.setNavData({ points: [near[0]] }); A(cdi(37.5, -104.65) === gone, "none from farther than 130 NM"); v.destroy(); globalThis.Date = Now;
  const w = createG1000(), said = f => { try { f(); return ""; } catch (e) { return e instanceof TypeError ? e.message : "?"; } };
  A(/lat, lon/.test(said(() => w.setNavData({ points: [{ id: "X" }] }))) && /five/.test(said(() => w.setNavData({ obstacles: [1, 2] }))) && /bbox/.test(said(() => w.setNavData({ map: { meta: {} } }))) && /point/.test(said(() => w.setNavSource({}))), "nav data of the wrong shape is refused");
  { // Tiles joined: an airspace that several of them have is there once.
    const q = createG1000(), ring = [-105, 39.3, -104.6, 39.3, -104.6, 39.7, -105, 39.7], b = { id: "KAAA", name: "A", cls: "B", areas: [{ f: 0, c: 10000, r: ring }] }, d = { ...b, id: "KBBB", areas: [{ f: 0, c: 9000, r: ring }] };
    q.setFlightPlan([]); q.setState({ lat: 39.5, lon: -104.8, alt: 6000, altTrue: 6000 });
    const lines = (...airspace) => { let n = 0; q.setNavData({ points: near, map: { ...map, airspace } }); q.drawMFD(new Proxy(ctx2d(), { get: (o, k) => k === "stroke" ? () => { n++; } : o[k], set: (o, k, v) => { o[k] = v; return true; } })); return n; };
    const one = lines(b), two = lines(b, d); A(two > one && lines(b, structuredClone(b)) === one && lines(b, d, structuredClone(b), structuredClone(d)) === two, "an airspace from several tiles is drawn once"); q.destroy();
  }
  A(/localizer/.test(said(() => w.setNavData({ localizers: [{ apt: "KAAA", rwy: "18", freq: 110.3 }] }))), "and a localizer without its antenna, course and width");
  // A host's own airport maps: drawn at close range where its airport is, the wrong shape refused
  { const q = createG1000(), map = { at: [39.5, -104.8], twy: [["A", [0, 0, 400, 0, 0, 30, -400, 0]]], apron: [["", [0, 60, 300, 0, 0, 200, -300, 0]]], hot: [["1", [0, 0, 50, 0, 0, 50]]] };
    A(["{}", '{"at":[1]}', '{"at":[1,2],"twy":[["A",[1,2,3]]]}'].every(m => /airport map/.test(said(() => q.setNavData({ airportMaps: { KAAA: JSON.parse(m) } })))), "an airport map without its place or its outlines is refused");
    const m = q.state.mfd, fills = () => { let n = 0; const c = new Proxy(ctx2d(), { get: (t, k) => k === "fill" ? () => { n++; } : t[k] }); q.drawMFD(c); return n; };
    q.setNavData({ points: [{ id: "KAAA", kind: "APT", lat: 39.5, lon: -104.8 }], airportMaps: {} }); q.setState({ lat: 39.5, lon: -104.8 }); m.page = "NAVMAP"; m.rangeIdx = 8; const none = fills();
    q.setNavData({ airportMaps: { KAAA: map } }); A(fills() === none + 2, "a host's airport map: its taxiways and aprons, " + none + " and " + fills()); q.setNavData({ airportMaps: {} }); A(fills() === none, "{} is none");
    const full = { at: [39.5, -104.8], way: [["B", 15, [0, 0, 300, 0]]], bldg: [["TERMINAL", [0, 90, 200, 0, 0, 80, -200, 0]]], hold: [[100, -8, 0, 16]] };
    q.setNavData({ airportMaps: { KAAA: full } }); A(fills() === none + 1, "buildings, holding lines, taxiways by their centre line");
    A(["way", "hold", "bldg"].every(k => /airport map/.test(said(() => q.setNavData({ airportMaps: { KAAA: { at: [39.5, -104.8], [k]: [["B", 0]] } } })))), "and refused in the wrong shape");
    q.destroy(); }
  w.setNavData({ localizers: [{ apt: "KAAA", rwy: "18", freq: 110.3, lat: 39.49, lon: -104.8, t: 180, w: 5, thr: [39.51, -104.8, 5000], gs: [3, 50] }] });
  A(true, "a host's localizer is taken");
  A(w.waypoint("KCDW").elev === 172 && w.waypoint("KCDW").city === "CALDWELL NJ" && !w.waypoint("KAAA"), "a page that gives none keeps the bundled data"); w.destroy();
}

// A host's own letters: here every character is one made-up 3 x 2 block.
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { if (k === "fillRect" && args[2] === 1 && args[3] === 1) drawn.push(args); }) });
  const face = (pix) => ({ pix, line: pix + 2, g: { "0": [6, 0, 0, 28, 28], "?": [6, 0, 0, 28, 28] } });
  const letters = (faces) => { const x = createG1000({ font: faces }); drawn.length = 0; x.drawPFD(ctx); return drawn.map(d => d.slice(0, 2).join()).join(";"); };
  const own = letters([face(14), face(20)]);
  A(drawn.length > 600 && drawn.length % 6 === 0, "own font: only the host's letters are drawn");
  A(letters([face(20), face(14)]) === own, "own font: faces in any order");
  const said = (font) => { try { createG1000({ font }); return ""; } catch (e) { return e instanceof TypeError ? e.message : ""; } };
  A([[], [{ pix: 14, line: 16, g: { A: [6] } }], "courier"].every(f => said(f).startsWith("font:")), "own font: a wrong one is refused");
  const first = createG1000({ font: [face(14), face(20)] }); createG1000(); drawn.length = 0; first.drawPFD(ctx);
  A(drawn.map(d => d.slice(0, 2).join()).join(";") === own, "own font: each instance has its own");
}

// The airplane on the maps: high wing for the Cessnas, low for the DA40, its
// nose at the position [Nav III guide p. 384; DA42 NG guide Fig 6-173].
{
  const outline = (aircraft) => {
    let cur = [], found = null;
    const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => {
      if (k === "beginPath") cur = [];
      if (k === "moveTo" || k === "lineTo") cur.push(args);
      if (k === "fill" && cur.length > 25 && Math.abs(cur[0][0]) < 1 && Math.abs(cur[0][1]) < 2) found = cur;
    }) });
    createG1000({ aircraft }).drawMFD(ctx); return found;
  };
  const span = (pts) => Math.max(...pts.map(p => p[0])) - Math.min(...pts.map(p => p[0]));
  const high = outline("172S"), low = outline("DA40");
  A(high && span(high) === 32, "map airplane: high wing on the Cessnas");
  A(low && span(low) === 33, "map airplane: low wing on the DA40");
}

// Aircraft symbol [guide Fig 2-1]: short outboard bars well clear of the
// wings, the wings 120 px to each side, the command bars wider than them.
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, ...args]); }) });
  const s = createG1000(); s.state.afcs.fd = true; s.drawPFD(ctx);
  const image = (w, h) => drawn.find(([k, , , , iw, ih]) => k === "drawImage" && iw === w && ih === h);
  const wings = image(244, 33), bar = image(46, 10), cue = image(282, 33);
  A(wings && bar && cue, "aircraft symbol: wings, outboard bars and command bars drawn");
  A(wings[2] + wings[4] / 2 === 460 && bar[2] + bar[4] < wings[2] - 30, "aircraft symbol centred, bars clear of the wings");
}

const pfdHost = new El("div"), mfdHost = new El("div");
const pfdCanvas = a.mountPFD(pfdHost), mfdCanvas = a.mountMFD(mfdHost);
A(pfdCanvas.width === 1024 && pfdCanvas.height === 768 && pfdHost.children[0] === pfdCanvas, "mount creates 1024x768 canvas");
// Vspeed flags: tags pointing at their speed on the tape [guide Fig 2-3].
{
  const v = createG1000(), tips = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => k === "moveTo" ? (x, y) => { if (x === 243) tips.push(Math.round(y)); } : t[k] });
  v.setState({ ias: 70 }); Object.assign(v.state.refs, { vr: 60, vx: 65, vy: 80, vglide: 75 });
  v.drawPFD(ctx);
  A(tips.join() === "286,257,171,200", "Vspeed flags point at their speeds: " + tips);
  v.state.refs.on.vx = false; tips.length = 0; v.drawPFD(ctx);
  A(tips.length === 3, "a flag turned off is not drawn");
}
// The blank Waypoint Information window: its empty fields are dashes [guide p. 197, Fig 5-31].
{
  const w = createG1000(), row = {}; w.state.mfd.page = "FPL";
  const ctx = new Proxy(ctx2d(), { get: (t, k) => k === "fillRect" ? (x, y, a, b) => { if (b === 1 && a === 1) row[y] = (row[y] || new Set()).add(x); } : t[k] });
  // Pixel rows with enough set for 21 dashes, by row
  const dashed = (unit, x0, x1) => {
    for (const y in row) delete row[y];
    w.state.wpe = { unit, use: "FPL", text: "", pos: 0, tab: null, row: -1 }; w["draw" + unit](ctx);
    return Object.entries(row).map(([y, xs]) => [+y, [...xs].filter((x) => x >= x0 && x < x1).length]).filter(([, n]) => n >= 20 * 6);
  };
  const at = (rows, y) => rows.some(([r, n]) => r === y && n >= 21 * 8);
  A(at(dashed("PFD", 700, 1010), 504), "blank waypoint window on the PFD: a line of dashes for the facility");
  const mfd = dashed("MFD", 20, 270);
  A(mfd.filter(([y]) => y > 90 && y < 145).length >= 2, "and on the MFD, for the facility and the city");
}

// mountUnit: the trainer's real bezel chrome (buildUnit), not a redraw.
{
  const g = createG1000(), host = new El("div");
  const events = [];
  const unit = g.mountUnit(host, "PFD",
    { onControlEvent: (u, e) => events.push([u, e]) });
  A(unit.className === "unit" && host.children[0] === unit,
    "mountUnit builds the bezel unit in the host");
  A(unit.children.some(c => c.tagName === "CANVAS"),
    "bezel unit carries its display canvas");
  A(unit.children.filter(c => String(c.className).includes("knob")).length >= 8 &&
    unit.children.filter(c => String(c.className).includes("skey")).length === 12,
    "bezel has its knobs and 12 softkeys");
  let threw = false;
  try { g.mountUnit(new El("div"), "XXX"); } catch { threw = true; }
  A(threw, "mountUnit rejects an unknown unit");
  const css = fs.readFileSync(new URL("../dist/bezel.css", import.meta.url), "utf8");
  A(css.includes(".unit{") && css.includes(".knob{") && css.includes(".skey{"),
    "dist/bezel.css carries the trainer bezel CSS");
  // Semantic bezel events for hosts driving an external sim.
  const fpl = unit.children.find(c => c.textContent === "FPL");
  fpl.onclick();
  A(events.length === 1 && events[0][0] === "PFD" &&
    events[0][1].type === "key" && events[0][1].control === "FPL",
    "onControlEvent reports a bezel key semantically");
  g.render(); g.destroy();
}

const before = drawCalls;
a.render();
A(drawCalls > before, "render draws both displays (" + (drawCalls - before) + " calls)");

// Minimums alerting [guide p. 76-77].
{
  const m = createG1000(), R = m.state.refs, at = alt => { m.setState({ alt, vs: 0 }); m.step(0.05); return R.alert; };
  R.mins = 2000; A(at(2300) === "", "minimums are off by default");
  R.minsMode = "BARO"; A(at(2100) === "", "not armed until 150 ft above");
  A(at(4600) === "", "nothing 2600 ft above");
  A(at(4400) === "SHOWN" && at(2090) === "NEAR" && at(1995) === "REACHED", "within 2500 ft, within 100 ft, reached");
  A(at(2030) === "REACHED" && at(2060) === "" && at(2300) === "", "off after a climb of 50 ft");
  R.mins = 1800; A(at(2300) === "SHOWN", "a new altitude starts it again");
}

// The wind window, as in the guide's Fig 2-30.
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, ...args]); }) });
  const w = createG1000();
  const arrows = (mode, patch) => { w.state.pfd.windMode = mode; w.setState({ hdg: 0, ...patch }); drawn.length = 0; w.drawPFD(ctx);
    return drawn.flatMap(([k, x, y], i) => (k === "translate" && x > 244 && x < 322 && y > 404 && y < 460 ? [[x, y, Math.round(drawn[i + 1][1] * 180 / Math.PI)]] : [])); };
  A(JSON.stringify(arrows(1, { windDir: 260, windSpd: 20 })) === "[[263,423,0],[263,423,90]]", "OPTN 1: the two arrows cross, tailwind up, from the left to the right");
  A(JSON.stringify(arrows(1, { windDir: 45, windSpd: 20 }).map(a => a[2])) === "[180,-90]", "OPTN 1: headwind down, from the right to the left");
  A(arrows(1, { windDir: 0, windSpd: 20 }).length === 1, "OPTN 1: no arrow for a component of zero");
  A(arrows(2, { windDir: 80, windSpd: 20 })[0][2] === 260 && arrows(3, { windDir: 80, windSpd: 20 }).length === 1, "OPTN 2 and 3: one arrow, the way the wind blows");
}

// Transponder [guide p. 123-128].
{
  const x = createG1000(), X = x.state.xpdr, page = () => { x.state.pfdSoft = 3; };
  X.code = 4011; page(); x.softkey("PFD", 6); A(X.code === 1200, "VFR: 1200");
  page(); x.softkey("PFD", 6); A(X.code === 4011, "VFR again: the previous code");
  page(); x.softkey("PFD", 2); x.softkey("PFD", 8); A(X.mode === "STBY" && !(X.ident > 0), "no IDENT in standby");
  x.softkey("PFD", 4); x.softkey("PFD", 8); A(X.mode === "ALT" && X.ident > 0, "IDENT in ALT");
}

// The VSI pointer has one shape, with or without digits in it [guide Fig 2-1].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, ...args]); }) });
  const vsi = createG1000();
  const pointer = vs => {
    vsi.setState({ vs }); drawn.length = 0; vsi.drawPFD(ctx);
    const y = 228 - vs * 0.06952, i = drawn.findIndex(([k, x, py]) => k === "moveTo" && x === 811 && Math.abs(py - y) < 0.01);
    return drawn.slice(i, i + 5).map(([, x, py]) => [x, Math.round((py - y) * 10) / 10].join()).join(" ");
  };
  A(pointer(0) === pointer(500) && /878/.test(pointer(0)), "VSI pointer keeps its shape without digits");
}

b.setState({ alt: 5500, hdg: 270 });
A(a.state.alt === 828 && b.state.alt === 5500, "state does not bleed between instances");
{
  // A host that logs only some engine values sends only those.
  const e = createG1000(), man = e.state.engine.man;
  e.setState({ engine: { rpm: 2300 } });
  A(e.state.engine.rpm === 2300 && e.state.engine.man === man, "setState merges engine values");
  for (const page of [null, "LEAN", "SYSTEM"]) { e.state.mfd.eis = page; e.drawMFD(ctx2d()); }
  A(true, "MFD draws every EIS page after a partial engine patch");
}
A(fetches === 0, "no weather fetch unless asked");
A(typeof globalThis.S === "undefined" && typeof globalThis.drawPFD === "undefined" &&
  typeof globalThis.KNOBS === "undefined" && typeof globalThis.PFD_SOFT === "undefined",
  "no globals leaked");

// Traffic [guide p. 411-419, Table 6-29].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, t.fillStyle, ...args]); }) });
  const t = createG1000(), S = t.state, run = s => { for (let i = 0; i < s * 10; i++) t.step(0.1); };
  const label = () => t.softkeyLabels("PFD")[3];
  t.softkey("PFD", 1);
  A(label() === "TRAFFIC", "traffic off");
  t.softkey("PFD", 3); A(label() === "TRFC-1", "TRFC-1: on the inset map");
  t.softkey("PFD", 3); A(label() === "TRFC-2", "TRFC-2: the Traffic Map in the inset");
  t.softkey("PFD", 3); A(label() === "TRAFFIC", "and off again");
  const meet = (nm, up) => { S.pfd.inset = false; S.pfd.insetLayers.TRAFFIC = false; S.trafficTa = 0;
    t.setState({ lat: 41, lon: -74, hdg: 360, trk: 360, gs: 110, alt: 3000, vs: 0 });
    S.traffic = [{ lat: 41 + nm / 60, lon: -74, alt: S.altTrue + up, trk: 180, gs: 110, vs: 0 }]; run(1.2); return S.trafficTa; };
  A(meet(3, 0) === 0, "49 seconds away: no advisory");
  A(meet(1, 900) === 0, "18 seconds away but 900 ft above: no advisory");
  A(!S.pfd.inset, "the inset stays off");
  A(meet(1, 300) === 1, "18 seconds away and 300 ft above: traffic advisory");
  A(S.pfd.inset && S.pfd.insetLayers.TRAFFIC === 1, "the inset comes up with the traffic");
  const flag = () => { drawn.length = 0; t.drawPFD(ctx); return drawn.some(([k, col, x, y, w]) => k === "fillRect" && col === "#FFFF00" && x === 248 && y === 34 && w === 76); };
  run(6); A(flag(), "TRAFFIC beside the airspeed");
  S.mfd.trafficMode = "STANDBY"; run(1.2); A(S.trafficTa === 0 && !flag(), "nothing in standby");
}

// Lightning [guide p. 367-370, Table 5-3, 6-13].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, t.fillStyle, ...args]); }) });
  const l = createG1000(), S = l.state, L = S.pfd.insetLayers;
  const strikes = () => { drawn.length = 0; l.drawPFD(ctx); return drawn.some(([k, col, x, y, w, h]) => k === "fillRect" && col === "#FFFF00" && h === 2 && (w === 12 || w === 6) && x > 0 && x < 231 && y > 435 && y < 655); }; // a cross
  S.pfd.insetRangeIdx = 20; S.pfd.windMode = 0; // 100 NM
  A(!strikes(), "Stormscope off: no strikes");
  l.softkey("PFD", 1); l.softkey("PFD", 6); A(L.STRMSCP && strikes(), "Stormscope strikes on the inset");
  S.pfd.insetRangeIdx = 16; A(!strikes(), "not at 20 NM"); S.pfd.insetRangeIdx = 20;
  S.declutterLevel = 3; A(!strikes(), "gone at DCLTR-3"); S.declutterLevel = 1;
  l.softkey("PFD", 8); A(L["XM LTNG"] && !L.STRMSCP, "data link lightning takes the place of the Stormscope");
  l.softkey("PFD", 6); A(!L["XM LTNG"] && L.STRMSCP, "and the other way round");
}

// A mile east is as long on the map as a mile north, at any latitude.
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, t.strokeStyle, ...args]); }) });
  const leg = (lat, dLat, dLon) => { // the active leg's length on the MFD, 5 NM long
    const x = createG1000(), cos = Math.cos(lat * Math.PI / 180);
    x.setState({ lat, lon: -100, hdg: 0, trk: 0 });
    x.setFlightPlan([{ id: "FROM", lat, lon: -100 }, { id: "TO", lat: lat + dLat / 60, lon: -100 + dLon / 60 / cos }]);
    drawn.length = 0; x.drawMFD(ctx);
    const i = drawn.findIndex(([k, col, , y], n) => k === "moveTo" && col === "#FF00FF" && y > 60 && drawn[n + 1][0] === "lineTo");
    return Math.round(Math.hypot(drawn[i + 1][2] - drawn[i][2], drawn[i + 1][3] - drawn[i][3]));
  };
  for (const lat of [25, 41, 61]) A(leg(lat, 5, 0) > 100 && Math.abs(leg(lat, 5, 0) - leg(lat, 0, 5)) <= 1, "latitude " + lat + ": 5 NM is " + leg(lat, 5, 0) + " pixels north, " + leg(lat, 0, 5) + " east");
}

// PFD Inset Map: square, its range the distance from top to bottom [guide p. 142, Fig 2-34].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, t.strokeStyle, t.fillStyle, ...args]); }) });
  const m = createG1000(), S = m.state, cos = Math.cos(41 * Math.PI / 180);
  m.setFlightPlan([{ id: "SOUTH", lat: 40.95, lon: -74 }, { id: "NORTH", lat: 41.05, lon: -74 }, { id: "EAST", lat: 41.05, lon: -74 + 0.05 / cos }]);
  m.setState({ lat: 41, lon: -74, hdg: 90, trk: 90 }); S.mfd.orient = "N-UP"; // the geometry below, then track up
  const leg = (col, last) => { drawn.length = 0; m.drawPFD(ctx);
    const i = drawn[last ? "findLastIndex" : "findIndex"](([k, stroke, , x, y], n) => k === "moveTo" && stroke === col && x < 235 && y > 430 && drawn[n + 1][0] === "lineTo" && drawn[n + 2][0] === "stroke" && x > 11);
    return i < 0 ? "none" : [...drawn[i].slice(3), ...drawn[i + 1].slice(3)].map(Math.round).join(); };
  const box = (x, y, w, h) => drawn.some(d => d[0] === "strokeRect" && d.slice(3).join() === [x + .5, y + .5, w - 1, h - 1].join());
  A(leg("#FF00FF") === "121,611,121,493", "10 NM is the height of the inset, the airplane in the middle: " + leg("#FF00FF"));
  A(box(10, 434, 222, 222), "the inset is square, above the OAT");
  A(leg("#FFFFFF", true) === "135,479,187,479", "the leg after the active one is white, from the turn on: " + leg("#FFFFFF", true));
  S.pfd.insetRangeIdx = 17; // 30 NM
  A(leg("#FF00FF") === "121,567,121,528", "30 NM: a third of that");
  S.pfd.insetRangeIdx = 14; S.mfd.orient = "TRK-UP";
  A(leg("#FF00FF") === "185,596,70,570", "turned as the Navigation Map is, 090 magnetic up [guide p. 141]: " + leg("#FF00FF"));
  S.mfd.panX = 50; S.pfd.insetPanY = 10;
  A(leg("#FF00FF") === "185,606,70,580", "moved by its own joystick, not by the MFD's: " + leg("#FF00FF"));
  A(drawn.some(([k, , , x, y, w]) => k === "strokeRect" && x === 86.5 && y === 662.5 && w === 86), "the ISA box, beside the OAT; the declutter level is in the softkey only [guide Fig 2-30, p. 156]");
}

// A replayed flight: what the host measured is shown, the rest is still worked out.
{
  let quads = [], tri = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => {
    if (k === "beginPath") tri = [];
    if (k === "moveTo" || k === "lineTo") tri.push(args);
    if (k === "fillRect") quads.push([t.fillStyle, ...args].join());
    if (k === "fill") quads.push([t.fillStyle, ...tri.flat().map(v => Math.round(v * 10) / 10)].join());
    if (k === "translate" || k === "rotate") quads.push([k, ...args].join());
  }) });
  const x = createG1000({ aircraft: "172S", flightPlan: ["KCDW", "KMMU"], state: { cdiSource: "GPS" } });
  const clock = { zone: "UTC", hms: "17:42:00" }; // or the second could change between two pictures
  const pfd = (measured) => { x.setState({ measured: { clock, ...measured } }); quads = []; x.drawPFD(ctx); return quads.join(";"); };
  const plain = pfd({});
  for (const [field, one, other] of [["cdi", 0.5, null], ["toFrom", "FROM", ""], ["to", { dis: 4.1, brg: 223 }, { dis: 4.2, brg: 223 }],
    ["vertical", { kind: "GS", dev: 0.5 }, { kind: "V", dev: 0.5 }], ["clock", { zone: "UTC", hms: "17:42:01" }, { zone: "UTC", hms: "17:42:02" }], ["iasTrend", 2, -2]]) {
    const [p, q] = [one, other].map(v => pfd({ [field]: v }));
    A(p !== q && pfd({ [field]: one }) === p, "measured: " + field + " is shown");
  }
  const was = x.state.afcs.fd; x.state.afcs.fd = true;
  A(pfd({ fd: { pitchCmd: 5, rollCmd: 0 } }) !== pfd({ fd: { pitchCmd: 0, rollCmd: 0 } }), "measured: the command bars");
  x.state.afcs.fd = was;
  A(pfd({ vertical: null }) === pfd({ vertical: null }) && !pfd({ vertical: null }).includes("680,120,23,217"), "measured: no vertical scale with null");
  A(pfd({ vertical: { kind: "GP", dev: 0 } }).includes("680,120,23,217"), "measured: a vertical scale without an approach loaded");
  A(pfd({}) === plain, "measured: a field left out is worked out again");
  x.setState({ measured: undefined }); x.drawPFD(ctx);
  x.setAircraft("DA40"); x.state.mfd.eis = "LEAN";
  const mfd = (engine) => { x.setState({ engine }); quads = []; x.drawMFD(ctx); return quads.join(";"); };
  A(mfd({ chts: [300, 310, 320, 330] }) !== mfd({ chts: [330, 310, 320, 300] }), "each cylinder's own temperature");
  const w = x.waypoint("KMMU"); w.lat = 0;
  A(x.waypoint("KMMU").lat > 40 && x.waypoint("NOWHERE") === null, "waypoint gives a copy, or null");
}

// The crosstrack error shows only with the CDI past full scale [guide Fig 2-19].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, ...args]); }) });
  const x = createG1000();
  x.setFlightPlan([{ id: "SOUTH", lat: 39.5, lon: -74 }, { id: "NORTH", lat: 41.5, lon: -74 }]); // enroute: more than 31 NM from both ends
  const box = nm => { // nm right of the leg
    x.setState({ lat: 40.5, lon: -74 + nm / 60 / Math.cos(40.5 * Math.PI / 180), hdg: 0, trk: 0, crs: 0, phase: "ENR", cdiSource: "GPS" });
    x.state.setup.cdiSel = "AUTO";
    drawn.length = 0; x.drawPFD(ctx);
    return drawn.some(([k, bx, by, w, h]) => k === "fillRect" && bx === 407 && w === 99 && h === 22);
  };
  A(!box(0) && !box(1.9), "no XTK with the CDI on the scale");
  A(box(2.1), "XTK with the CDI past two dots");
}

// Three digits on headings, courses and bearings [DA42NG guide 190-00962-04 p. 239, "hdg 008°"].
{
  const x = createG1000();
  x.setFlightPlan([{ id: "SOUTH", lat: 40, lon: -74 }, { id: "NORTH", lat: 41, lon: -74 }]);
  x.setState({ lat: 40.5, lon: -74, hdg: 9, trk: 9, crs: 9, hdgBug: 90, cdiSource: "VOR1" });
  const wide = bug => { const ink = []; const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { if (k === "fillRect" && t.fillStyle === "#00FFFF" && args[0] > 300 && args[0] < 358 && args[1] > 376 && args[1] < 394) ink.push(args[0]); }) });
    x.setState({ hdgBug: bug }); x.drawPFD(ctx); return Math.max(...ink) - Math.min(...ink); };
  A(Math.abs(wide(9) - wide(180)) < 4 && Math.abs(wide(90) - wide(180)) < 4, "heading bug 9 and 90 are as wide as 180");
}

// Navigation status box [guide p. 138-139]: the leg is centred in its field.
{
  const ink = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { if (k === "fillRect" && t.fillStyle === "#FF00FF") ink.push(args); }) });
  const s = createG1000(), leg = () => { ink.length = 0; s.step(0.05); s.drawPFD(ctx); const r = ink.filter(([x, y, w, h]) => x > 263 && x + w < 542 && y >= 0 && y + h < 28); return r.length ? [Math.min(...r.map(q => q[0])), Math.max(...r.map(q => q[0] + q[2]))] : null; };
  s.setFlightPlan(["KCDW", "SBJ"]);
  const [l, r] = leg(); A(r - l > 90 && Math.abs((l + r) / 2 - 403) < 4, "leg KCDW to SBJ, centred: " + [l, r]);
  s.state.directTo = "SBJ"; const [dl, dr] = leg(); A(dr - dl < r - l && dl > l + 20, "Direct-To: only where to");
}

A(a.softkeyLabels("PFD").length === 12 && a.softkeyLabels("MFD").length === 12, "softkey labels");
// Roll pointers and slip bar are plain white [guide Fig 2-4].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, t.fillStyle, ...args]); }) });
  const x = createG1000();
  let outlined = 0, path = [];
  const pen = new Proxy(ctx2d(), { get: (t, k) => k in t ? t[k] : (...args) => {
    if (k === "beginPath") path = []; if (k === "moveTo") path.push(args.join());
    if (k === "stroke" && path[0]?.startsWith("460,40.4")) outlined++; if (k === "fill" && path[0]?.startsWith("460,40.4")) drawn.push(t.fillStyle); } });
  x.drawPFD(pen);
  A(drawn.join() === "#FFFFFF" && !outlined, "roll pointer: white, no outline");
}

// The last digits have a taller window than the rest [guide Fig 2-1, 2-3],
// and the altitude tape a tick every 20 ft [guide p. 53].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, ...args]); }) });
  const t = createG1000(); t.setState({ alt: 5000, ias: 115 }); t.drawPFD(ctx);
  const corner = (x, y) => drawn.some(([k, px, py]) => k === "lineTo" && px === x && py === y);
  A(corner(771, 195) && corner(804, 262), "altimeter window: taller for the last two digits");
  drawn.length = 0; t.setState({ alt: 12340 }); t.drawPFD(ctx);
  const dots = drawn.filter(([k, x, y, w, h]) => k === "fillRect" && w === 1 && h === 1 && x > 720 && x < 803 && y > 280 && y < 397).map(([, x, y]) => Math.round(x) + "," + Math.round(y));
  A(dots.length > 100 && new Set(dots).size === dots.length, "altitude tape: labels above 10,000 ft do not overlap");
  A(corner(205, 195) && corner(227, 262), "airspeed window: taller for the last digit");
}

a.softkey("MFD", 2); a.key("FPL"); a.key("FPL");
a.knob("HDG", 5); A(a.state.hdgBug === 365 % 360 || a.state.hdgBug === 5, "knob HDG steps bug");
a.knob("BARO", -2); A(Math.abs(a.state.baro - 29.90) < 1e-9, "knob BARO steps 0.01");
a.afcs("FD"); a.step(1 / 40);
A(true, "softkey/key/afcs/step do not throw");

// No demo pilot in step(): a fresh instance is plain (AP off, no
// approach loaded), and hand-flown the bugs steer nothing.
{
  const g = createG1000(), s = g.state;
  A(!s.afcs.ap && !s.directTo && s.demoMode === undefined, "fresh instance: AP off, no demo mode");
  g.setState({ hdgBug: 90, altBug: 4000, throttle: 0.55, trimIas: 105 });
  const h0 = s.hdg;
  for (let i = 0; i < 40 * 30; i++) g.step(1 / 40);
  A(Math.abs(((s.hdg - h0 + 540) % 360) - 180) < 3 && s.alt < 2900,
    "step() hand-flown: bugs steer nothing, hdg " + s.hdg.toFixed(0) + " alt " + Math.round(s.alt));
  g.destroy();
}

// One Frequency Transfer Arrow per side, on the row of the tuning box [guide p101].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, t.fillStyle, ...args]); }) });
  const x = createG1000();
  const rows = tune => { Object.assign(x.state, { tuneNav: "NAV" + tune, tuneCom: "COM" + tune }); drawn.length = 0; x.drawPFD(ctx);
    return [121, 861].map(left => drawn.filter(([k, col, bx, , w]) => k === "fillRect" && col === "#00FFFF" && bx === left && w === 14).map(d => d[3]).join()).join("/"); };
  A(rows(1) === "15/15" && rows(2) === "39/39", "transfer arrow beside the tuning box only");
}

// Inconsolata is the default face; noto remains available, same layout.
{
  const pixels = font => {
    let lit = 0; const boxes = [];
    const fillRect = (x, y, w, h) => { if (w === 1 && h === 1) lit++; else boxes.push([x, y, w, h].map(v => Math.round(v * 10)).join()); };
    const ctx = new Proxy(ctx2d(), { get: (t, k) => (k === "fillRect" ? fillRect : k in t ? t[k] : () => {}) });
    createG1000(font && { font }).drawPFD(ctx);
    return { lit, boxes: boxes.join(" ") };
  };
  // Freeze the clock: the PFD system-time box shows seconds, so lit-pixel
  // counts otherwise differ when a second ticks between the two draws.
  const RealDate = Date, frozen = RealDate.UTC(2026, 11, 28, 12, 0, 0);
  globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [frozen])); } static now() { return frozen; } };
  let plain, noto, other;
  try { plain = pixels(); noto = pixels("noto"); other = pixels("inconsolata"); }
  finally { globalThis.Date = RealDate; }
  A(plain.lit === other.lit, "default font is inconsolata");
  A(noto.lit > 1000 && noto.lit !== plain.lit, "font option changes the letters (" + plain.lit + " -> " + noto.lit + " pixels)");
  A(noto.boxes === plain.boxes, "font option moves no box");
  let error; try { createG1000({ font: "arial" }); } catch (e) { error = e; }
  A(error instanceof TypeError, "unknown font is refused");
}

// PFD windows [guide Fig 2-5, 4-8, 4-29, 5-52, 5-57]: each opens in the same corner, with its
// title over a rule inside the frame and black text where the cursor is.
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, t.fillStyle, ...args]); }) });
  const x = createG1000(), draw = () => { drawn.length = 0; x.drawPFD(ctx); };
  const fill = (col, f) => drawn.some(([k, c, ...at]) => k === "fillRect" && c === col && f(...at));
  const inWin = (bx, by) => bx >= 708 && bx < 1014 && by >= 434 && by < 655;
  const cursor = () => fill("#00FFFF", (bx, by, w, h) => inWin(bx, by) && h === 19) && fill("#000000", (bx, by, w, h) => inWin(bx, by) && h === 1);
  x.setFlightPlan(["KCDW", "DOWDY", "KTEB"]);
  for (const [name, open, top] of [["REFERENCES", () => x.softkey("PFD", 9), 460], ["NEAREST AIRPORTS", () => x.softkey("PFD", 10), 434],
    ["DME TUNING", () => x.softkey("PFD", 6), 434], ["FLIGHT PLAN", () => x.key("PFD", "FPL"), 434],
    ["PROCEDURES", () => x.key("PFD", "PROC"), 434], ["DIRECT TO", () => x.key("PFD", "D→"), 434]]) {
    open(); draw();
    A(fill("#000000", (...at) => at.join() === [708, top, 306, 655 - top].join()) && fill("#FFFFFF", (bx, by, w) => by === top + 18 && w === 300) && cursor() === (name !== "NEAREST AIRPORTS"), name + " window"); // its cursor waits for the FMS push [guide p. 172]
  }
}

// Softkeys: selected black on gray, not selected white, gray letters only for
// a function that is not available [guide p. 17, 515].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, ...args, t.fillStyle]); }) });
  const k = createG1000();
  const NAME = { "#C0C0C0": "selected", "#707070": "dim", "#FFFFFF": "white" };
  const look = (unit, i) => { drawn.length = 0; k["draw" + unit](ctx);
    const seen = new Set(drawn.filter(([f, x, y]) => f === "fillRect" && x > 2 + 85 * i && x < 86 + 85 * i && y >= 742).map(r => NAME[String(r[5]).toUpperCase()]));
    return seen.has("selected") ? "selected" : seen.has("dim") ? "dim" : seen.has("white") ? "white" : "none"; };
  const row = (unit, soft) => { k.state[unit === "PFD" ? "pfdSoft" : "mfdSoft"] = soft; return k.softkeyLabels(unit).map((lb, i) => lb && lb + " " + look(unit, i)).filter(Boolean).join(", "); };
  k.state.alerts = []; k.state.alertMsg = ""; k.state.pfd.windMode = 1;
  A(row("PFD", 6) === "OPTN 1 selected, OPTN 2 white, OPTN 3 white, OFF white, BACK white, ALERTS white", "WIND: " + row("PFD", 6));
  A(!/dim/.test([1, 2, 3, 5, 7, 8].map(n => row("PFD", n)).join()), "no other PFD page has a dim key");
  k.setState({ cdiSource: "VOR1" });
  A(/OBS dim/.test(row("PFD", 0)), "OBS is not available on VOR: dim");
  k.setState({ cdiSource: "GPS" });
  A(!/dim/.test(row("PFD", 0)), "top level with GPS: none dim, " + row("PFD", 0));
  A(row("MFD", 1).match(/[A-Z ]+ dim/g).join() === " LEGEND dim", "MFD map layers off: white, but the legend needs one, " + row("MFD", 1));
}

// On a high-density screen a created canvas gets the pixels it takes up there,
// up to 3 times the display's 1024 by 768. A host's own canvas is left alone.
{
  const cv = document.createElement("canvas"), make = document.createElement, g = createG1000();
  Object.assign(cv, { width: 1024, height: 768, getBoundingClientRect: () => ({ width: 800 }) });
  const ctx = ctx2d(); ctx.canvas = cv; cv.getContext = () => ctx;
  document.createElement = t => t === "canvas" ? cv : make.call(document, t);
  const size = dpr => { globalThis.window = { devicePixelRatio: dpr }; g.render(); return cv.width + "x" + cv.height; };
  g.mountPFD(new El("div")); document.createElement = make;
  A(size(1) === "1024x768" && size(2) === "2048x1536" && size(5) === "3072x2304", "the canvas follows the screen's density");
  delete globalThis.window;
}

// Airplanes: the built-in ones, or your own.
{
  const g = createG1000(), throws = fn => { try { fn(); return null; } catch (e) { return e instanceof TypeError ? e.message : "wrong error " + e; } };
  const mine = { ...g.aircraft("172S"), id: "172R" };
  mine.speeds = { vr: 55, vx: 60, vy: 79, vglide: 65 };
  A(g.setAircraft(mine) === true && g.state.aircraft === "172R" && g.state.refs.vy === 79, "setAircraft takes your own airplane");
  g.mountPFD(new El("div")); g.mountMFD(new El("div"));
  for (const page of ["ENGINE", "LEAN", "SYSTEM"]) { g.state.mfd.eis = page; g.render(); }
  g.step(1 / 40);
  A(createG1000({ aircraft: mine }).state.aircraft === "172R", "createG1000 takes your own airplane");
  A(b.setAircraft("172R") === false && b.aircraft("172R") === null, "your airplane stays in its instance");
  g.aircraft("172S").speeds.vy = 1;
  A(g.aircraft("172S").speeds.vy === 74, "aircraft() hands out a copy");
  const without = key => { const c = g.aircraft("172S"); delete c[key]; return { ...c, id: "X" }; };
  for (const key of ["speeds", "asi", "cylinders", "fuel", "gauges", "eis", "performance"])
    A(throws(() => g.setAircraft(without(key)))?.includes(key), "refused without " + key + ": " + throws(() => g.setAircraft(without(key))));
  A(throws(() => g.setAircraft({ ...mine, id: "" })) !== null, "refused without an id");
  A(throws(() => g.setAircraft({ ...mine, eis: { ENGINE: [["man", 6]] } }))?.includes("called man"), "refused when a page shows a gauge that is not described");
  A(throws(() => g.setAircraft({ ...mine, gauges: { ...mine.gauges, rpm: { ...mine.gauges.rpm, kind: "spinner" } } }))?.includes("spinner"), "refused with a kind of gauge there is none of");
  A(throws(() => g.setAircraft({ ...mine, gauges: { ...mine.gauges, rpm: { ...mine.gauges.rpm, scale: undefined } } }))?.includes("gauges.rpm"), "refused without a scale");
  A(throws(() => g.setAircraft({ ...mine, performance: { ...mine.performance, power: [[0.5, 100, 2300, 8]] } }))?.includes("performance"), "refused when the power table does not run from 0 to 1");
  const gauge = x => ({ ...mine, gauges: { ...mine.gauges, x }, eis: { ENGINE: [["x", 91]] } }), two = { kind: "slide", label: "LOAD %", values: ["load1", "load2"], every: 20, scale: [0, 100], bands: [] };
  A(throws(() => g.setAircraft(gauge({ ...two, values: ["load1"] })))?.includes("two values"), "refused with one engine on a gauge for two");
  A(throws(() => g.setAircraft(gauge({ ...two, every: 0 })))?.includes("every"), "refused with marks no distance apart");
  A(g.state.aircraft === "172R", "a refused airplane changes nothing");
}

// Wing flaps through setState: selector snaps to the type's detents,
// surfaces travel in step(), flapPos starts configured, and a bad
// flaps config is refused like any other bad airplane data.
{
  const g = createG1000({ aircraft: "DA40" }), s = g.state;
  A(g.aircraft("DA40").flaps.positions.map(q => q.label).join() === "UP,T/O,LDG",
    "DA40 flap config in the copy aircraft() hands out");
  g.setState({ flaps: 38 });
  A(s.flaps === 42 && s.flapPos === 0, "setState flaps snaps to LDG, surfaces still up");
  for (let i = 0; i < 40; i++) g.step(1 / 40);
  A(s.flapPos > 0 && s.flapPos < 42, "flaps travelling after 1 s: " + s.flapPos.toFixed(0) + " deg");
  for (let i = 0; i < 40 * 10; i++) g.step(1 / 40);
  A(Math.abs(s.flapPos - 42) < 0.01, "flaps arrive at LDG");
  const h = createG1000({ aircraft: "172S", state: { flaps: 30, flapPos: 30 } });
  A(h.state.flaps === 30 && h.state.flapPos === 30, "options.state starts configured full flap");
  h.setState({ flapPos: 99 });
  A(h.state.flapPos === 30, "flapPos clamped to full travel");
  const bad = { ...g.aircraft("172S"), id: "BADFLAP" };
  bad.flaps = { kind: "cessna", transit: 6, drag: 0.05, liftFpm: 85,
    positions: [{ deg: 10, label: "10", vfe: 110, stall: 44 }] };
  let msg = ""; try { g.setAircraft(bad); } catch (e) { msg = e.message; }
  A(/flaps\.positions/.test(msg), "refused with flap positions not from 0: " + msg);
  const noFlaps = { ...g.aircraft("172S"), id: "NOFLAP" }; delete noFlaps.flaps;
  A(g.setAircraft(noFlaps) === true, "an airplane without flaps config is accepted (clean model)");
  g.setState({ flaps: 30 }); for (let i = 0; i < 80; i++) g.step(1 / 40);
  A(g.state.flapPos === 0, "no flap control: surfaces stay up");
}

// Engine gauges: a new airplane is only data, down to the reading it shows.
{
  const g = createG1000(), turbo = { ...g.aircraft("182T"), id: "T182T" };
  turbo.gauges = { ...turbo.gauges, tit: { kind: "bar", label: "TIT", value: "tit", scale: [1000, 1800], bands: [[1000, 1675, "green"], [1675, 1800, "red"]], ticks: 7 } };
  turbo.eis = { ENGINE: [["rpm", 6], ["tit", 200]] };
  g.setAircraft(turbo);
  const calls = []; let bad = 0;
  const ctx = new Proxy(ctx2d(), { get: (t, k) => typeof t[k] !== "function" || k === "measureText" || k.startsWith("create") ? t[k]
    : (...args) => { calls.push([k, ...args]); if (args.some(v => typeof v === "number" && !Number.isFinite(v))) bad++; } });
  // The bar's pointer stands on its line, y 200.
  const tip = () => { calls.length = 0; g.drawMFD(ctx); return calls.filter(([k, , y]) => k === "moveTo" && y === 199).map(([, x]) => x); };
  const without = tip();
  A(bad === 0, "a gauge without its reading draws no pointer to nowhere");
  g.state.engine.tit = 1400;
  const pointer = tip().filter(x => !without.includes(x));
  A(pointer.join() === "74", "the new gauge points at its reading, x=" + pointer);
  // Four cylinders: the pointer is on the hottest [guide], and a tank that
  // holds more than its scale shows reads where the color ends.
  g.state.engine.tit = [1100, 1600, 1200, 1300];
  A(tip().filter(x => !without.includes(x)).join() === "105", "with a reading for each cylinder, it points at the hottest");
  turbo.eis = { ENGINE: [["fuel", 300]] }; g.setAircraft(turbo); g.state.engine.fuelL = g.state.engine.fuelR = 43;
  calls.length = 0; g.drawMFD(ctx);
  A(calls.filter(([k, x, y]) => k === "moveTo" && y === 300.5 && x === Math.round(10 + 127 * 35 / 40)).length === 2, "a full tank reads 35 on a 182T, short of F at 40 [guide p. 85, Fig 3-5]");
}

// Core entry: no bundled data, host waypoints still work.
const core = await import("../dist/core.js");
const c = core.createG1000();
c.setFlightPlan([{ id: "HOME", lat: 51.47, lon: -0.45 }, { id: "AWAY", lat: 51.15, lon: -0.18 }]);
c.setState({ lat: 51.4, lon: -0.4, alt: 2000, hdg: 90, trk: 90, ias: 100 });
c.mountPFD(new El("div")); c.mountMFD(new El("div")); c.render();
A(true, "core entry renders outside bundled data region");
// STD BARO [guide p. 54].
{
  const b = createG1000();
  b.knob("BARO", 5); A(!b.state.baroStd, "barometric setting: 29.97");
  b.softkey("PFD", 3); b.softkey("PFD", b.softkeyLabels("PFD").indexOf("STD BARO")); A(b.state.baroStd && b.state.baro === 29.92, "STD BARO softkey");
  b.knob("BARO", 1); A(!b.state.baroStd, "the knob leaves STD BARO");
}

// No active waypoint: dashes for the DTK, not a course.
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, t.fillStyle, ...args]); }) });
  const x = createG1000();
  const value = () => { drawn.length = 0; x.drawPFD(ctx); // rows of magenta ink in the box
    return new Set(drawn.filter(([k, col, bx, by]) => k === "fillRect" && col === "#FF00FF" && bx > 595 && bx < 643 && by > 371 && by < 398).map(d => d[3])).size; };
  x.setFlightPlan(["KCDW", "KTEB"]); const digits = value();
  x.setFlightPlan([]); const dashes = value();
  A(digits > 5 && dashes > 0 && dashes <= 3, "DTK digits with a waypoint, dashes without (" + digits + "/" + dashes + " rows)");
}


// Airspace messages [guide p. 188-190, Table 5-6].
{
  const r = createG1000(), S = r.state, says = (patch, setup = {}) => { Object.assign(S.setup, setup); r.setState(patch); for (let i = 0; i < 12; i++) r.step(0.1); return S.alerts.join("|"); };
  const cdw = { lat: 40.8752, lon: -74.2814, alt: 2000, gs: 100, hdg: 180, trk: 180, vs: 0 };
  A(says(cdw) === "" && S.setup.clsD === "OFF", "airspace alerts are off by default");
  A(says(cdw, { clsD: "ON" }).startsWith("INSIDE ARSPC") && S.alertsNew, "inside class D");
  A(S.pfdPanel !== "ALERTS", "the window waits for the softkey");
  r.softkey("PFD", 11); A(S.pfdPanel === "ALERTS" && !S.alertsNew, "ALERTS opens it and acknowledges");
  A(!says({ ...cdw, alt: 9000 }).includes("INSIDE"), "above it: not inside");
  A(says({ ...cdw, lat: 41.1, hdg: 193, trk: 193 }).includes("ARSPC AHEAD"), "13 NM north, flying to it: ahead"); // 193 magnetic = south
  A(says({ ...cdw, lat: 41.1, hdg: 13, trk: 13 }) === "", "flying away: nothing");
  r.fail("gps1", true); A(S.alertsNew && S.alerts.some(m => m.startsWith("GPS1 FAIL")), "a failure flashes the softkey too"); r.fail("gps1", false);
}

// Vertical deviation: above the path the diamond sits below the middle of
// the scale (y 228.5), "like a glideslope needle" [guide p. 56].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, ...args]); }) });
  const ils = createG1000();
  ils.setFlightPlan([{ id: "FAFIX", lat: 40, lon: -74 }, { id: "RWYXX", lat: 40.08, lon: -74, elev: 0 }]);
  Object.assign(ils.state.proc, { active: true, loaded: { APR: { name: "ILS RWY 36", faf: "FAFIX", mapIdx: 1, missed: [] } } });
  ils.state.nav[0].a = 110.3;
  const path = 50 + 60 * 0.08 * 6076 * Math.tan(3 * Math.PI / 180);
  const diamondAt = alt => {
    ils.setState({ lat: 40, lon: -74, alt, hdg: 0, trk: 0, crs: 0, cdiSource: "VOR1" });
    drawn.length = 0; ils.drawPFD(ctx);
    const d = drawn.find(([k, , , , w, h]) => k === "drawImage" && w === 17.25 && h === 21.7);
    return d[3] + d[5] / 2;
  };
  A(diamondAt(path + 250) > 228.5, "above the glideslope the diamond is below centre");
  A(diamondAt(path - 250) < 228.5, "below the glideslope the diamond is above centre");
}

// Charts entry is opt-in and registers.
const charts = await import("../dist/charts.js");
// Charts from a host one at a time: asked for while drawing, blank until there, said when it can't be, and asked for again.
{
  const h = createG1000(), asked = [], drawn = []; let answer = null;
  const ids = h.registerCharts({ CHARTS: { KTEB: [{ tab: "INFO", name: "AIRPORT DIAGRAM", pdf: "AD.PDF" }, { tab: "APR", name: "ILS OR LOC RWY 19", pdf: "IL19.PDF" }] }, image: pdf => { asked.push(pdf); return answer; } });
  A(ids.join() === "KTEB" && !asked.length, "a host's charts: none is asked for before it is looked at");
  const page = () => { let said = 0; const c = ctx2d(); h.drawMFD(new Proxy(c, { get: (o, k) => k === "drawImage" ? im => drawn.push(im) : k === "fillRect" ? (x, y, w, tall) => { if (tall === 24 && w > 150) said++; } : o[k], set: (o, k, v) => { o[k] = v; return true; } })); return said; }; // the white boxes a message is in
  h.setFlightPlan(["KCDW", "KTEB"]); h.softkey("MFD", h.softkeyLabels("MFD").indexOf("SHW CHRT")); 
  A(page() === 0 && asked.at(-1) === "AD.PDF", "asked for by its file, and blank while it is on its way");
  answer = false; A(page() === 1, "one that can't be had is said to be");
  const plate = { width: 850, height: 1300 }; answer = plate; A(page() === 0 && drawn.includes(plate), "and is there as soon as the host has it");
  h.softkey("MFD", h.softkeyLabels("MFD").indexOf("APR")); page(); A(asked.at(-1) === "IL19.PDF", "APR: the approach's");
  let said = ""; try { h.registerCharts({ CHARTS: {}, image: "x" }); } catch (e) { said = e.message; } A(/image must be a function/.test(said), "a wrong image is an error"); h.destroy();
}
const apts = a.registerCharts(charts);
A(apts.includes("KCDW"), "charts register (" + apts.join(",") + ")");
a.render();
A(true, "render with charts registered");
A(await a.registerTerrain(await import("../dist/terrain.js")) === true, "terrain registers");
a.state.pfd.svt.terr = true; a.render(); a.state.pfd.svt.terr = false;
A(true, "SYN TERR without WebGL: the plain attitude");
// Terrain of a host's own, made up here: level ground, two degrees square, around the airplane and then elsewhere.
{
  const terrain = await import("../dist/terrain.js"), n = 80, flat = (north, west, ft, more) => ({ north, west, step: 2 / n, cols: n, rows: n, h: new Int16Array(n * n).fill(ft), wet: new Uint8Array(n * n), ...more });
  const x = createG1000({ aircraft: "172S" }), s = x.state, fly = () => { for (let i = 0; i < 30; i++) x.step(0.05); x.drawPFD(ctx2d()); x.drawMFD(ctx2d()); return s.terAlert; };
  const vis = g => { g.state.pfdSoft = 0; const l = []; for (const page of [null, "PFD"]) { if (page) g.softkey("PFD", g.softkeyLabels("PFD").indexOf(page)); l.push(...g.softkeyLabels("PFD")); } g.softkey("PFD", g.softkeyLabels("PFD").indexOf("BACK")); return l.includes("SYN VIS"); };
  A(!vis(x) && !fly(), "a page that gives no terrain has no SYN VIS on the 172S, as before");
  x.setFlightPlan([]); x.setState({ lat: 39.5, lon: -105.2, alt: 9500, gs: 120, trk: 90, hdg: 90, vs: 0, magvar: 8 });
  x.setTerrain(null); A(!fly() && s.mfd.terPop !== true, "null: drawn while it is on its way, no alert");
  x.setTerrain(flat(40, -106, 9000)); A(vis(x) && fly() && s.terAlert.kind === "TERRAIN", "SYN VIS, and a terrain alert 500 ft over ground of 9,000 ft");
  x.setTerrain(null); A(fly(), "null again: what there is stays while the airplane is over it");
  x.setTerrain(flat(40, -106, 100)); A(!fly(), "no alert over the low ground that takes its place");
  x.setState({ lat: 30.5, lon: -95, alt: 9500, altTrue: 9500 }); A(!fly(), "none where the terrain has ended");
  x.setTerrain(flat(31, -96, 9000)); A(fly(), "and one again over the next region");
  x.setState({ lat: 39.5, lon: -105.2, alt: 9500, altTrue: 9500 }); x.setTerrain(null); A(!fly(), "null somewhere else: the alert goes with the last region");
  x.addWaypoints([{ id: "KAAA", kind: "APT", lat: 39.5, lon: -105.2, elev: 9000 }]); x.setState({ lat: 39.5, lon: -105.25, alt: 9150, altTrue: 9150, gs: 90, vs: 0 });
  x.setTerrain(flat(40, -106, 9000)); const without = !!fly(); x.setState({ lat: 39.5, lon: -105.202, alt: 9100, altTrue: 9100 });
  x.setTerrain(flat(40, -106, 9000, { runways: { KAAA: [["09", 39.5, -105.21, 9000, "27", 39.5, -105.18, 9000, 100]] } })); A(without && !fly(), "none over a runway of the host's");
  const said = d => { try { x.setTerrain(d); return ""; } catch (e) { return e instanceof TypeError ? e.message : "?"; } }, ok = flat(40, -106, 100);
  A(/each cell/.test(said({ ...ok, h: new Int16Array(3) })) && /each cell/.test(said({ ...ok, wet: new Uint8Array(3) })) && /Int16Array/.test(said({ ...ok, h: [...ok.h] })) && /^setTerrain: wide/.test(said({ ...ok, wide: { ...ok, rows: 2 } })), "arrays of the wrong size or kind are refused");
  const low = async g => { const known = await g.registerTerrain(terrain); g.setState({ lat: 41, lon: -74.4, alt: 700, altTrue: 700, gs: 120, trk: 0, hdg: 0, vs: 0, terInh: false }); for (let i = 0; i < 30; i++) g.step(0.05); return known && !!g.state.terAlert; };
  A(await low(createG1000({ aircraft: "172S" })) && !(await low(x)), "the host's stays if the module comes after"); x.destroy();
  const y = createG1000({ aircraft: "172S" }), coming = y.registerTerrain(terrain); y.setTerrain(flat(41.5, -75, 9000)); await coming;
  y.setState({ lat: 40.9, lon: -74.3, alt: 9500, gs: 120, vs: 0 }); for (let i = 0; i < 30; i++) y.step(0.05); A(y.state.terAlert, "or while the module is unpacked"); y.destroy();
}
// No signal: no deviation bar or TO/FROM; NO DATA in the bearing windows [guide p57-62].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, t.fillStyle, ...args]); }) });
  const x = createG1000();
  const images = (sx, sy, sw, sh) => drawn.filter(([k, , , ...at]) => k === "drawImage" && [sx, sy, sw, sh].every((v, i) => Math.abs(at[i] - v * 2) < 1e-6)).length;
  const draw = patch => { x.setState(patch); drawn.length = 0; x.drawPFD(ctx);
    return { bar: images(0, 153.6, 64, 204.8), windows: images(99.84, 65.28, 156.16, 62.72), pointers: images(0, 419.84, 64, 92.16),
      yellow: drawn.filter(([k, col, bx, by, w, h]) => k === "fillRect" && col === "#FFFF00" && h > 15 && w > 20 && by > 28 && by < 56).length }; };
  x.setFlightPlan(["KCDW", "KTEB"]);
  let d = draw({ cdiSource: "VOR1", brgSrc: ["NAV1", "GPS"] });
  A(d.bar === 1 && d.windows === 2 && d.pointers === 2, "VOR received: deviation bar, two bearing windows");
  x.state.nav[0].a = 117.95; d = draw({});
  A(d.bar === 0 && d.windows === 2 && d.pointers === 1, "VOR not received: no bar, no NAV1 pointer, window stays");
  d = draw({ brgSrc: ["OFF", "GPS"] });
  A(d.windows === 1 && d.pointers === 1, "bearing OFF: window removed");
  // Arc HSI: a deviation box; no aircraft, bearing windows or pointers [guide p58, p60].
  const plane = () => images(2, 0, 60, 64), box = () => drawn.some(([k, , ...at]) => k === "fillRect" && at.join() === "353,660,216,25");
  d = draw({ brgSrc: ["NAV1", "GPS"] }); A(plane() === 1 && !box(), "360 HSI: aircraft, no box");
  x.state.pfd.hsiFormat = "ARC"; d = draw({});
  A(plane() === 0 && box() && d.windows === 0 && d.pointers === 0, "Arc HSI: box, no aircraft, no bearings");
  x.state.pfd.hsiFormat = "360"; d = draw({ brgSrc: ["OFF", "GPS"] });
  x.setFlightPlan([]); d = draw({ cdiSource: "GPS" });
  A(d.bar === 0 && d.windows === 1 && d.pointers === 0, "GPS without a waypoint: no bar, window stays");
  x.state.afcs.rollLost = "VOR1"; A(draw({}).yellow === 1, "lost mode on yellow");
  // OBS and SUSP: lower right of the aircraft, and XTK never covers them [guide p57, p67-68].
  const boxes = () => { drawn.length = 0; x.drawPFD(ctx);
    const at = drawn.filter(([k, col, , by, , h]) => k === "fillRect" && (col === "#404040" || col === "#202020") && by > 535 && (h === 20 || h === 22)); return at; };
  x.setFlightPlan(["KCDW", "KTEB"]); x.setState({ cdiSource: "GPS", lat: 41.2, lon: -75, obs: true });
  let [obs, xtk] = boxes(); A(obs && xtk && Math.abs(obs[2] + obs[4] / 2 - 497) < 1 && xtk[3] >= obs[3] + obs[5], "OBS shows with the CDI past full scale");
  x.state.obs = false; [obs, xtk] = boxes(); A(obs[1] === "#202020" && !xtk, "OBS off: XTK alone");
  x.state.nav[0].a = 110.3; d = draw({ brgSrc: ["NAV1", "GPS"] });
  A(d.windows === 2 && d.pointers === 1, "NAV1 on an ILS frequency: no pointer");
  draw({ brgSrc: ["OFF", "GPS"] });
  const dme = () => { drawn.length = 0; x.drawPFD(ctx); return drawn.some(([k, , px, py]) => k === "moveTo" && px === 236 && py === 534); };
  A(!dme(), "no DME window until it is asked for");
  x.softkey("PFD", 3); x.softkey("PFD", 3); A(dme() && !x.state.pfd.dmeWin?.open, "PFD, DME: the information window");
  x.softkey("PFD", 3); A(!dme(), "and off again"); x.softkey("PFD", 10);
}


// The vertical deviation scale is there only when the unit shows it [guide p. 56].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, ...args, t.fillStyle]); }) });
  const v = createG1000();
  v.setFlightPlan([{ id: "FAFIX", lat: 40, lon: -74 }, { id: "RWYXX", lat: 40.08, lon: -74, elev: 0 }]);
  const pfd = (approach, patch) => {
    v.state.proc.active = !!approach;
    v.state.proc.loaded.APR = approach && { faf: "FAFIX", mapIdx: 1, missed: [], ...approach };
    v.setState({ lat: 40, lon: -74, alt: 1500, hdg: 0, trk: 0, crs: 0, ...patch });
    drawn.length = 0; v.drawPFD(ctx);
    return {
      scale: drawn.some(([k, x, y, w, h]) => k === "fillRect" && x === 680 && y === 120 && w === 23 && h === 217),
      dots: drawn.filter(([k, x, , r]) => k === "arc" && x === 691.5 && r === 3).map(([, , y]) => y).join(),
      diamond: drawn.some(([k, , , , w, h]) => k === "drawImage" && w === 17.25 && h === 21.7),
    };
  };
  A(pfd({ name: "RNAV (GPS) RWY 36", service: "LNAV+V" }, { cdiSource: "GPS" }).dots === "141.7,185.1,271.9,315.3", "two dots above and two below");
  const at = freq => { v.state.nav[0].a = freq; };
  const is = (got, scale, diamond, msg) => A(got.scale === scale && got.diamond === diamond, msg);
  at(115.7);
  is(pfd(null, { cdiSource: "GPS" }), false, false, "GPS enroute: no vertical scale");
  is(pfd(null, { cdiSource: "VOR1" }), false, false, "VOR: no vertical scale");
  is(pfd({ name: "RNAV (GPS) RWY 36", service: "LNAV+V" }, { cdiSource: "GPS" }), true, true, "GPS approach with a glidepath: scale and diamond");
  is(pfd({ name: "VOR RWY 36", service: null }, { cdiSource: "GPS" }), false, false, "GPS approach without a glidepath: no scale");
  at(110.3);
  is(pfd({ name: "ILS RWY 36" }, { cdiSource: "VOR1" }), true, true, "ILS: scale and diamond");
  is(pfd({ name: "LOC RWY 36" }, { cdiSource: "VOR1" }), true, false, "localizer only: scale, NO GS instead of the diamond");
  A(pfd({ name: "LOC RWY 36" }, { cdiSource: "VOR1" }).dots === "141.7,315.3", "NO GS stands where the two inner dots were");
  is(pfd({ name: "ILS RWY 36" }, { cdiSource: "VOR1", hdg: 120 }), false, false, "ILS more than 107 degrees off the course: no scale");
  is(pfd({ name: "ILS RWY 36" }, { cdiSource: "GPS" }), false, false, "ILS tuned but GPS selected: no scale");
  v.state.nav[1].a = 110.3; at(115.7);
  is(pfd({ name: "LOC RWY 36" }, { cdiSource: "VOR2" }), true, false, "localizer only on NAV2: scale, NO GS");
  at(110.3);
  // The letter over the scale: its color, or none.
  const label = (approach, patch) => { pfd(approach, patch);
    return drawn.filter(([k, x, y, , , col]) => k === "fillRect" && x > 680 && x < 702 && y > 98 && y < 120 && /^#(00FF00|FF00FF)$/i.test(col)).map(r => r[5].toUpperCase()).filter((c, i, all) => all.indexOf(c) === i).join(); };
  A(label({ name: "ILS RWY 36" }, { cdiSource: "VOR1" }) === "#00FF00", "ILS: green letter over the scale");
  A(label({ name: "LOC RWY 36" }, { cdiSource: "VOR1" }) === "#00FF00", "localizer only: green letter stays over NO GS");
  A(label({ name: "RNAV (GPS) RWY 36", service: "LNAV+V" }, { cdiSource: "GPS" }) === "#FF00FF", "GPS glidepath: magenta letter");
}

// Global (CDN) build.
const win = {};
const code = fs.readFileSync(new URL("../dist/index.global.js", import.meta.url), "utf8");
new Function("window", "document", code)(win, globalThis.document);
A(typeof win.G1000Trainer?.createG1000 === "function", "global build exposes window.G1000Trainer");
const g = win.G1000Trainer.createG1000();
g.mountPFD(new El("div")); g.render();
A(true, "global build instance renders");
// Text: with Path2D each letter is one shape, kept, and covers the same pixels.
{
  const screens = (font) => { // the pixels lit by letters, and how many calls it took
    const lit = new Set(); let at = [[0, 0]], calls = 0;
    const own = { save() { at.unshift(at[0]); }, restore() { if (at.length > 1) at.shift(); },
      translate(x, y) { at[0] = [at[0][0] + x, at[0][1] + y]; },
      fillRect(x, y, w, h) { if (w === 1 && h === 1) { calls++; lit.add([x + at[0][0], y + at[0][1], own.fillStyle].join()); } },
      fill(p) { if (!(p instanceof Shape)) return; calls++;
        for (const [x, y, w] of p.runs) for (let i = 0; i < w; i++) lit.add([x + i + at[0][0], y + at[0][1], own.fillStyle].join()); } };
    const base = ctx2d(), ctx = new Proxy(base, { get: (t, k) => (k in own ? own[k] : t[k]), set(t, k, v) { t[k] = v; own[k] = v; return true; } });
    const x = createG1000({ font });
    x.drawPFD(ctx); at = [[0, 0]]; x.drawMFD(ctx);
    return { lit: [...lit].sort().join(";"), calls };
  };
  let made = 0;
  class Shape { constructor() { made++; this.runs = []; } rect(x, y, w) { this.runs.push([x, y, w]); } }
  // Freeze the clock: the UTC seconds digit at the MFD's corner
  // otherwise flips between the slow and fast draws and the pixel
  // sets differ for a reason that has nothing to do with letters.
  const RealDate = Date, frozen = RealDate.UTC(2026, 0, 1, 12, 0, 0);
  class FixedDate extends RealDate {
    constructor(...a) { super(...(a.length ? a : [frozen])); }
    static now() { return frozen; } }
  globalThis.Date = FixedDate;
  for (const font of ["inconsolata", "noto"]) {
    const slow = screens(font);
    globalThis.Path2D = Shape; made = 0;
    const fast = screens(font), first = made;
    delete globalThis.Path2D;
    A(fast.lit === slow.lit && fast.lit.length > 1000, font + ": letters as shapes cover the same pixels");
    A(fast.calls * 8 < slow.calls && first < 400, font + ": far fewer calls (" + fast.calls + " for " + slow.calls + ", " + first + " shapes)");
  }
  globalThis.Date = RealDate;
}

// The active frequency of the CDI's receiver is green, both white on GPS [guide p113].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, t.fillStyle, ...args]); }) });
  const x = createG1000();
  const green = cdiSource => { x.setState({ cdiSource }); drawn.length = 0; x.drawPFD(ctx);
    return [0, 28].map(y => drawn.some(([k, col, bx, by]) => k === "fillRect" && col === "#00FF00" && bx > 140 && bx < 218 && by >= y && by < y + 27)).join(); };
  A(green("GPS") === "false,false", "GPS: both NAV frequencies white");
  A(green("VOR1") === "true,false" && green("VOR2") === "false,true", "VOR1/VOR2: its own frequency green");
}


// null: not known by the host, so left out of the screens.
{
  let parts = [], path = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => {
    if (args.some(Number.isNaN)) parts.push("NaN");
    if (k === "beginPath") path = [];
    if (k === "moveTo" || k === "lineTo") path.push(args);
    if (k === "fill") parts.push([t.fillStyle, "path", path.length].join());
    if (k === "fillRect" || k === "strokeRect") parts.push([k, k === "fillRect" ? t.fillStyle : t.strokeStyle, ...args].join());
  }) });
  const draw = (state, unit = "drawPFD") => { const x = createG1000({ state }); parts = []; x[unit](ctx); return parts; };
  const at = (list, x0, y0, x1, y1, color) => list.some(p => { const [, col, x, y] = p.split(","); return x >= x0 && x < x1 && y >= y0 && y < y1 && (!color || col === color); });
  const cyan = "#00FFFF", bugs = (l) => l.filter(p => p === cyan + ",path,7").length;
  const all = draw({ hdgBug: 40, altBug: 3000 });
  const none = draw({ hdgBug: null, altBug: null, iasBug: null, xpdr: null, softkeys: false, nav: [{ a: 110.1, s: null }, { a: null, s: null }], com: [{ a: 118.5, s: null }, { a: null, s: null }] });
  A(!none.includes("NaN"), "null: nothing drawn at NaN");
  A(bugs(all) === 2 && bugs(none) === 1, "null: no altitude bug, only the sign in its box");
  A(at(all, 273, 371, 358, 398, cyan) && !at(none, 273, 371, 358, 398), "null: no selected heading");
  A(at(all, 50, 0, 118, 56, "#FFFFFF") && at(all, 42, 0, 50, 56, cyan) && !at(none, 50, 0, 118, 56, "#FFFFFF") && !at(none, 42, 0, 50, 56, cyan), "null: no standby frequency, nor its box");
  A(at(none, 140, 0, 218, 28, "#FFFFFF") && !at(none, 140, 28, 218, 56, "#FFFFFF"), "null: a known frequency stays, an unknown one is empty");
  A(at(all, 700, 660, 890, 687) && !at(none, 772, 664, 880, 684), "null: no transponder");
  A(at(all, 0, 742, 1024, 768, "#FFFFFF") && !at(none, 0, 742, 1024, 768, "#FFFFFF"), "softkeys: false, no labels");
  A(at(none, 735, 30, 795, 52, cyan), "null: --- for the Selected Altitude");
  const arc = createG1000({ state: { hdgBug: null } }); arc.state.pfd.hsiFormat = "ARC"; parts = []; arc.drawPFD(ctx);
  A(!parts.includes("NaN"), "null: no heading bug on the arc HSI");
  for (const mode of ["VS", "FLC"]) { const x = createG1000({ state: { iasBug: null, altBug: null } }); Object.assign(x.state.afcs, { pitchCoupled: mode, vsRef: null }); parts = []; x.drawPFD(ctx);
    A(!parts.includes("NaN") && bugs(parts) <= 1, "null: no " + mode + " reference"); }
  const green = (lat) => { const l = draw({ lat, lon: -74, cdiSource: "VOR1", nav: [{ a: 108.4, s: 112.9 }, { a: 110.6, s: 108.2 }] }); return at(l, 220, 0, 262, 28, "#00FF00"); };
  A(green(41) && !green(30), "no identifier for a station too far to be received");
}

// Transponder: a code being entered is black on green, in a green frame [guide Fig 4-37].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, t.fillStyle, ...args]); }) });
  const x = createG1000();
  const field = () => { drawn.length = 0; x.drawPFD(ctx); return drawn.filter(([k, col, bx, by, , h]) => k === "fillRect" && col === "#00FF00" && bx === 772 && by === 664 && h === 19).length; };
  A(field() === 0, "transponder: no entry field"); x.state.xpdr.entry = "645"; A(field() === 1, "transponder: code entry field");
}

// Selected Altitude: the bug beside it, and the last two digits on a smaller letter [guide Fig 2-1].
{
  const drawn = [];
  const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => { drawn.push([k, t.fillStyle, ...args]); }) });
  const x = createG1000();
  x.setState({ altBug: 4800 }); x.drawPFD(ctx);
  A(drawn.some(([k, , bx, by]) => k === "moveTo" && bx === 710 && by === 32), "Selected Altitude: bug");
  const top = (from, to) => Math.min(...drawn.filter(([k, col, bx, by, w]) => k === "fillRect" && col === "#00FFFF" && w === 1 && bx >= from && bx < to && by > 27 && by < 55).map(d => d[3]));
  A(top(740, 766) < top(767, 788), "Selected Altitude: last two digits smaller");
}

// Tape bugs: notched toward the pointer. The speed and vertical speed references
// show only with FLC and VS [guide p. 448-449, Fig 7-8, 7-9].
{
  const x = createG1000();
  const notches = (st) => { // where the notch of each cyan bug points
    const out = []; let cur = [];
    const ctx = new Proxy(ctx2d(), { get: (t, k) => (k in t ? t[k] : (...args) => {
      if (k === "beginPath") cur = [];
      if (k === "moveTo" || k === "lineTo") cur.push(args);
      if (k === "fill" && t.fillStyle === "#00FFFF" && cur.length === 7) out.push(cur[5][0]);
    }) });
    x.setState(st); x.drawPFD(ctx); return out;
  };
  const st = { ias: 100, iasBug: 100, alt: 3000, altBug: 3000, vs: 500 };
  const none = notches({ ...st, afcs: { pitchCoupled: "PIT" } });
  A(none.includes(708), "altitude bug: notch at the pointer's tip");
  A(!none.includes(236) && !none.includes(812.5), "no speed or vertical speed bug without FLC or VS");
  A(notches({ ...st, afcs: { pitchCoupled: "FLC" } }).includes(236), "speed bug with FLC");
  A(notches({ ...st, afcs: { pitchCoupled: "VS", vsRef: 500 } }).includes(812.5), "vertical speed bug with VS");
}

// Audible annunciations: queued for the host; voice clips + tone PCM
{
  const x = createG1000();
  x.setState({ engine: { vac: 2 } });
  x.step(0.1);
  const evs = x.audioEvents();
  A(evs.some(e => e.id === "cas-caution"), "caution tone queued for the host");
  A(x.audioEvents().length === 0, "audioEvents drains");
  A(x.voiceClip("minimums") === null, "no voice clips until registered (opt-in entry)");
  A(x.registerVoiceClips(await import("../dist/audio.js")) >= 25,
    "g1000-trainer/audio registers the voice clips");
  const clip = x.voiceClip({ id: "minimums", kind: "voice" });
  A(clip && clip.mime === "audio/mpeg" && clip.bytes.length > 3000,
    "voice alert is a pre-rendered MP3 clip for decodeAudioData");
  A(x.voiceClip("minimums", { gender: "MALE" }).gender === "male",
    "male voice on request [App.A p.478]");
  let threw = false;
  try { x.renderAudio({ id: "minimums", kind: "voice" }); } catch { threw = true; }
  A(threw, "renderAudio refuses voice events (clips, not PCM)");
  const pcm = x.renderAudio({ id: "cas-caution", kind: "tone" });
  A(pcm instanceof Float32Array && pcm.length > 0, "tone synthesizes to PCM");
  A(x.renderAudioLoop("marker-M").length > 0 && x.renderAudioLoop("morse:SAX").length > 22050,
    "marker and Morse loops synthesize");
  x.setState({ engine: { co: 100 } }); x.step(0.1);
  A(x.audioChannels().casWarning === "continuous", "warning channel reported");
  x.destroy();
}

a.destroy(); b.destroy(); c.destroy(); g.destroy();
A(pfdCanvas.removed === true, "destroy removes created canvases");
console.log("ALL PACKAGE TESTS PASS");
