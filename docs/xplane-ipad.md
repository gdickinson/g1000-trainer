# One or two iPads as PFD/MFD for X-Plane

Prototype in `examples/xplane-ipad/`. Unofficial training aid —
not for navigation, not affiliated with Garmin or Laminar.

![Both displays, demo flight](xplane-ipad/ipad-both-demo.png)

![iPad MFD driving X-Plane live, sim on the laptop behind](xplane-ipad/ipad-drive-live.jpg)

*Verified live on the maintainer's install, 2027-01-01: one iPad
in `/swipe` mode showing the full-bezel MFD in drive mode
(status line: "X-Plane live · DRIVE"), commanding the Laminar
172 running in X-Plane on the laptop behind it. Mirror, drive
and swipe all confirmed working end to end; the photo is the
maintainer's own, EXIF stripped.*

## Verdict

Yes, and no native code. The iPads run the ordinary package
displays in Safari; a small zero-dependency Node bridge on the sim
machine (or any LAN machine) feeds them. One iPad shows both
displays (`/both` side by side, or `/swipe` for one fullscreen
unit at a time — swipe left/right on the display to switch
PFD ↔ MFD), two iPads show one each (`/pfd`, `/mfd`) and
stay in sync. Each shows a **full bezel unit** — the trainer's own
chrome (dual concentric knobs, AFCS and right-hand keys, the 12
softkeys, labels and screws), mounted with the package's
`mountUnit()` + `g1000-trainer/bezel.css`, the same `buildUnit()`
and CSS the web trainer uses, scaled to the iPad screen. No
redrawn softkey row: what you touch is the real bezel, and a touch
on either iPad relays its UI state (pages, menus, bugs) through
the bridge so the other walks the same menus.

## Why a bridge is unavoidable

- An iPad browser cannot send or receive UDP, so it cannot talk
  X-Plane's RREF/DREF/CMND protocol (UDP 49000) directly.
- X-Plane's Web API (12.1.1+, REST + WebSocket on
  `localhost:8086`) answers only on the sim machine itself, so an
  iPad cannot reach it either.
- Therefore something on the LAN must translate. The bridge is
  that something; it is also where unit/sign conversion lives,
  once, instead of in every display.

Alternatives considered: Sidecar/Duet-style second-monitor apps
(then the iPad is just a monitor for a desktop window — works
today with the web trainer, but no touch bezel and the sim
machine renders everything); AirPlay mirroring (same, plus
latency); a native X-Plane plugin with CEF devices (puts displays
in the 3D cockpit — see `docs/sim-integration.md` — but native
build matrix and it does not put anything on an iPad); a native
iPad app speaking RREF itself (App Store/TestFlight overhead for
what Safari already renders).

## Architecture

```
X-Plane --UDP RREF 30 Hz--> bridge.mjs (sim machine, Node, no deps)
                              |  mapState(): datarefs -> setState patch
                              |  HTTP page + SSE state @ 20 Hz
                    +---------+---------+
                 iPad /pfd           iPad /mfd
                 (full bezel PFD)    (full bezel MFD)
                    \__ POST /control (UI state) relayed __/
                    \__ POST /control (drive) -> CMND/DREF __/  (--drive)
```

- **Transport in:** RREF subscriptions, float32 values, attitude/
  position/tapes at 30 Hz, engine/radios slower. Chosen over the
  Web API because it is LAN-capable (bridge need not be the sim
  machine), faster than the Web API's ~10 Hz changed-only stream,
  and needs no per-session ID lookup. Drive mode writes via
  RREF's siblings CMND (fire a command) and DREF (write a
  dataref), also unauthenticated UDP — which is why drive is
  opt-in, allowlisted and optionally token-gated (below).
- **Transport out:** Server-Sent Events, not WebSockets — one-way
  state push is all the displays need, SSE is native in Safari,
  auto-reconnects, and keeps the bridge dependency-free. Control
  events go back as small POSTs. State push at 20 Hz with light
  client-side attitude smoothing; render on rAF. Expected added
  latency is tens of milliseconds on home Wi-Fi — fine for tapes
  and map, and the reason attitude is subscribed at 30 Hz.
- **Mirror mode (default):** X-Plane's own G1000/autopilot/FMS
  fly; the iPads display its state (position, attitude, tapes,
  bugs, radios, engine, CDI/GS as measured readings, AP
  annunciations from the sim's status datarefs). Touch controls
  drive the local display instance (pages, softkeys, map range)
  and their UI state is relayed so both iPads agree, but nothing
  is written to the sim. The page starts with no flight plan of
  its own.
- **Drive mode (`--drive`):** every bezel interaction is also
  forwarded to the sim as its own G1000 bezel commands over UDP
  CMND — `sim/GPS/g1000n1_*` for the PFD, `g1000n3_*` for the MFD
  (n2 is the copilot PFD). Radios (tune/swap/1-2/volume), HDG/ALT/
  CRS/BARO bugs, RANGE/pan, AFCS keys, softkeys, FMS knob and
  FPL/PROC/D→/MENU/CLR/ENT all command the sim, so flight-plan
  and procedure entry on the iPad drives the sim's FMS. The page
  reports touches semantically via `mountUnit`'s
  `onControlEvent`; the bridge maps them through a fixed
  allowlist table (`driveCommands()`) — a client can never supply
  a command string. AFCS keys and the HDG/ALT knobs go to the
  unit the aircraft binds them on: the default 172 binds the MFD
  (n3, the default here); `XP_AFCS_UNIT=n1` for aircraft binding
  the PFD. BARO STD (double-push CRS/BARO) has no G1000 command,
  so it writes the barometer setting dataref directly (DREF).
  The sim stays truth for guidance, bugs, radios and
  annunciations (its patch wins on the displays); the iPad's
  local pages/menus walk the same keystrokes, so its FPL page can
  differ from the sim's if the two started out of sync — the
  sim's plan is the one being flown.

## Try it

```sh
npm run build                                   # once
node examples/xplane-ipad/bridge.mjs --demo     # synthetic flight, no sim
# or, with X-Plane running (Settings > Network: UDP port 49000):
node examples/xplane-ipad/bridge.mjs            # mirror only
node examples/xplane-ipad/bridge.mjs --drive    # iPads command the sim
```

On each iPad, same Wi-Fi: `http://<sim-machine-LAN-IP>:8790/pfd`
and `.../mfd` (or `.../both` side by side / `.../swipe`
fullscreen-swipe on one iPad; `?aircraft=172S|182T|DA40`
picks the type). Add to Home Screen for a full-screen app feel;
the page requests a wake lock and has a Fullscreen button.
`http://<sim-machine>:8790/health` shows demo/stale/packet counts;
the status line on the page says DEMO, live, or NO X-PLANE DATA.

Env: `PORT` (8790), `XP_HOST` (127.0.0.1 — set to the sim's LAN IP
if the bridge runs elsewhere), `XP_PORT` (49000), `XP_DRIVE=1`
(same as `--drive`), `XP_DRIVE_TOKEN` (optional shared secret;
the page must be opened with `?token=…` to drive),
`XP_AFCS_UNIT=n1|n3` (default n3).

Security: the bridge binds the LAN so iPads can reach it; anyone
on the LAN can view the displays and relay touch events while it
runs. Mirror mode never writes to X-Plane. Drive mode is opt-in
precisely because then anyone on the LAN who can POST to the
bridge can work the sim's panel — mitigations are the fixed
command allowlist (no client-supplied command strings), a drive
rate limit, and the optional token. On a home LAN with the token
set this is a reasonable posture; do not port-forward it. Stop
it with Ctrl-C when done. macOS may ask to allow incoming
connections for Node the first time — allow it, or the iPads
will not connect.

## Data mapping

`DATAREFS` + `mapState()` in `bridge.mjs` are the schema: 71
datarefs covering position/attitude/tapes, bugs, baro/OAT/wind,
COM/NAV active+standby, CDI/GS deviation, engine (RPM/MP/FF/oil/
per-cylinder CHT/EGT/fuel/volts), levers and AP annunciation
status (servos/FD/heading/NAV/APR/BC/ALT/VS/FLC/GS/GPSS/VNAV). Conversions pinned
and unit-tested: metres→feet (geometric altitude; indicated comes
from the pilot altimeter dataref), m/s→knots, Hz→MHz, kg→gal
(avgas), °C→°F, true→magnetic via the sim's variation, dots→
full-scale CDI. Only received fields are patched, so a dataref an
aircraft lacks leaves the display value alone instead of zeroing
it. Below 5 kt groundspeed, track is pinned to heading: the sim's
`hpath` is the direction of a near-zero velocity vector when
parked, so it swings wildly on jitter and would swing the
track-up map and HSI track pointer with it. Engine temperatures
needed care, verified live against the Laminar 172 (2027-01-01):
the `*_deg_C` datarefs are per engine and their units depend on
the aircraft despite the name (Fahrenheit on the 172, so oil temp
read 310 °F after a Celsius conversion and flashed off-scale);
per-cylinder CHT/EGT come from the XP12 `*_CYL_deg_cel` arrays
(always Celsius, all 12 slots populated — the page trims to the
type's cylinder count), oil temp converts only when the
aircraft's `acf_oilT_is_C` flag says Celsius, RPM comes from
`engine_speed_rpm` (`ENGN_RPM` reads 0 on the 172), and the sim's
magnetic variation is west-positive where `setState` wants
east-positive. Marked `[U]` in code, to verify against a live
install: wind dataref names/units, HSI OBS dataref, fuel-flow
unit, CDI dots-to-full-scale.

## Not yet / next steps, in order

1. ~~**Verify on the maintainer's install**~~ — done
   2027-01-01 (photo above): mirror, drive and `/swipe`
   confirmed live against the Laminar 172; the parked-track and
   engine-unit fixes in "Data mapping" came out of that session.
   Remaining `[U]` items above (wind/OBS datarefs, fuel-flow
   unit, CDI scaling, RANGE direction) still want a check
   against other aircraft.
2. **Flight-plan mirror:** external hosts cannot read the sim's
   FMS plan, so the iPad map/FPL page cannot yet show the route
   being flown (options: our own FPL entry mirrored locally, a
   `.fpl` drop, or the plugin-only FMS API). Drive mode already
   lets the iPad enter the plan into the sim.
3. Audio panel (centre stack) as a third mountable unit, and
   package the bridge as a single executable so Node is not a
   prerequisite. (Bezel-grade touch itself is done: full units.)
4. Failures both ways (`sim/operation/failures/*` ↔ `fail()`),
   traffic, and US-wide tile data on the MFD (the page currently
   uses the package's bundled region).

Sources: X-Plane Web API (developer.x-plane.com, 12.1.1+,
localhost-only, ~10 Hz), UDP RREF/DREF/CMND on port 49000
(Settings > Network), package API in `docs/embedding.md`,
transport analysis in `docs/sim-integration.md`.
