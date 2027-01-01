# ForeFlight integration — UDP protocol feasibility

Researched 2027-01-01 against ForeFlight's
[Flight Simulator GPS Integration (UDP Protocol)](https://support.foreflight.com/hc/en-us/articles/204115005-Flight-Simulator-GPS-Integration-UDP-Protocol)
(last updated 2024-11-08) and the longer-standing
[network-GPS developer page](https://www.foreflight.com/support/network-gps/).
Analysis plus a tested bridge prototype
(`examples/foreflight-bridge/`); the trainer web shell is **not**
wired to it yet, and nothing here has been verified against a real
iPad running ForeFlight — that is the maintainer's test to run.

## Headline

The protocol is trivial; the transport is the whole problem. A
browser page cannot send UDP, so the hosted trainer can never talk
to ForeFlight directly. A ~150-line zero-dependency host bridge on
the same LAN can: the page (or any package host) POSTs state to it
over HTTP, it rebroadcasts ForeFlight UDP. That prototype is in
`examples/foreflight-bridge/`; its self-test asserts the packet
formatters byte-for-byte and the HTTP-in/timers-out behaviour
with an injected transport (the dev VM forbids UDP sends, EPERM,
so the actual datagram path is the one untested line). The
remaining unknowns are all on the ForeFlight/iPad side: enabling
the simulator source in ForeFlight Mobile, LAN broadcast behaviour
on the user's network, and whether an HTTPS page may POST to a
localhost bridge from the user's browser (see below).

## The protocol (simulator → ForeFlight, one-way)

ASCII, comma-separated, one packet per UDP datagram to port
**49002**, unicast to the iPad or broadcast
(`255.255.255.255`) so every iPad on the network sees it. There is
no return channel: ForeFlight sends nothing back, so this can
never drive the trainer, sync a flight plan, or acknowledge
anything. It makes ForeFlight behave as if the simulator were an
external GPS/AHRS/traffic source — ownship on the ForeFlight map,
attitude for its synthetic vision, traffic targets.

| Packet | Rate | Format |
|---|---|---|
| GPS | 1 Hz, evenly spaced | `XGPS<name>,<lon>,<lat>,<alt m MSL>,<track °true>,<groundspeed m/s>` |
| Attitude | 4–10 Hz, evenly spaced | `XATT<name>,<heading °true>,<pitch ° +up>,<roll ° +right>` |
| Traffic | per target (rate unspecified; 1 Hz assumed) | `XTRAFFIC<name>,<ICAO addr int>,<lat>,<lon>,<alt ft>,<vs fpm>,<airborne 0/1>,<heading °true>,<velocity kt>,<callsign>` |

Examples from ForeFlight's developer page:
`XGPSMy Sim,-80.11,34.55,1200.1,359.05,55.6`,
`XATTMy Sim,180.2,0.1,0.2`,
`XTRAFFICMy Sim,168,33.85397339,-118.32486725,3749.9,-213.0,1,68.2,126.0,KS6`.
Note the traps: GPS is **lon before lat**, altitude in **metres**,
groundspeed in **m/s**, track/heading **true** — while traffic
altitude is **feet** and velocity **knots**. `<name>` is a free
simulator label glued to the tag (`XGPSG1000Trainer`); ForeFlight
Mobile must have that simulator source enabled (More → Devices)
before it shows the data.

## Why the browser can't do it alone

- No web API sends raw UDP: `fetch`/WebSocket are TCP, WebRTC
  data channels are DTLS/SCTP to a negotiated peer, WebTransport
  is QUIC. None can emit a plain datagram to `255.255.255.255:49002`.
- So `g1000.flyingclub.org` in a tab, by itself, cannot reach an
  iPad on the user's LAN — and shouldn't be able to: a public web
  page spraying UDP at the visitor's LAN would be a security hole.
- The bridge therefore runs on a machine the user controls (the
  sim PC/Mac, a Pi), and the page talks to *it*. Two wrinkles:
  - **Mixed content / Private Network Access.** An HTTPS page
    POSTing to `http://localhost:<port>` is exempt from
    mixed-content blocking in Chrome/Firefox (localhost is a
    potentially-trustworthy origin), but Chrome's Private Network
    Access rules require the bridge to answer the preflight with
    `Access-Control-Allow-Private-Network: true` — the prototype
    does. Safari's behaviour here is unverified `[U]`. A bridge on
    a LAN IP (not localhost) from an HTTPS page is blocked as
    mixed content; keep the bridge on the same machine as the
    browser, or serve the trainer over plain HTTP locally.
  - **Opt-in only.** Nothing should POST state anywhere until the
    user turns it on and names the bridge — same rule as the
    weather host server (`fetchWeather({server})`, build-time
    pinned origin, never a query parameter).

## What the trainer already has

Everything the three packets need is in core state `S` today; no
new modelling:

- GPS: `S.lat`, `S.lon`, `S.altTrue` (geometric/pressure altitude
  integrated by the flight model — the right one for a GPS feed;
  `S.alt` is indicated and baro-dependent), `S.trk` and `S.gs`
  (knots). `S.trk`/`S.hdg` are magnetic; true = magnetic +
  `S.magvar` (east-positive, WMM-backed since #216).
- Attitude: `S.hdg` (+ magvar), `S.pitch`, `S.roll`.
- Traffic: `S.traffic[]` targets carry `lat`, `lon`, `alt` (ft),
  `vs` (fpm), `trk` (magnetic), `gs` (kt), `id` (callsign-ish).
  No ICAO address exists — the bridge synthesises a stable integer
  per callsign; ForeFlight only needs it to tell targets apart.
  Caveat: trainer traffic is sample traffic, so ForeFlight would
  show the same four synthetic targets the MFD does — consistent,
  but worth labelling in the UI if this ships.

Conversions live in the bridge prototype, not the core: ft→m
(×0.3048), kt→m/s (×0.514444), magnetic→true is the sender's job
(the bridge takes true values; the page snippet in the bridge
README adds `S.magvar`).

## The bridge prototype

`examples/foreflight-bridge/bridge.mjs` — zero-dependency Node,
same spirit as `examples/weather-server/`:

```
browser/host --POST /state JSON @ ~5 Hz--> bridge --UDP 49002--> iPad(s)
```

- Accepts `{lat, lon, altFt, trkTrue, gsKt, hdgTrue, pitch, roll,
  traffic:[{icao?, lat, lon, altFt, vsFpm, airborne, hdgTrue,
  velKt, callsign}]}`; validates ranges, drops malformed posts.
- Emits `XGPS` at 1 Hz, `XATT` at 5 Hz, one `XTRAFFIC` per target
  at 1 Hz, evenly spaced from timers (not per-POST), so packet
  cadence is independent of the page's frame rate.
- Stops sending after 3 s without a POST, so closing the tab
  doesn't leave a frozen ownship in ForeFlight.
- Target defaults to broadcast `255.255.255.255:49002`;
  `FF_TARGET=<iPad IP>` for unicast (some networks/APs filter
  broadcast; unicast is the fallback and the debugging tool).
- `node examples/foreflight-bridge/test.mjs` runs it against a
  local UDP listener and asserts the exact datagrams.

A package host that isn't a browser (Electron/Tauri/Node) doesn't
need the HTTP hop at all: import the packet formatters from the
bridge module, or send the three strings with `dgram` directly —
the format table above is the whole contract.

## Reverse direction (not ForeFlight, but free)

The same packets are what X-Plane broadcasts when its
ForeFlight/EFB output is enabled, so a bridge variant could
*listen* on 49002 and feed position/attitude into the trainer via
`setState()` — a poor-man's external-display mode without the Web
API (see `docs/sim-integration.md`). It carries no airspeed,
engine, radios or flight plan, so it can only ever be a moving-map
mirror, never a full state source. Not prototyped; noted because
the listener is ~30 lines once the bridge exists.

## Risks / unknowns

- **Unverified against real ForeFlight.** Packet shapes are from
  ForeFlight's own docs and the test asserts them byte-for-byte,
  but acceptance (source enabling, name matching, precision
  tolerances, traffic rate) needs the maintainer's iPad. The
  support article says lat/lon "up to 3 decimals" while its own
  traffic example carries 8 — the prototype sends 6 and treats
  the article's precision notes as guidance, not limits `[U]`.
- **LAN reality:** AP client isolation, broadcast filtering, and
  iPad sleep all silently eat UDP. Unicast + a packet counter in
  the bridge log is the diagnostic path.
- **Safari/localhost POST** from the hosted HTTPS page is
  unverified `[U]`; Chrome/Firefox should work with the PNA
  preflight header.
- **Security posture:** the bridge binds HTTP on the LAN and
  rebroadcasts whatever it is POSTed. It must stay opt-in,
  user-run, and clearly labelled training-only — anyone on the
  LAN could otherwise inject a fake ownship into ForeFlight.
  Binding to localhost by default (prototype does) keeps the
  POST side off the LAN; only the UDP side broadcasts.
- ForeFlight is a trademark of its owner; this is an
  interoperability note, not an affiliation, same disclaimer as
  the rest of the trainer. Training only, not for navigation.

## Rough scope to ship

Bridge prototype: done (this PR). Wiring the web shell (opt-in
toggle + bridge URL field + 5 Hz state POST + status readout):
an evening, plus maintainer iPad verification. Package docs
mention: with the shell wiring. Reverse listener: an hour on top
of the bridge if wanted.
