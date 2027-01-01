// X-Plane -> iPad PFD/MFD bridge (prototype, zero dependencies).
//
// Why a bridge at all: an iPad browser cannot send/receive UDP, and
// X-Plane's Web API (12.1.1+) answers only on localhost, so neither
// transport reaches a tablet directly. This small Node program runs
// on the sim machine (or any LAN machine), subscribes to X-Plane
// datarefs over UDP RREF (port 49000), maps them to the package's
// documented setState() patch, serves the display page, and pushes
// state to every connected iPad over Server-Sent Events. Touch
// controls on one iPad are relayed to the others so the pair stays
// in sync. Mirror mode by default: X-Plane flies, the iPads
// display. With --drive, bezel touches are also forwarded to the
// sim as its own G1000 commands (sim/GPS/g1000n1_* PFD,
// g1000n3_* MFD), so the iPads command radios, bugs, AFCS and the
// FMS flight plan (see docs/xplane-ipad.md).
//
//   npm run build            # once, for dist/index.js
//   node examples/xplane-ipad/bridge.mjs           # real X-Plane, mirror
//   node examples/xplane-ipad/bridge.mjs --drive   # iPads command the sim
//   node examples/xplane-ipad/bridge.mjs --demo    # synthetic flight
//
// Then on each iPad (same Wi-Fi): http://<sim-machine>:8790/pfd
// and http://<sim-machine>:8790/mfd  (or /both side by side, or
// /swipe for one fullscreen unit at a time, swipe to switch).
// Env: PORT (8790), XP_HOST (127.0.0.1), XP_PORT (49000),
// XP_DRIVE=1 (same as --drive), XP_DRIVE_TOKEN (optional shared
// secret the page must present as ?token= to drive),
// XP_AFCS_UNIT=n1|n3 (which GDU the aircraft binds its AFCS keys
// and HDG/ALT knobs to; the default 172 binds the MFD, n3).
//
// Security: binds the LAN so iPads can reach it. Anyone on the LAN
// can view the displays and relay touch events while it runs.
// Drive mode is off unless asked for, because then anyone on the
// LAN who can POST to the bridge can work the sim's panel; the
// bridge only ever sends commands from its fixed allowlist table
// (never a client-supplied command string), rate-limits drive
// events, and can require XP_DRIVE_TOKEN. Stop it when done.

import http from "node:http";
import dgram from "node:dgram";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..", "..");

// Datarefs subscribed over RREF. [key, dataref, Hz]. Values arrive as
// float32. Array elements use the name[index] form. Units/signs are
// pinned in mapState(); anything not yet verified against a live
// install is marked [U] there and in docs/xplane-ipad.md.
export const DATAREFS = [
  ["lat", "sim/flightmodel/position/latitude", 30],
  ["lon", "sim/flightmodel/position/longitude", 30],
  ["elevM", "sim/flightmodel/position/elevation", 30],
  ["pitch", "sim/flightmodel/position/theta", 30],
  ["roll", "sim/flightmodel/position/phi", 30],
  ["hdgTrue", "sim/flightmodel/position/psi", 30],
  ["hdgMag", "sim/flightmodel/position/mag_psi", 30],
  ["trkTrue", "sim/flightmodel/position/hpath", 30],
  ["gsMs", "sim/flightmodel/position/groundspeed", 30],
  ["tasMs", "sim/flightmodel/position/true_airspeed", 10],
  ["ias", "sim/flightmodel/position/indicated_airspeed", 30],
  ["vsFpm", "sim/flightmodel/position/vh_ind_fpm", 30],
  ["magvar", "sim/flightmodel/position/magnetic_variation", 1],
  ["altFt", "sim/cockpit2/gauges/indicators/altitude_ft_pilot", 30],
  ["slip", "sim/cockpit2/gauges/indicators/slip_deg", 30],
  ["baro", "sim/cockpit/misc/barometer_setting", 5],
  ["oat", "sim/cockpit2/temperature/outside_air_temp_degc", 5],
  ["windDirTrue", "sim/weather/wind_direction_degt", 5], // [U] name/unit
  ["windKt", "sim/weather/wind_speed_kt", 5], // [U] name/unit
  ["hdgBug", "sim/cockpit2/autopilot/heading_dial_deg_mag_pilot", 10],
  ["altBug", "sim/cockpit2/autopilot/altitude_dial_ft", 10],
  ["crs", "sim/cockpit2/radios/actuators/hsi_obs_deg_mag_pilot", 10], // [U]
  ["hdefDots", "sim/cockpit2/radios/indicators/hsi_hdef_dots_pilot", 30],
  ["vdefDots", "sim/cockpit2/radios/indicators/hsi_vdef_dots_pilot", 30],
  ["com1a", "sim/cockpit2/radios/actuators/com1_frequency_hz_833", 5],
  ["com1s", "sim/cockpit2/radios/actuators/com1_standby_frequency_hz_833", 5],
  ["com2a", "sim/cockpit2/radios/actuators/com2_frequency_hz_833", 5],
  ["com2s", "sim/cockpit2/radios/actuators/com2_standby_frequency_hz_833", 5],
  ["nav1a", "sim/cockpit2/radios/actuators/nav1_frequency_hz", 5],
  ["nav1s", "sim/cockpit2/radios/actuators/nav1_standby_frequency_hz", 5],
  ["nav2a", "sim/cockpit2/radios/actuators/nav2_frequency_hz", 5],
  ["nav2s", "sim/cockpit2/radios/actuators/nav2_standby_frequency_hz", 5],
  ["rpm", "sim/cockpit2/engine/indicators/engine_speed_rpm[0]", 10], // ENGN_RPM reads 0 on the Laminar 172 (verified live)
  ["man", "sim/flightmodel/engine/ENGN_MPR[0]", 10], // inHg
  ["ffKgS", "sim/flightmodel/engine/ENGN_FF_[0]", 10], // kg/s [U]
  ["oilT", "sim/cockpit2/engine/indicators/oil_temperature_deg_C[0]", 5],
  // Despite the name, oil_temperature_deg_C units depend on the
  // aircraft (Laminar notes the deg_C label is wrong); this flag
  // says which: 1 = Celsius, 0 = Fahrenheit (172: 0, verified live).
  ["oilTisC", "sim/aircraft/engine/acf_oilT_is_C", 1],
  ["oilP", "sim/cockpit2/engine/indicators/oil_pressure_psi[0]", 5],
  ["fuelKgL", "sim/flightmodel/weight/m_fuel[0]", 5],
  ["fuelKgR", "sim/flightmodel/weight/m_fuel[1]", 5],
  ["volts", "sim/cockpit2/electrical/bus_volts[0]", 5],
  ["throttle", "sim/cockpit2/engine/actuators/throttle_ratio[0]", 10],
  ["mixture", "sim/cockpit2/engine/actuators/mixture_ratio[0]", 10],
  ["prop", "sim/cockpit2/engine/actuators/prop_ratio[0]", 10],
  ["timeSec", "sim/time/total_running_time_sec", 5],
  // Per-cylinder temperatures. The *_deg_C arrays are per ENGINE
  // (not per cylinder) and their units depend on the aircraft
  // despite the name; the XP12 *_CYL_deg_cel arrays are per
  // cylinder and always Celsius. All 12 slots populate even on a
  // 4-cylinder engine, so the display page trims to the type.
  // Autopilot annunciations (0 off, 1 armed, 2 captured), so the
  // iPad PFD shows the sim's modes, not its own local guess.
  ["apServos", "sim/cockpit2/autopilot/servos_on", 10],
  ["fdMode", "sim/cockpit2/autopilot/flight_director_mode", 10],
  ["hdgStatus", "sim/cockpit2/autopilot/heading_status", 10],
  ["navStatus", "sim/cockpit2/autopilot/nav_status", 10],
  ["aprStatus", "sim/cockpit2/autopilot/approach_status", 10],
  ["bcStatus", "sim/cockpit2/autopilot/backcourse_status", 10],
  ["altStatus", "sim/cockpit2/autopilot/altitude_hold_status", 10],
  ["vsStatus", "sim/cockpit2/autopilot/vvi_status", 10],
  ["flcStatus", "sim/cockpit2/autopilot/speed_status", 10],
  ["gsStatus", "sim/cockpit2/autopilot/glideslope_status", 10],
  ["gpssStatus", "sim/cockpit2/autopilot/gpss_status", 10],
  ["vnavStatus", "sim/cockpit2/autopilot/vnav_status", 10],
  ["vsDial", "sim/cockpit2/autopilot/vvi_dial_fpm", 5],
  ["iasDial", "sim/cockpit2/autopilot/airspeed_dial_kts", 5],
  ...[0, 1, 2, 3, 4, 5].map((i) =>
    [`cht${i}`, `sim/cockpit2/engine/indicators/CHT_CYL_deg_cel[${i}]`, 5]),
  ...[0, 1, 2, 3, 4, 5].map((i) =>
    [`egt${i}`, `sim/cockpit2/engine/indicators/EGT_CYL_deg_cel[${i}]`, 5]),
];

const MS_TO_KT = 1.943844;
const M_TO_FT = 3.28084;
const KG_TO_GAL_AVGAS = 1 / 2.72; // ~6 lb/gal
const wrap360 = (d) => ((d % 360) + 360) % 360;
const finite = (v) => typeof v === "number" && Number.isFinite(v);

// Map raw dataref values (by DATAREFS key) to a documented
// setState() patch. Only fields actually received are included, so
// a missing dataref leaves the display's value alone rather than
// zeroing it. Pure: unit-tested in test.mjs.
export function mapState(v) {
  const p = {};
  if (finite(v.lat)) p.lat = v.lat;
  if (finite(v.lon)) p.lon = v.lon;
  if (finite(v.altFt)) p.alt = v.altFt; // indicated, what the tape shows
  if (finite(v.elevM)) p.altTrue = v.elevM * M_TO_FT; // geometric
  if (finite(v.pitch)) p.pitch = v.pitch;
  if (finite(v.roll)) p.roll = v.roll;
  if (finite(v.slip)) p.slip = v.slip;
  // Magnetic heading direct from the sim; fall back to true +
  // variation. The sim's magnetic_variation is west-positive
  // (+12 in New Jersey, verified live); setState magvar is
  // east-positive, so negate it, and magnetic = true + sim var.
  if (finite(v.magvar)) p.magvar = -v.magvar;
  if (finite(v.hdgMag)) p.hdg = wrap360(v.hdgMag);
  else if (finite(v.hdgTrue) && finite(v.magvar)) p.hdg = wrap360(v.hdgTrue + v.magvar);
  if (finite(v.gsMs)) p.gs = Math.max(0, v.gsMs * MS_TO_KT);
  // hpath is the direction of a near-zero velocity vector when
  // parked/taxiing slowly: it swings wildly on jitter, and with the
  // map track-up that swings the whole map and the HSI track
  // pointer. Below 5 kt ground track is not meaningful anyway, so
  // pin track to heading (the direction the nosewheel is taking
  // you) until the sim is actually moving.
  if (finite(p.gs) && p.gs < 5) { if (finite(p.hdg)) p.trk = p.hdg; }
  else if (finite(v.trkTrue) && finite(v.magvar)) p.trk = wrap360(v.trkTrue + v.magvar);
  else if (finite(p.hdg)) p.trk = p.hdg;
  if (finite(v.ias)) p.ias = Math.max(0, v.ias);
  if (finite(v.tasMs)) p.tas = Math.max(0, v.tasMs * MS_TO_KT);
  if (finite(v.vsFpm)) p.vs = v.vsFpm;
  if (finite(v.baro) && v.baro > 20 && v.baro < 35) p.baro = v.baro; // inHg
  if (finite(v.oat)) p.oat = v.oat;
  if (finite(v.windDirTrue) && finite(v.magvar)) p.windDir = wrap360(v.windDirTrue + v.magvar);
  if (finite(v.windKt)) p.windSpd = v.windKt;
  if (finite(v.hdgBug)) p.hdgBug = wrap360(v.hdgBug);
  if (finite(v.altBug)) p.altBug = v.altBug;
  if (finite(v.crs)) p.crs = wrap360(v.crs);
  if (finite(v.timeSec)) p.time = v.timeSec;
  if (finite(v.throttle)) p.throttle = Math.min(1, Math.max(0, v.throttle));
  if (finite(v.mixture)) p.mixture = Math.min(1, Math.max(0, v.mixture));
  if (finite(v.prop)) p.prop = Math.min(1, Math.max(0, v.prop));

  const freq = (hz) => (finite(hz) && hz > 1e6 ? hz / 1e6 : null);
  const com = [[freq(v.com1a), freq(v.com1s)], [freq(v.com2a), freq(v.com2s)]];
  if (com.some(([a, s]) => a !== null || s !== null))
    p.com = com.map(([a, s]) => ({ a, s }));
  const nav = [[freq(v.nav1a), freq(v.nav1s)], [freq(v.nav2a), freq(v.nav2s)]];
  if (nav.some(([a, s]) => a !== null || s !== null))
    p.nav = nav.map(([a, s]) => ({ a, s }));

  // CDI/GS as measured readings so the needles mirror the sim's own
  // nav solution. Dots-to-full-scale is [U]: 2 dots = full scale is
  // the usual HSI convention, verify against the sim's G1000.
  const measured = {};
  if (finite(v.hdefDots)) measured.cdi = Math.max(-1, Math.min(1, v.hdefDots / 2));
  if (finite(v.vdefDots) && Math.abs(v.vdefDots) > 0.001)
    measured.vertical = { kind: "GS", dev: Math.max(-1, Math.min(1, v.vdefDots / 2)) };
  if (Object.keys(measured).length) p.measured = measured;

  const e = {};
  if (finite(v.rpm)) e.rpm = v.rpm;
  if (finite(v.man)) e.man = v.man;
  if (finite(v.ffKgS)) e.ff = v.ffKgS * 3600 * KG_TO_GAL_AVGAS;
  if (finite(v.oilT)) e.oilT = v.oilTisC ? v.oilT * 9 / 5 + 32 : v.oilT; // flag absent: Fahrenheit, as on the Laminar 172
  if (finite(v.oilP)) e.oilP = v.oilP;
  if (finite(v.fuelKgL)) e.fuelL = v.fuelKgL * KG_TO_GAL_AVGAS;
  if (finite(v.fuelKgR)) e.fuelR = v.fuelKgR * KG_TO_GAL_AVGAS;
  if (finite(v.volts)) e.volts = v.volts;
  const chts = [0, 1, 2, 3, 4, 5].map((i) => v[`cht${i}`])
    .filter(finite).map((c) => c * 9 / 5 + 32);
  const egts = [0, 1, 2, 3, 4, 5].map((i) => v[`egt${i}`])
    .filter(finite).map((c) => c * 9 / 5 + 32);
  if (chts.length) { e.chts = chts; e.cht = Math.max(...chts); }
  if (egts.length) { e.egts = egts; e.egt = Math.max(...egts); }
  if (Object.keys(e).length) p.engine = e;

  // AFCS annunciations from the sim's status datarefs. Partial:
  // the page merges this over its local afcs object.
  const st = (x) => finite(x) ? Math.round(x) : 0;
  if (["apServos","fdMode","hdgStatus","navStatus","aprStatus","bcStatus",
       "altStatus","vsStatus","flcStatus","gsStatus","gpssStatus","vnavStatus"]
      .some((k) => finite(v[k]))) {
    const gps = st(v.gpssStatus) === 2;
    p.afcs = {
      fd: st(v.fdMode) >= 1,
      ap: st(v.apServos) > 0 || st(v.fdMode) >= 2,
      rollCoupled: st(v.navStatus) === 2 ? (gps ? "GPS" : "VOR1")
        : st(v.aprStatus) === 2 ? "LOC1"
        : st(v.bcStatus) === 2 ? "BC"
        : st(v.hdgStatus) === 2 ? "HDG" : "ROL",
      rollArmed: st(v.navStatus) === 1 ? (gps ? "GPS" : "VOR1")
        : st(v.aprStatus) === 1 ? "LOC1"
        : st(v.bcStatus) === 1 ? "BC" : "",
      pitchCoupled: st(v.gsStatus) === 2 ? "GS"
        : st(v.altStatus) === 2 ? "ALT"
        : st(v.vsStatus) === 2 ? "VS"
        : st(v.flcStatus) === 2 ? "FLC"
        : st(v.vnavStatus) === 2 ? "VPTH" : "PIT",
      pitchArmed: st(v.altStatus) === 1 ? "ALTS"
        : st(v.gsStatus) === 1 ? "GS"
        : st(v.vnavStatus) === 1 ? "VPTH" : "",
    };
    if (finite(v.vsDial)) p.afcs.vsRef = v.vsDial;
    if (finite(v.altBug)) p.afcs.altRef = v.altBug;
  }
  return p;
}

// RREF subscribe packet: "RREF\0" + int32 freq + int32 index +
// 400-byte null-padded dataref name. freq 0 unsubscribes.
export function rrefPacket(freq, index, name) {
  const b = Buffer.alloc(413);
  b.write("RREF", 0, "ascii");
  b.writeInt32LE(freq, 5);
  b.writeInt32LE(index, 9);
  b.write(name, 13, 400, "ascii");
  return b;
}

// RREF reply: "RREF\0" then (int32 index, float32 value) pairs.
export function parseRref(buf) {
  if (buf.length < 5 || buf.toString("ascii", 0, 4) !== "RREF") return [];
  const out = [];
  for (let o = 5; o + 8 <= buf.length; o += 8)
    out.push([buf.readInt32LE(o), buf.readFloatLE(o + 4)]);
  return out;
}


// ---- drive mode: iPad bezel -> X-Plane commands ----
// CMND packet: "CMND\0" + command name + "\0".
export function cmndPacket(name) {
  return Buffer.from(`CMND\0${name}\0`, "ascii");
}
// DREF packet: "DREF\0" + float32 value + 500-byte padded name.
export function drefPacket(name, value) {
  const b = Buffer.alloc(509);
  b.write("DREF", 0, "ascii");
  b.writeFloatLE(value, 5);
  b.write(name, 9, 500, "ascii");
  return b;
}

// The allowlist: a semantic bezel event (mountUnit onControlEvent)
// maps to X-Plane's own G1000 bezel commands — PFD is g1000n1, MFD
// is g1000n3 (n2 is the copilot PFD). The client never supplies a
// command string. Returns [{cmd} | {dref, value}], [] for controls
// with no sim equivalent. AFCS keys and the HDG/ALT knobs go to
// afcsUnit ("n3" default: the default 172 binds them on the MFD;
// some aircraft bind the PFD, n1 — XP_AFCS_UNIT). FMS/softkey/
// right-key forwarding is what makes flight-plan and procedure
// entry on the iPad drive the sim's FMS. Pure: unit-tested.
export function driveCommands(unit, ev, afcsUnit = "n3") {
  if (!ev || typeof ev !== "object") return [];
  const pre = unit === "MFD" ? "sim/GPS/g1000n3_" : "sim/GPS/g1000n1_";
  const afcsPre = `sim/GPS/g1000${afcsUnit === "n1" ? "n1" : "n3"}_`;
  const cmd = (name, p = pre) => [{ cmd: p + name }];
  const up = ev.dir > 0 ? "up" : "down";
  if (ev.type === "softkey")
    return Number.isInteger(ev.index) && ev.index >= 1 && ev.index <= 12
      ? cmd(`softkey${ev.index}`) : [];
  if (ev.type === "knob") {
    if (ev.dir !== 1 && ev.dir !== -1) return [];
    switch (ev.control) {
      case "NAV VOL": return cmd(`nvol_${ev.dir > 0 ? "up" : "dn"}`);
      case "COM VOL": return cmd(`cvol_${ev.dir > 0 ? "up" : "dn"}`);
      case "NAV tuning": return cmd(`nav_${ev.ring === "outer" ? "outer" : "inner"}_${up}`);
      case "COM tuning": return cmd(`com_${ev.ring === "outer" ? "outer" : "inner"}_${up}`);
      case "HDG": return cmd(`hdg_${up}`, afcsPre);
      case "ALT": return cmd(`alt_${ev.ring === "outer" ? "outer" : "inner"}_${up}`, afcsPre);
      case "CRS/BARO": return ev.ring === "outer"
        ? cmd(`baro_${up}`) : cmd(`crs_${up}`);
      case "RANGE": return cmd(`range_${up}`); // [U] up = larger range
      case "FMS": return cmd(`fms_${ev.ring === "outer" ? "outer" : "inner"}_${up}`);
      default: return [];
    }
  }
  if (ev.type === "push") {
    switch (ev.control) {
      case "NAV VOL": return cmd("nvol");
      case "COM VOL": return cmd("cvol");
      case "NAV tuning": return cmd("nav12");
      case "COM tuning": return cmd("com12");
      case "HDG": return cmd("hdg_sync", afcsPre);
      case "CRS/BARO": return cmd("crs_sync");
      case "RANGE": return cmd("pan_push");
      case "FMS": return cmd("cursor");
      default: return []; // ALT knob push: no sim equivalent
    }
  }
  if (ev.type === "dblpush") {
    // BARO STD has no G1000 command; write the setting directly.
    return ev.control === "CRS/BARO"
      ? [{ dref: "sim/cockpit/misc/barometer_setting", value: 29.92 }] : [];
  }
  if (ev.type === "key") {
    const afcsKeys = { AP: "ap", FD: "fd", HDG: "hdg", ALT: "alt",
      NAV: "nav", VNV: "vnv", APR: "apr", BC: "bc", VS: "vs",
      FLC: "flc", "NOSE UP": "nose_up", "NOSE DN": "nose_down" };
    if (afcsKeys[ev.control]) return cmd(afcsKeys[ev.control], afcsPre);
    const keys = { "NAV SWAP": "nav_ff", "COM SWAP": "com_ff",
      "D\u2192": "direct", MENU: "menu", FPL: "fpl", PROC: "proc",
      CLR: "clr", ENT: "ent",
      "PAN \u25b2": "pan_up", "PAN \u25bc": "pan_down",
      "PAN \u25c0": "pan_left", "PAN \u25b6": "pan_right" };
    return keys[ev.control] ? cmd(keys[ev.control]) : [];
  }
  return [];
}

// Synthetic flight for --demo: a gentle circuit near KCDW through
// the same mapState(), so iPads can be tried with no sim running.
export function demoValues(t) {
  const turn = (t % 240) / 240 * Math.PI * 2;
  const hdg = wrap360(turn * 180 / Math.PI);
  return {
    lat: 40.875 + Math.cos(turn) * 0.045,
    lon: -74.278 + Math.sin(turn) * 0.06,
    elevM: 900 + Math.sin(t / 30) * 60,
    pitch: 2 + Math.sin(t / 7) * 1.5,
    roll: 18 * Math.cos(t / 11),
    hdgMag: hdg, trkTrue: hdg - 13, magvar: 13, // west-positive, as the sim reports it
    gsMs: 54, tasMs: 52, ias: 105, vsFpm: Math.cos(t / 30) * 400,
    altFt: (900 + Math.sin(t / 30) * 60) * M_TO_FT,
    slip: 0, baro: 29.92, oat: 8, windDirTrue: 300, windKt: 9,
    hdgBug: 90, altBug: 3000, crs: 220,
    com1a: 118100000, com1s: 121900000, com2a: 124850000, com2s: 118000000,
    nav1a: 110150000, nav1s: 108400000, nav2a: 112300000, nav2s: 110150000,
    rpm: 2400, man: 23.5, ffKgS: 0.0091, oilT: 185, oilTisC: 0, oilP: 72,
    fuelKgL: 55, fuelKgR: 52, volts: 28.1,
    throttle: 0.78, mixture: 0.82, prop: 0.85, timeSec: t,
    apServos: 1, fdMode: 2, hdgStatus: 0, navStatus: 2, aprStatus: 0,
    bcStatus: 0, altStatus: 2, vsStatus: 0, flcStatus: 0, gsStatus: 0,
    gpssStatus: 2, vnavStatus: 0, vsDial: 0, iasDial: 105,
    cht0: 195, cht1: 202, cht2: 198, cht3: 190,
    egt0: 720, egt1: 735, egt2: 728, egt3: 710,
  };
}

export function createBridge(opts = {}) {
  const demo = !!opts.demo;
  const drive = !!opts.drive && !demo;
  const driveToken = opts.driveToken || "";
  const afcsUnit = opts.afcsUnit === "n1" ? "n1" : "n3";
  let driveEvents = 0, driveSent = 0;
  const driveWindow = []; // timestamps, rate limit
  const xpHost = opts.xpHost || "127.0.0.1";
  const xpPort = opts.xpPort || 49000;
  const values = {};
  const clients = new Set(); // SSE responses
  let lastUdpAt = 0, udpPackets = 0, posts = 0, startedAt = Date.now();

  // UDP transport injectable for tests (some sandboxes forbid UDP).
  let udp = null;
  const send = opts.udpSend || ((buf) => { if (udp) udp.send(buf, xpPort, xpHost); });
  function subscribe(freqScale = 1) {
    DATAREFS.forEach(([, name, hz], i) =>
      send(rrefPacket(Math.round(hz * freqScale), i, name)));
  }
  function handleDatagram(buf) {
    const pairs = parseRref(buf);
    if (!pairs.length) return;
    lastUdpAt = Date.now(); udpPackets++;
    for (const [i, val] of pairs)
      if (DATAREFS[i]) values[DATAREFS[i][0]] = val;
  }

  function snapshot() {
    const stale = !demo && Date.now() - lastUdpAt > 2000;
    return {
      patch: mapState(demo ? demoValues((Date.now() - startedAt) / 1000) : values),
      meta: { demo, stale, drive, udpPackets, clients: clients.size },
    };
  }
  function broadcast(event, data, except) {
    const line = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const res of clients) if (res !== except) res.write(line);
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    const json = (code, obj) => {
      res.writeHead(code, { "content-type": "application/json" });
      res.end(JSON.stringify(obj));
    };
    try {
      if (url.pathname === "/" || url.pathname === "/pfd" ||
          url.pathname === "/mfd" || url.pathname === "/both" ||
          url.pathname === "/swipe") {
        const html = await readFile(path.join(here, "display.html"));
        res.writeHead(200, { "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store" });
        return res.end(html);
      }
      if (url.pathname === "/dist/index.js" || url.pathname === "/dist/bezel.css") {
        const file = url.pathname.slice(6); // index.js | bezel.css
        try {
          const body = await readFile(path.join(repoRoot, "dist", file));
          res.writeHead(200, { "content-type": file.endsWith(".css")
              ? "text/css" : "text/javascript",
            "cache-control": "no-store" });
          return res.end(body);
        } catch {
          return json(503, { error: `dist/${file} missing — run \`npm run build\` in the repo root first` });
        }
      }
      if (url.pathname === "/health") {
        const s = snapshot();
        return json(200, { ok: true, service: "xplane-ipad-bridge",
          demo, drive, driveEvents, driveSent,
          stale: s.meta.stale, udpPackets, posts,
          clients: clients.size, datarefs: DATAREFS.length });
      }
      if (url.pathname === "/events") {
        res.writeHead(200, { "content-type": "text/event-stream",
          "cache-control": "no-store", connection: "keep-alive" });
        clients.add(res);
        req.on("close", () => clients.delete(res));
        res.write(`event: state\ndata: ${JSON.stringify(snapshot())}\n\n`);
        return;
      }
      if (url.pathname === "/control" && req.method === "POST") {
        let body = "";
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 65536) return json(413, { error: "control event too large" });
        }
        const ev = JSON.parse(body || "{}");
        if (ev.type === "drive") {
          // Bezel event -> sim commands, allowlist only. Off unless
          // the bridge was started with --drive; optional token;
          // rate-limited so a stuck client cannot flood the sim.
          if (!drive) return json(403, { error: "drive mode off (start bridge with --drive)" });
          if (driveToken && ev.token !== driveToken)
            return json(403, { error: "drive token required" });
          const now = Date.now();
          while (driveWindow.length && now - driveWindow[0] > 1000) driveWindow.shift();
          if (driveWindow.length >= 240)
            return json(429, { error: "drive rate limit" });
          driveWindow.push(now);
          const cmds = driveCommands(ev.unit, ev.event, afcsUnit);
          driveEvents++;
          for (const c of cmds) {
            send(c.cmd ? cmndPacket(c.cmd) : drefPacket(c.dref, c.value));
            driveSent++;
          }
          return json(200, { ok: true, sent: cmds.length });
        }
        // Only the UI-state sync shape is relayed between iPads: a
        // bezel touch on one sends its UI state (pages, menus, bugs)
        // so the other walks the same menus. Flight fields in it are
        // stripped by the receiving page; the sim patch wins.
        if (ev.type !== "uisync" || !ev.ui || typeof ev.ui !== "object")
          return json(400, { error: "unknown control type" });
        posts++;
        broadcast("control", ev);
        return json(200, { ok: true, relayed: clients.size });
      }
      return json(404, { error: "not found" });
    } catch (err) {
      return json(500, { error: String(err && err.message || err) });
    }
  });

  // Push state at 20 Hz; attitude arrives at 30 Hz and the page
  // renders on rAF, so this is not the frame-rate bottleneck.
  const ticker = setInterval(() => {
    if (clients.size) broadcast("state", snapshot());
  }, 50);
  // RREF subscriptions are per-socket and the sim forgets them on
  // restart/aircraft change: re-ask every 10 s (idempotent).
  const resub = demo ? null : setInterval(() => subscribe(), 10000);

  return {
    server, handleDatagram, snapshot,
    listen(port = 8790, host = "0.0.0.0") {
      if (!demo && !opts.udpSend) {
        udp = dgram.createSocket("udp4");
        udp.on("message", handleDatagram);
        udp.on("error", (e) => console.error("UDP error:", e.message));
        udp.bind(0, () => subscribe());
      } else if (!demo) subscribe();
      return new Promise((resolve) =>
        server.listen(port, host, () => resolve(server.address())));
    },
    close() {
      clearInterval(ticker);
      if (resub) clearInterval(resub);
      if (!demo) { try { subscribe(0); } catch { /* already gone */ } }
      for (const res of clients) res.end();
      if (udp) udp.close();
      return new Promise((resolve) => server.close(resolve));
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const demo = process.argv.includes("--demo");
  const drive = process.argv.includes("--drive") || process.env.XP_DRIVE === "1";
  const port = Number(process.env.PORT || 8790);
  const bridge = createBridge({
    demo, drive,
    driveToken: process.env.XP_DRIVE_TOKEN || "",
    afcsUnit: process.env.XP_AFCS_UNIT || "n3",
    xpHost: process.env.XP_HOST || "127.0.0.1",
    xpPort: Number(process.env.XP_PORT || 49000),
  });
  const addr = await bridge.listen(port);
  console.log(`xplane-ipad bridge ${demo ? "(DEMO synthetic flight) " : ""}on http://0.0.0.0:${addr.port}`);
  console.log(`  iPad PFD:  http://<this-machine-LAN-IP>:${addr.port}/pfd`);
  console.log(`  iPad MFD:  http://<this-machine-LAN-IP>:${addr.port}/mfd`);
  console.log(`  one iPad:  http://<this-machine-LAN-IP>:${addr.port}/both (side by side) or /swipe (fullscreen, swipe PFD/MFD)`);
  if (!demo) console.log(`  X-Plane UDP RREF -> ${process.env.XP_HOST || "127.0.0.1"}:${process.env.XP_PORT || 49000} (Settings > Network, UDP port)`);
  if (drive && !demo) console.log("  DRIVE MODE: iPad bezels command the sim (anyone on the LAN who can POST here can too" +
    (process.env.XP_DRIVE_TOKEN ? ", token required" : "") + ").");
  console.log("  LAN-visible while running; Ctrl-C to stop.");
  process.on("SIGINT", async () => { await bridge.close(); process.exit(0); });
}
