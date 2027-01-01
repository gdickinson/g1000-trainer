// Tests for the X-Plane iPad bridge. No sim, no UDP sends: the
// transport is injected and replies are fed in as datagrams.
import assert from "node:assert";
import { DATAREFS, mapState, rrefPacket, parseRref, demoValues, createBridge,
  cmndPacket, drefPacket, driveCommands } from "./bridge.mjs";

// RREF packet layout.
const pkt = rrefPacket(30, 7, "sim/flightmodel/position/phi");
assert.equal(pkt.length, 413);
assert.equal(pkt.toString("ascii", 0, 4), "RREF");
assert.equal(pkt[4], 0);
assert.equal(pkt.readInt32LE(5), 30);
assert.equal(pkt.readInt32LE(9), 7);
assert.equal(pkt.toString("ascii", 13, 13 + 28), "sim/flightmodel/position/phi");
assert.equal(rrefPacket(0, 7, "x").readInt32LE(5), 0); // unsubscribe

// RREF reply parsing, incl. junk.
const reply = Buffer.alloc(5 + 16);
reply.write("RREF", 0, "ascii");
reply.writeInt32LE(3, 5); reply.writeFloatLE(-12.5, 9);
reply.writeInt32LE(4, 13); reply.writeFloatLE(101.25, 17);
assert.deepEqual(parseRref(reply), [[3, -12.5], [4, 101.25]]);
assert.deepEqual(parseRref(Buffer.from("XXXXX....")), []);
assert.deepEqual(parseRref(Buffer.alloc(3)), []);

// Unit conversions and sign conventions.
const p = mapState({
  lat: 40.875, lon: -74.278, elevM: 1000, altFt: 3400,
  pitch: 5, roll: -20, slip: 1, hdgMag: 359, trkTrue: 350, magvar: 13,
  ias: 110, tasMs: 60, gsMs: 55, vsFpm: -500, baro: 29.85, oat: 4,
  windDirTrue: 300, windKt: 12, hdgBug: 90, altBug: 4000, crs: 220,
  hdefDots: 1, vdefDots: -2,
  com1a: 118100000, com1s: 121900000, nav1a: 110150000, nav1s: 108400000,
  rpm: 2400, man: 24, ffKgS: 0.01, oilT: 185, oilTisC: 0, oilP: 70,
  fuelKgL: 54.4, fuelKgR: 27.2, volts: 28,
  throttle: 0.8, mixture: 0.9, prop: 1, timeSec: 123,
  cht0: 200, cht1: 210, egt0: 730, egt1: 720,
});
assert.equal(p.alt, 3400);
assert.ok(Math.abs(p.altTrue - 3280.84) < 0.1);
assert.equal(p.hdg, 359);
assert.equal(p.trk, 3); // 350 true, 13W variation (sim west-positive) -> 003 magnetic
assert.equal(p.magvar, -13); // setState variation is east-positive
assert.equal(p.windDir, 313);
assert.ok(Math.abs(p.gs - 106.9) < 0.2);
assert.ok(Math.abs(p.tas - 116.6) < 0.2);
assert.deepEqual(p.com[0], { a: 118.1, s: 121.9 });
assert.deepEqual(p.nav[0], { a: 110.15, s: 108.4 });
assert.equal(p.measured.cdi, 0.5);
assert.deepEqual(p.measured.vertical, { kind: "GS", dev: -1 });
assert.ok(Math.abs(p.engine.ff - 13.24) < 0.05); // 0.01 kg/s in gal/h
assert.equal(p.engine.oilT, 185); // Fahrenheit aircraft: no conversion
assert.equal(mapState({ oilT: 85, oilTisC: 1 }).engine.oilT, 185); // Celsius aircraft
assert.ok(Math.abs(p.engine.fuelL - 20) < 0.1);
assert.deepEqual(p.engine.chts, [392, 410]);
assert.equal(p.engine.cht, 410);

// Parked / slow taxi: hpath is jitter on a near-zero velocity
// vector and must not swing the track-up map or HSI track pointer.
// Track pins to heading below 5 kt, whatever hpath says.
for (const gsMs of [0, 0.5, 2]) { // 0, ~1, ~3.9 kt
  const parked = mapState({ hdgMag: 101, trkTrue: 235, magvar: 13, gsMs });
  assert.equal(parked.trk, 101, `gs ${gsMs} m/s: track pinned to heading`);
}
assert.equal(mapState({ hdgMag: 101, trkTrue: 235, magvar: 13, gsMs: 3 }).trk,
  248); // ~5.8 kt: real ground track again
assert.equal(mapState({ trkTrue: 235, magvar: 13, gsMs: 0 }).trk,
  undefined); // no heading to pin to: omit, don't send jitter

// Missing datarefs stay missing (no zeroing), nonsense baro dropped.
assert.deepEqual(mapState({}), {});
assert.equal(mapState({ baro: 1013 }).baro, undefined); // hPa, not inHg
assert.equal(mapState({ hdgTrue: 100, magvar: 11 }).hdg, 111); // 11W: magnetic = true + 11

// Demo flight maps to a sane patch.
const d = mapState(demoValues(42));
assert.ok(d.lat > 40.8 && d.lat < 40.95 && d.ias === 105 && d.engine.rpm === 2400);

// Bridge over HTTP with injected UDP: subscriptions go out, a fed
// datagram lands in /health + SSE, control events relay.
const sent = [];
const bridge = createBridge({ udpSend: (b) => sent.push(b) });
const addr = await bridge.listen(0, "127.0.0.1");
const base = `http://127.0.0.1:${addr.port}`;
try {
  assert.equal(sent.length, DATAREFS.length);
  assert.ok(sent.every((b) => b.toString("ascii", 0, 4) === "RREF"));

  const page = await (await fetch(base + "/pfd")).text();
  assert.ok(page.includes("createG1000"));
  assert.ok(page.includes("CYLINDERS"), "page trims per-cylinder arrays to the type");
  assert.ok(page.includes("mountUnit") && page.includes("/dist/bezel.css"),
    "page mounts the real bezel units, not redrawn softkeys");
  const swipe = await fetch(base + "/swipe");
  assert.equal(swipe.status, 200);
  assert.ok((await swipe.text()).includes("SWIPE"),
    "/swipe serves the one-iPad fullscreen swipe page");

  let health = await (await fetch(base + "/health")).json();
  assert.equal(health.ok, true);
  assert.equal(health.stale, true); // nothing from the sim yet

  // Feed one reply: latitude (index 0) and roll (index 4).
  const dg = Buffer.alloc(5 + 16);
  dg.write("RREF", 0, "ascii");
  dg.writeInt32LE(0, 5); dg.writeFloatLE(40.875, 9);
  dg.writeInt32LE(4, 13); dg.writeFloatLE(-15, 17);
  bridge.handleDatagram(dg);
  health = await (await fetch(base + "/health")).json();
  assert.equal(health.stale, false);
  assert.equal(health.udpPackets, 1);
  assert.equal(bridge.snapshot().patch.lat, 40.875);
  assert.equal(bridge.snapshot().patch.roll, -15);

  // SSE delivers state, then a relayed control event.
  const ctrl = new AbortController();
  const sse = await fetch(base + "/events", { signal: ctrl.signal });
  const reader = sse.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  const readUntil = async (needle) => {
    while (!buf.includes(needle)) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value);
    }
    assert.ok(buf.includes(needle), `SSE missing ${needle}: ${buf.slice(0, 200)}`);
  };
  await readUntil("event: state");
  const post = await fetch(base + "/control", { method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ type: "uisync", ui: { mfdSoft: 3 }, from: "a" }) });
  assert.equal((await post.json()).ok, true);
  await readUntil('"mfdSoft":3');
  const big = await fetch(base + "/control", { method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ type: "uisync", ui: { pad: "x".repeat(70000) } }) });
  assert.equal(big.status, 413);
  const bad = await fetch(base + "/control", { method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ type: "eval", code: "x" }) });
  assert.equal(bad.status, 400);
  ctrl.abort();
} finally {
  await bridge.close();
}

// AFCS annunciations map from status datarefs (0/1/2).
const ap = mapState({ apServos: 1, fdMode: 2, navStatus: 1, gpssStatus: 2,
  altStatus: 1, vsStatus: 2, vsDial: -500, altBug: 3000 });
assert.equal(ap.afcs.ap, true);
assert.equal(ap.afcs.fd, true);
assert.equal(ap.afcs.rollCoupled, "ROL");
assert.equal(ap.afcs.rollArmed, "GPS");
assert.equal(ap.afcs.pitchCoupled, "VS");
assert.equal(ap.afcs.pitchArmed, "ALTS");
assert.equal(ap.afcs.vsRef, -500);
assert.equal(mapState({}).afcs, undefined);

// Drive mapping: allowlist only, PFD n1 / MFD n3, AFCS on n3.
assert.equal(cmndPacket("sim/GPS/g1000n1_fpl").toString(),
  "CMND\0sim/GPS/g1000n1_fpl\0");
const dref = drefPacket("sim/cockpit/misc/barometer_setting", 29.92);
assert.equal(dref.length, 509);
assert.ok(Math.abs(dref.readFloatLE(5) - 29.92) < 0.001);
const dc = (u, e, a) => driveCommands(u, e, a).map((c) => c.cmd || c.dref);
assert.deepEqual(dc("PFD", { type: "key", control: "FPL" }),
  ["sim/GPS/g1000n1_fpl"]);
assert.deepEqual(dc("MFD", { type: "key", control: "ENT" }),
  ["sim/GPS/g1000n3_ent"]);
assert.deepEqual(dc("PFD", { type: "key", control: "AP" }),
  ["sim/GPS/g1000n3_ap"]); // AFCS bound on MFD in the 172
assert.deepEqual(dc("PFD", { type: "key", control: "AP" }, "n1"),
  ["sim/GPS/g1000n1_ap"]);
assert.deepEqual(dc("MFD", { type: "knob", control: "FMS", ring: "inner", dir: 1 }),
  ["sim/GPS/g1000n3_fms_inner_up"]);
assert.deepEqual(dc("PFD", { type: "knob", control: "COM tuning", ring: "outer", dir: -1 }),
  ["sim/GPS/g1000n1_com_outer_down"]);
assert.deepEqual(dc("PFD", { type: "knob", control: "HDG", ring: "inner", dir: 1 }),
  ["sim/GPS/g1000n3_hdg_up"]);
assert.deepEqual(dc("PFD", { type: "push", control: "HDG" }),
  ["sim/GPS/g1000n3_hdg_sync"]);
assert.deepEqual(dc("MFD", { type: "softkey", control: "SOFTKEY", index: 12 }),
  ["sim/GPS/g1000n3_softkey12"]);
assert.deepEqual(dc("PFD", { type: "key", control: "COM SWAP" }),
  ["sim/GPS/g1000n1_com_ff"]);
assert.deepEqual(dc("PFD", { type: "dblpush", control: "CRS/BARO" }),
  ["sim/cockpit/misc/barometer_setting"]);
// Nothing outside the table, whatever the client asks for.
assert.deepEqual(dc("PFD", { type: "key", control: "sim/operation/quit" }), []);
assert.deepEqual(dc("PFD", { type: "knob", control: "FMS", ring: "inner", dir: 7 }), []);
assert.deepEqual(dc("PFD", { type: "softkey", index: 99 }), []);
assert.deepEqual(dc("PFD", null), []);

// Drive over HTTP: off by default, token-gated when set, packets out.
{
  const sent2 = [];
  const b2 = createBridge({ udpSend: (b) => sent2.push(b), drive: true,
    driveToken: "sekret" });
  const a2 = await b2.listen(0, "127.0.0.1");
  const base2 = `http://127.0.0.1:${a2.port}`;
  const drivePost = (body) => fetch(base2 + "/control", { method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body) });
  try {
    const ev = { type: "drive", unit: "MFD",
      event: { type: "key", control: "FPL" } };
    assert.equal((await drivePost(ev)).status, 403); // no token
    const ok = await drivePost({ ...ev, token: "sekret" });
    assert.equal((await ok.json()).sent, 1);
    const cmnds = sent2.filter((b) => b.toString("ascii", 0, 4) === "CMND");
    assert.equal(cmnds.length, 1);
    assert.equal(cmnds[0].toString(), "CMND\0sim/GPS/g1000n3_fpl\0");
    const h = await (await fetch(base2 + "/health")).json();
    assert.equal(h.drive, true);
    assert.equal(h.driveSent, 1);
  } finally { await b2.close(); }
  // Mirror bridge refuses drive outright.
  const b3 = createBridge({ udpSend: () => {} });
  const a3 = await b3.listen(0, "127.0.0.1");
  try {
    const r = await fetch(`http://127.0.0.1:${a3.port}/control`,
      { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "drive", unit: "PFD",
          event: { type: "key", control: "AP" } }) });
    assert.equal(r.status, 403);
  } finally { await b3.close(); }
}

// Demo mode needs no UDP at all.
const demo = createBridge({ demo: true });
const daddr = await demo.listen(0, "127.0.0.1");
try {
  const h = await (await fetch(`http://127.0.0.1:${daddr.port}/health`)).json();
  assert.equal(h.demo, true);
  assert.equal(h.stale, false);
} finally {
  await demo.close();
}

console.log("ALL PASS (xplane-ipad bridge)");
