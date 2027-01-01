# One or two iPads as PFD/MFD for X-Plane

Prototype in `examples/xplane-ipad/`. Unofficial training aid —
not for navigation, not affiliated with Garmin or Laminar.

![Both displays, demo flight](xplane-ipad/ipad-both-demo.png)

## Verdict

Yes, and no native code. The iPads run the ordinary package
displays in Safari; a small zero-dependency Node bridge on the sim
machine (or any LAN machine) feeds them. One iPad shows both
displays (`/both`), two iPads show one each (`/pfd`, `/mfd`) and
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
```

- **Transport in:** RREF subscriptions, float32 values, attitude/
  position/tapes at 30 Hz, engine/radios slower. Chosen over the
  Web API because it is LAN-capable (bridge need not be the sim
  machine), faster than the Web API's ~10 Hz changed-only stream,
  and needs no per-session ID lookup. The Web API remains the
  better choice if/when commands and writes are added from the
  same machine (typed values, command activation); RREF's sibling
  DREF/CMND can also write/fire, unauthenticated, which is why
  this prototype writes nothing.
- **Transport out:** Server-Sent Events, not WebSockets — one-way
  state push is all the displays need, SSE is native in Safari,
  auto-reconnects, and keeps the bridge dependency-free. Control
  events go back as small POSTs. State push at 20 Hz with light
  client-side attitude smoothing; render on rAF. Expected added
  latency is tens of milliseconds on home Wi-Fi — fine for tapes
  and map, and the reason attitude is subscribed at 30 Hz.
- **Mirror mode (v1):** X-Plane's own G1000/autopilot/FMS fly;
  the iPads display its state (position, attitude, tapes, bugs,
  radios, engine, CDI/GS as measured readings). Touch controls
  drive the local display instance (pages, softkeys, map range)
  and their UI state is relayed so both iPads agree, but they do
  not yet change
  anything in the sim. The page therefore starts with no flight
  plan and no FD annunciations of its own.

## Try it

```sh
npm run build                                   # once
node examples/xplane-ipad/bridge.mjs --demo     # synthetic flight, no sim
# or, with X-Plane running (Settings > Network: UDP port 49000):
node examples/xplane-ipad/bridge.mjs
```

On each iPad, same Wi-Fi: `http://<sim-machine-LAN-IP>:8790/pfd`
and `.../mfd` (or `.../both` on one iPad; `?aircraft=172S|182T|DA40`
picks the type). Add to Home Screen for a full-screen app feel;
the page requests a wake lock and has a Fullscreen button.
`http://<sim-machine>:8790/health` shows demo/stale/packet counts;
the status line on the page says DEMO, live, or NO X-PLANE DATA.

Env: `PORT` (8790), `XP_HOST` (127.0.0.1 — set to the sim's LAN IP
if the bridge runs elsewhere), `XP_PORT` (49000).

Security: the bridge binds the LAN so iPads can reach it; anyone
on the LAN can view the displays and relay touch events while it
runs. It never writes to X-Plane. Stop it with Ctrl-C when done.
macOS may ask to allow incoming connections for Node the first
time — allow it, or the iPads will not connect.

## Data mapping

`DATAREFS` + `mapState()` in `bridge.mjs` are the schema: 57
datarefs covering position/attitude/tapes, bugs, baro/OAT/wind,
COM/NAV active+standby, CDI/GS deviation, engine (RPM/MP/FF/oil/
per-cylinder CHT/EGT/fuel/volts) and levers. Conversions pinned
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

1. **Verify on the maintainer's install** — dataref names/units
   above, real latency/feel on iPads, macOS firewall prompt.
2. **AP/FD annunciation mirror** from
   `sim/cockpit2/autopilot/*_status` datarefs, and the sim's
   flight plan (external hosts cannot read the FMS plan; options
   are our own FPL entry on the iPad, a `.fpl` drop, or the
   plugin-only FMS API).
3. **Drive mode:** radio tuning, bugs and AFCS keys from the iPad
   back into the sim (DREF/CMND, or Web API PATCH/commands from
   the sim machine), with one owner per subsystem so the two
   FMSs never fight. This is the step that makes the iPads a
   panel rather than a repeater, and it needs the LAN-write
   security question answered first (anyone on the LAN could
   retune the sim).
4. Audio panel (centre stack) as a third mountable unit, and
   package the bridge as a single executable so Node is not a
   prerequisite. (Bezel-grade touch itself is done: full units.)
5. Failures both ways (`sim/operation/failures/*` ↔ `fail()`),
   traffic, and US-wide tile data on the MFD (the page currently
   uses the package's bundled region).

Sources: X-Plane Web API (developer.x-plane.com, 12.1.1+,
localhost-only, ~10 Hz), UDP RREF/DREF/CMND on port 49000
(Settings > Network), package API in `docs/embedding.md`,
transport analysis in `docs/sim-integration.md`.
