# G1000 Trainer (Unofficial)

[![npm](https://img.shields.io/npm/v/g1000-trainer)](https://www.npmjs.com/package/g1000-trainer)
[![licence: MIT](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)

Browser-based G1000 trainer for glass-cockpit practice, built
clean-room against the Pilot's Guides. Two cockpits:

- **Legacy G1000** — Cessna 172S / 182T and Diamond DA40 (IO-360 XLS):
  PFD + MFD, flight plan, procedures, direct-to, radios, GMA 1347 audio
  panel, autopilot, charts, datalink weather, failure modes.
  Live: https://g1000.flyingclub.org/
- **Cirrus Perspective+ (G1000 NXi)** — SR20/SR22/SR22T with GCU 479 /
  GMC 707 controls, at https://g1000.flyingclub.org/perspective/
  (web trainer only; not in the npm package yet).

**Unofficial. Not affiliated with or endorsed by Garmin, Textron/Cessna,
Diamond or Cirrus. Training only — not for navigation.** Names used
nominatively.

![Legacy G1000 PFD and MFD with GMA 1347 audio panel](https://raw.githubusercontent.com/gdickinson/g1000-trainer/main/docs/legacy-pfd-mfd.png)

## What's modelled (legacy)

- **Aircraft as data** — 172S, 182T, DA40 built in; your own config
  object for others (speeds, ASI bands, EIS gauges/pages, fuel,
  performance). DA40 gets its rotary-dial full-page ENGINE display
  (dual-needle OIL/FUEL), corrected strip scales/order, fuel
  dead-zone.
- **Navigation** — flight-plan pages/windows, stored plans and catalog,
  DP/STAR/airways, procedure loading with transitions, approaches flown
  from FAA CIFP data (FAF, missed, LPV/LNAV service levels, turn
  anticipation, holds), altitude restrictions pre-populated from the
  published procedure into FPL/VNV, VNV with TOD, direct-to with
  course/altitude/offset entry, OBS/SUSP, parallel track.
- **Map** — Navigation Map with Map Setup groups, Auto Zoom, pointer
  info box, Measure Bearing/Distance, track/wind vectors, selected-
  altitude arc, fuel range rings and Profile View; topography and
  terrain in the guide's colours, airspace drawn along the FAA's own
  arcs with alerts, airport size classes and range gates (Guide
  Table 5-2), runway-aligned symbols, DOF obstacles, VOR subtypes and compass roses, MUTCD interstate shields
  (US/state routes get their own glyphs), XM METAR flags, priority
  label declutter. Airport maps open fitted to all runways.
- **Pages** — WPT (Airport/DP/STAR/APR/WX, Intersection/NDB/VOR/User)
  and NRST with full published frequency lists (ATIS, CLNC DEL,
  Ground, Tower, Approach…), AUX trip planning with computed
  sunrise/sunset, timers, GPS/system status, checklists with
  checkmarks, FliteCharts plates.
- **AFCS / audio** — FD/AP modes with arming and capture annunciation,
  GA go-around, CWS, AP DISC, GMA 1347 audio panel (MIC/receiver
  selection, isolation, playback, DISPLAY BACKUP reversion), and
  synthesized audible annunciations — voice alerts (minimums,
  vertical track, traffic, terrain/TAWS), CAS/altitude/AP tones,
  marker and NAV ident, stall horn (`docs/audible.md`).
- **Flaps** — each type's own selector in the quadrant (Cessna
  UP/10/20/FULL lever with scale pointer, DA40 UP/T/O/LDG switch
  with position lights), handbook detents/Vfe/stall speeds, transit
  time, and drag/lift/pitch/balloon the AP and hand
  flying both feel; overspeed flagged on the selector (the G1000
  has no flap annunciation).
- **Failure modes** — AHRS, magnetometer (HSI Track Mode), ADC, OAT,
  GIA/COM/NAV/GS/GPS/XPDR, AFCS pitch/roll, GEA and per-sensor /
  per-cylinder engine red-X, per-wing fuel quantity, display
  reversion. Instructor Failures panel in the trainer; `fail()` API
  in the package.
- **Synthetic vision** — terrain, Pathways, flight path marker,
  horizon headings, airport signs, runways, obstacles and traffic on
  the PFD, field of view on the MFD, Terrain-SVS alerts (PFD > SYN
  VIS). Terrain is an opt-in package entry point
  (`g1000-trainer/terrain`, USGS/FAA data, 100 NM around KCDW) and
  needs WebGL 2; without it the DA40 falls back to SVT-lite (flat
  ground plane, 1 arc-minute gridlines, no Pathways) and the Cessnas
  have no SYN VIS. Perspective+ has SVT-lite.
- **Weather Data Link** — XM-style product suite (radar, echo tops,
  lightning, cloud tops, SIGMET/AIRMET, fronts, freezing levels,
  county warnings, cyclones) from NOAA/NWS and Iowa State IEM open
  sources, with legends, ages and Weather Setup, on the nav map,
  inset, WX page and Perspective+. Live fetch is opt-in in the
  package; offline it is labelled SAMPLE DATA.

![DA40 rotary-dial ENGINE page](https://raw.githubusercontent.com/gdickinson/g1000-trainer/main/docs/da40-engine.png)

![DA40 synthetic vision on the PFD](https://raw.githubusercontent.com/gdickinson/g1000-trainer/main/docs/da40-svt-pfd.png)

Known limits are labelled in-sim and in the docs: regional data
(KCDW area), static FAA cycle, no SafeTaxi, some weather products
(icing/turbulence/AIREP/TFR) only with [a server of the host's own](#tfrs-aireps-icing-and-turbulence-optional),
Perspective+ candidate pages and SR22 numerics still being verified
against the real thing.

## Embed in your app (npm)

The legacy PFD/MFD displays are published as a package for downstream
apps — flight-review tools, lesson players, panel builders — no
copy-pasting:

```sh
npm install g1000-trainer
```

```html
<div id="pfd"></div>
<div id="mfd"></div>
```

```js
import { createG1000 } from "g1000-trainer";

const g = createG1000({ aircraft: "172S" });   // "182T", "DA40", or your own config
g.mountPFD(document.getElementById("pfd"));    // creates a 1024×768 canvas
g.mountMFD(document.getElementById("mfd"));

g.setFlightPlan(
  [{ id: "KWITE", lat: 40.92, lon: -74.42 }, "KMMU"],
  { activeLeg: 0 });

// You own the clock: feed flight data, then render. Nothing auto-runs,
// captures the keyboard, or fetches anything on import.
g.setState({ lat: 40.90, lon: -74.40, alt: 1500, hdg: 120, trk: 118,
             pitch: 2, roll: 0, ias: 95, gs: 92, vs: 0 });
g.render();

// Instructor controls are programmatic too:
g.fail("ahrs", true);        // red-X, AP disconnect, alerts
g.audio("COM1 MIC");         // GMA 1347 panel
g.ga();                      // go-around switch
```

Entry points: `g1000-trainer` (with bundled regional nav/map data,
~741 KB gzip), `g1000-trainer/core` (displays only, ~315 KB gzip),
`g1000-trainer/charts` (opt-in approach plates, ~1.97 MB gzip),
`g1000-trainer/terrain` (opt-in synthetic-vision terrain, ~1.12 MB gzip),
`g1000-trainer/global` (CDN classic script, `window.G1000Trainer`).
TypeScript types included; importing in Node/SSR is safe (mounting
needs a DOM). API surface: `setState`/`setFlightPlan`/`addWaypoints`,
`setNavData`/`setNavSource` (nav data of your own, for anywhere),
`setAircraft`/`aircraft`, `softkey`/`key`/`knob`/`afcs`,
`audio`/`ga`/`cws`/`apDisc`, `fail`/`failures`, `step`, optional
`start`/`stop`, `registerCharts`, `registerTerrain`, `setTerrain`
(terrain of your own, for anywhere), opt-in `fetchWeather`, `destroy`. Hosts replaying a flight can feed
`measured` readings, set unknown fields to `null` to leave them out
rather than invented, and supply their own bitmap font faces.

Full API, React example, sizing guidance, licensing notes and migration
guide: [docs/embedding.md](https://github.com/gdickinson/g1000-trainer/blob/main/docs/embedding.md).
Runnable example: [examples/embed.html](https://github.com/gdickinson/g1000-trainer/blob/main/examples/embed.html).
Changes: [CHANGELOG.md](https://github.com/gdickinson/g1000-trainer/blob/main/CHANGELOG.md).
Bugs and API requests: [GitHub issues](https://github.com/gdickinson/g1000-trainer/issues).

### TFRs, AIREPs, icing and turbulence (optional)

Their sources are public, but no web page may read them (no CORS), so
they are N/A. A small server of your own can read them for the page:
TFRs are then drawn on every map and reviewed with the pointer, and
AIREPs, icing and turbulence are on the weather page. Off by default;
without `server` nothing is asked for.

```js
g.fetchWeather({ server: "/api/wx" });   // again every ten minutes or so
```

An example server, without dependencies, is in
[examples/weather-server](https://github.com/gdickinson/g1000-trainer/tree/main/examples/weather-server)
(Node 22 or newer; it also runs as a Vercel or Netlify function):

```sh
node examples/weather-server/serve.js    # then { server: "http://localhost:8787/" }
```

What it has to answer: [docs/embedding.md](https://github.com/gdickinson/g1000-trainer/blob/main/docs/embedding.md#weather-no-page-can-read).

### Charts of every airport (optional)

`g1000-trainer/charts` has those of KCDW, KTEB and KHPN. A host can bring
its own instead, one at a time, when they are looked at:

```js
g.registerCharts({ CHARTS, image: pdf => ready.get(pdf) ?? null }); // null: on its way; false: can't be had
```

[examples/chart-server](https://github.com/gdickinson/g1000-trainer/tree/main/examples/chart-server)
gets them from the FAA, each as the PDF it is published in.

## Run / build the trainer
    node app/harness.mjs
    node tools/build-demo.mjs /tmp/index.html --variant=public
Open the built file, click to start. It opens with the autopilot
engaged, direct to APART (the IAF) for the RNAV (GPS) RWY 22 at
Caldwell, approach armed; power, flaps and bugs are the pilot's.
No install, no server required.
![Cirrus Perspective+ PFD and MFD](https://raw.githubusercontent.com/gdickinson/g1000-trainer/main/docs/perspective-plus.png)

Perspective+ builds to `/perspective/` in the hosted demo; see
[docs/perspective-plus.md](https://github.com/gdickinson/g1000-trainer/blob/main/docs/perspective-plus.md)
for its spec, inventory and provenance labels.

## Contributors

Built by Guy Dickinson with extensive contributions from
[Antoine Moreau](https://github.com/antoinemor) — approaches flown
from CIFP, flight-plan pages and procedure loading, VNV/DTO/holds,
map and PFD fidelity fixes across dozens of PRs.

## Clean-room assets
Symbology originally redrawn as vector paths; bitmap fonts generated from
Noto Sans Condensed SemiBold and Inconsolata outlines (SIL OFL 1.1, see
licenses/) at native pixel sizes with functional advance metrics;
Perspective+ uses a clean-room condensed glyph atlas on the same basis.
No proprietary bitmaps, fonts, sounds, databases or code are included.
Contributions must not add any —
see [CONTRIBUTING.md](https://github.com/gdickinson/g1000-trainer/blob/main/CONTRIBUTING.md).

## Data
FAA CIFP/NASR/d-TPP (public domain, cycle 2026-12-24, may be stale) and
FAA Digital Obstacle File (public domain, DOF 2026-11-22, obstacles
>=200 ft AGL within 100 NM of KCDW),
USGS 3D Elevation Program (public domain, 9 arc-seconds, same area),
Natural Earth (public domain), IEM/NOAA/NWS, Open-Meteo (CC BY 4.0).
Hosted weather free tiers are non-commercial/educational.
Only through a host's own weather server: FAA TFRs (tfr.faa.gov, no
published terms), NOAA/NWS Aviation Weather Center and NOAA/NCEP DAFS
(public domain).
Offline, weather is a synthetic day, labelled SAMPLE DATA in-sim.

## Licence
MIT (LICENSE). Font OFL 1.1. Data as above (NOTICE).
