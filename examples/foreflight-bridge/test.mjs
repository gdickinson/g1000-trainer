// End-to-end: POST state over HTTP, capture the emitted packets.
//   node examples/foreflight-bridge/test.mjs
import assert from "node:assert";
import { createBridge, formatXgps, formatXatt, formatXtraffic, icaoFor, validState } from "./bridge.mjs";

// Formatter contract (ForeFlight developer-page shapes).
const s = { lat: 40.8752, lon: -74.2814, altFt: 3000, trkTrue: 347, gsKt: 105, hdgTrue: 350, pitch: 2, roll: -15 };
assert.equal(formatXgps(s), "XGPSG1000Trainer,-74.281400,40.875200,914.4,347.00,54.0");
assert.equal(formatXatt(s), "XATTG1000Trainer,350.00,2.00,-15.00");
assert.equal(
  formatXtraffic({ icao: 168, lat: 33.853973, lon: -118.324867, altFt: 3749.9, vsFpm: -213, airborne: 1, hdgTrue: 68.2, velKt: 126, callsign: "KS6" }),
  "XTRAFFICG1000Trainer,168,33.853973,-118.324867,3749.9,-213.0,1,68.20,126.0,KS6");
assert.equal(icaoFor("N4450C"), icaoFor("N4450C"));
assert.notEqual(icaoFor("N4450C"), icaoFor("N215DP"));
assert.ok(validState(s));
assert.ok(!validState({ ...s, lat: 91 }));
assert.ok(!validState({ ...s, gsKt: "fast" }));
assert.ok(!validState(null));

// Live bridge with injected transport (the dev VM forbids UDP
// sends with EPERM; on a normal machine the default dgram path
// is the same code minus this one-line seam).
const heard = [];
const bridge = createBridge({ staleMs: 1500, sendFn: m => heard.push(m) });
const port = await bridge.listen(0);

const post = body => fetch(`http://127.0.0.1:${port}/state`, {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});

// Health endpoint: browsing to /state must not 404 (a healthy
// bridge looked dead on the Pi, 2027-01-01).
for (const p of ["/", "/state"]) {
  const h = await fetch(`http://127.0.0.1:${port}${p}`);
  assert.equal(h.status, 200, "health " + p);
  const j = await h.json();
  assert.equal(j.ok, true); assert.equal(j.service, "foreflight-bridge");
  assert.equal(j.posts, 0); assert.equal(j.sent, 0); assert.equal(j.lastPostAgeMs, null);
}
let res = await post({ ...s, traffic: [{ lat: 40.9, lon: -74.2, altFt: 4100, vsFpm: 600, airborne: 1, hdgTrue: 280, velKt: 110, callsign: "N4450C" }] });
assert.equal(res.status, 200);
assert.equal(res.headers.get("access-control-allow-private-network"), "true");
res = await post({ ...s, lat: 999 });
assert.equal(res.status, 400);
{
  const j = await (await fetch(`http://127.0.0.1:${port}/state`)).json();
  assert.equal(j.posts, 1, "health counts posts");
  assert.equal(typeof j.lastPostAgeMs, "number");
}

await new Promise(r => setTimeout(r, 1300));
assert.ok(heard.some(m => m === formatXgps(s)), "XGPS heard: " + heard.join(" | "));
assert.ok(heard.filter(m => m.startsWith("XATT")).length >= 4, "XATT ~5 Hz: " + heard.length);
assert.ok(heard.some(m => m.startsWith("XTRAFFICG1000Trainer,") && m.endsWith(",N4450C")), "XTRAFFIC heard");

// Stale state goes silent (no frozen ownship after the tab closes).
await new Promise(r => setTimeout(r, 1600));
const before = heard.length;
await new Promise(r => setTimeout(r, 700));
assert.equal(heard.length, before, "silent when stale");

bridge.close();

// Real dgram path regression: setBroadcast on an unbound socket
// throws EBADF and crashed the bridge on the Pi (2027-01-01) —
// the injected transport above never exercised it. No POST here,
// so nothing is sent (the dev VM forbids UDP sends); bind +
// setBroadcast + health + close is the path that crashed.
{
  const real = createBridge({});
  const p = await real.listen(0);
  const j = await (await fetch(`http://127.0.0.1:${p}/state`)).json();
  assert.equal(j.ok, true, "real-socket bridge health");
  real.close();
}
console.log("foreflight bridge: ALL PASS (" + heard.length + " packets emitted)");
