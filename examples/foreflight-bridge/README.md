# ForeFlight UDP bridge

Bridge for `docs/foreflight.md`: a browser page
cannot send UDP, so this zero-dependency Node process takes
trainer state over HTTP on localhost and emits ForeFlight
simulator packets (`XGPS`/`XATT`/`XTRAFFIC`, UDP port 49002) to
an iPad running ForeFlight Mobile on the same LAN.

```sh
node examples/foreflight-bridge/bridge.mjs          # broadcast
FF_TARGET=192.168.1.42 node examples/foreflight-bridge/bridge.mjs  # one iPad
FF_HOST=0.0.0.0 node examples/foreflight-bridge/bridge.mjs  # accept POSTs
        # from the LAN (bridge on another machine than the browser;
        # anyone on the LAN can then inject a fake ownship)
node examples/foreflight-bridge/test.mjs            # HTTP->UDP self-test
```

Health check: open `http://localhost:8788/state` — JSON with
`posts`/`sent` counts that should climb while the sim runs.

Then in the trainer: click to start, **Instructor → ForeFlight
(UDP bridge) → tick Send to ForeFlight** (bridge URL defaults to
`http://localhost:8788/state`). In ForeFlight Mobile, enable the
**G1000Trainer** simulator source under More → Devices;
ownship/attitude/traffic then follow the trainer. Full Mac/iPad
try-it steps and troubleshooting: `docs/foreflight.md`.

A package host page can post state itself instead, e.g. from the
package API at ~5 Hz:

```js
const S = g1000.state; // escape hatch; angles magnetic in core
setInterval(() => fetch("http://localhost:8788/state", {
  method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({
    lat: S.lat, lon: S.lon, altFt: S.altTrue, gsKt: S.gs,
    trkTrue: S.trk + S.magvar, hdgTrue: S.hdg + S.magvar,
    pitch: S.pitch, roll: S.roll,
    traffic: (S.traffic || []).map(t => ({
      lat: t.lat, lon: t.lon, altFt: t.alt, vsFpm: t.vs, airborne: 1,
      hdgTrue: t.trk + S.magvar, velKt: t.gs, callsign: t.id })),
  }),
}).catch(() => {}), 200);
```

Training only, not for navigation. The bridge binds localhost
for POSTs; anyone who can POST to it can inject a fake ownship
into ForeFlight on your LAN, so run it only when you want that.
