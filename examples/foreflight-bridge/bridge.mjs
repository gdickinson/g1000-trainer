// ForeFlight UDP bridge prototype — see docs/foreflight.md.
//
// A browser page cannot send UDP, so this tiny zero-dependency
// Node process sits on the same machine/LAN: the page (or any
// package host) POSTs trainer state as JSON, the bridge emits
// ForeFlight simulator packets (XGPS 1 Hz, XATT 5 Hz, XTRAFFIC
// 1 Hz per target) as UDP datagrams to port 49002.
//
//   node bridge.mjs [httpPort]        (default 8788, localhost)
//   FF_TARGET=192.168.1.42 node bridge.mjs   unicast to one iPad
//                                            (default: broadcast)
//   FF_HOST=0.0.0.0 node bridge.mjs   accept POSTs from the LAN
//     (bridge on a Pi/other machine than the browser; anyone on
//     the LAN can then inject a fake ownship — opt-in only)
//   GET / or /state                   health: posts/sent counts
//
// Training only, not for navigation. Anyone who can POST to this
// process can inject a fake ownship into ForeFlight on the LAN,
// so it binds localhost by default and is strictly opt-in.
import { createServer } from "node:http";
import { createSocket } from "node:dgram";
import { pathToFileURL } from "node:url";

export const SIM_NAME = "G1000Trainer";
const FT_TO_M = 0.3048, KT_TO_MS = 0.514444;
const f = (v, d) => Number(v).toFixed(d);
const wrap360 = v => ((v % 360) + 360) % 360;

// Packet formatters — the whole ForeFlight contract. Note the
// traps: XGPS is lon-before-lat, metres, m/s, true track;
// XTRAFFIC is lat-before-lon, feet, knots, true heading.
export function formatXgps(s, name = SIM_NAME) {
  return `XGPS${name},${f(s.lon, 6)},${f(s.lat, 6)},${f(s.altFt * FT_TO_M, 1)},${f(wrap360(s.trkTrue), 2)},${f(s.gsKt * KT_TO_MS, 1)}`;
}
export function formatXatt(s, name = SIM_NAME) {
  return `XATT${name},${f(wrap360(s.hdgTrue), 2)},${f(s.pitch, 2)},${f(s.roll, 2)}`;
}
export function formatXtraffic(t, name = SIM_NAME) {
  const callsign = String(t.callsign || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 8) || "SIM";
  return `XTRAFFIC${name},${t.icao | 0},${f(t.lat, 6)},${f(t.lon, 6)},${f(t.altFt, 1)},${f(t.vsFpm, 1)},${t.airborne ? 1 : 0},${f(wrap360(t.hdgTrue), 2)},${f(t.velKt, 1)},${callsign}`;
}

// Stable synthetic ICAO address per callsign (trainer traffic has
// none; ForeFlight only needs targets told apart).
export function icaoFor(callsign) {
  let h = 0xA00000;
  for (const c of String(callsign || "SIM")) h = (h * 33 + c.charCodeAt(0)) & 0xFFFFFF;
  return h || 1;
}

const num = (v, lo, hi) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
export function validState(s) {
  if (!s || typeof s !== "object") return false;
  if (!num(s.lat, -90, 90) || !num(s.lon, -180, 180) || !num(s.altFt, -2000, 60000)) return false;
  if (!num(s.trkTrue, -360, 720) || !num(s.gsKt, 0, 700) || !num(s.hdgTrue, -360, 720)) return false;
  if (!num(s.pitch, -90, 90) || !num(s.roll, -180, 180)) return false;
  if (s.traffic !== undefined && !Array.isArray(s.traffic)) return false;
  return (s.traffic || []).every(t => t && num(t.lat, -90, 90) && num(t.lon, -180, 180) &&
    num(t.altFt, -2000, 60000) && num(t.vsFpm, -10000, 10000) &&
    num(t.hdgTrue, -360, 720) && num(t.velKt, 0, 700));
}

export function createBridge({ target = "255.255.255.255", udpPort = 49002, staleMs = 3000, sendFn = null } = {}) {
  const udp = sendFn ? null : createSocket("udp4");
  if (udp) udp.on("error", e => console.error("udp:", e.message));
  let latest = null, latestAt = 0, sent = 0, posts = 0;
  const send = msg => { sent++;
    if (!sendFn && (sent === 1 || sent % 600 === 0))
      console.log(`foreflight bridge: ${sent} UDP packets sent to ${target}:${udpPort}`);
    if (sendFn) sendFn(msg); else udp.send(msg, udpPort, target); };
  const fresh = () => latest && Date.now() - latestAt <= staleMs;
  // Evenly spaced timers, independent of POST rate; silence when
  // stale so a closed tab leaves no frozen ownship behind.
  const timers = [
    setInterval(() => { if (fresh()) send(formatXgps(latest)); }, 1000),
    setInterval(() => { if (fresh()) send(formatXatt(latest)); }, 200),
    setInterval(() => {
      if (!fresh()) return;
      for (const t of latest.traffic || [])
        send(formatXtraffic({ ...t, icao: t.icao ?? icaoFor(t.callsign) }));
    }, 1000),
  ];
  const server = createServer((req, res) => {
    // CORS + Private Network Access preflight, so the hosted
    // HTTPS trainer may POST to this localhost bridge.
    res.setHeader("access-control-allow-origin", "*");
    res.setHeader("access-control-allow-methods", "GET, POST, OPTIONS");
    res.setHeader("access-control-allow-headers", "content-type");
    res.setHeader("access-control-allow-private-network", "true");
    if (req.method === "OPTIONS") return res.writeHead(204).end();
    const path = String(req.url || "").split("?")[0];
    // Health check: browsing to /state used to 404, which made a
    // healthy bridge look dead (found on the Pi, 2027-01-01).
    if (req.method === "GET" && (path === "/" || path === "/state"))
      return res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(
        { ok: true, service: "foreflight-bridge", posts, sent,
          lastPostAgeMs: latest ? Date.now() - latestAt : null }));
    if (req.method !== "POST" || path !== "/state") return res.writeHead(404).end();
    let body = "";
    req.on("data", c => { body += c; if (body.length > 65536) req.destroy(); });
    req.on("end", () => {
      let s; try { s = JSON.parse(body); } catch { return res.writeHead(400).end("bad json"); }
      if (!validState(s)) return res.writeHead(400).end("bad state");
      latest = s; latestAt = Date.now(); posts++;
      if (!sendFn && posts === 1)
        console.log("foreflight bridge: trainer connected, sending ownship/attitude/traffic");
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ ok: true, sent }));
    });
  });
  return {
    server,
    listen: (port, host = "127.0.0.1") => new Promise((resolve, reject) => {
      const onServerError = e => reject(e);
      server.once("error", onServerError);
      server.listen(port, host, () => {
        server.removeListener("error", onServerError);
        if (!udp || target !== "255.255.255.255") return resolve(server.address().port);
        // Bind before setBroadcast: on an unbound socket it throws
        // EBADF and kills the process (found on the Pi, 2027-01-01;
        // the injected-transport test never exercised this path).
        const onUdpError = e => reject(e);
        udp.once("error", onUdpError);
        udp.bind(0, () => {
          udp.removeListener("error", onUdpError);
          udp.setBroadcast(true);
          resolve(server.address().port);
        });
      });
    }),
    close: () => { timers.forEach(clearInterval); server.close();
      if (udp) try { udp.close(); } catch { /* never bound */ } },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.argv[2]) || 8788;
  const host = process.env.FF_HOST || "127.0.0.1";
  const target = process.env.FF_TARGET || "255.255.255.255";
  const bridge = createBridge({ target });
  bridge.listen(port, host).then(p => {
    console.log(`foreflight bridge: POST http://${host}:${p}/state -> UDP ${target}:49002 (XGPS/XATT/XTRAFFIC)`);
    if (host !== "127.0.0.1" && host !== "localhost")
      console.log("WARNING: FF_HOST binds beyond localhost — anyone on the LAN can POST a fake ownship into ForeFlight. Stop it when not in use.");
    console.log("Now: start the trainer, Instructor -> ForeFlight -> tick Send to ForeFlight (bridge URL must point at this bridge).");
    console.log("On the iPad (same Wi-Fi): ForeFlight -> More -> Devices -> enable the G1000Trainer simulator source.");
    console.log(`Health check: open http://${host === "0.0.0.0" ? "localhost" : host}:${p}/state — posts/sent should climb while the sim runs.`);
    console.log("No ownship? Re-run with FF_TARGET=<iPad IP> to unicast instead of broadcast. Ctrl-C stops.");
  }).catch(e => { console.error("foreflight bridge failed to start:", e.message); process.exit(1); });
}
