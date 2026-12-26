# G1000 Trainer (Unofficial)

[![npm](https://img.shields.io/npm/v/g1000-trainer)](https://www.npmjs.com/package/g1000-trainer)
[![licence: MIT](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)

Browser-based legacy G1000 trainer for Cessna 172S/182T glass-cockpit practice:
programmable PFD + MFD, flight plan, procedures, direct-to, radios, autopilot,
charts and datalink weather. Live: https://g1000.flyingclub.org/

**Unofficial. Not affiliated with or endorsed by Garmin or Textron/Cessna.
Training only — not for navigation.** Names used nominatively.

![PFD and MFD embedded in a host page](https://raw.githubusercontent.com/gdickinson/g1000-trainer/main/docs/embed-example.png)

## Embed in your app (npm)

The PFD/MFD displays are published as a package for downstream apps —
flight-review tools, lesson players, panel builders — no copy-pasting:

```sh
npm install g1000-trainer
```

```html
<div id="pfd"></div>
<div id="mfd"></div>
```

```js
import { createG1000 } from "g1000-trainer";

const g = createG1000({ aircraft: "172S" });   // or "182T"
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
```

Entry points: `g1000-trainer` (with bundled regional nav/map data),
`g1000-trainer/core` (displays only, ~122 KB gzip), `g1000-trainer/charts`
(opt-in approach plates), `g1000-trainer/global` (CDN classic script,
`window.G1000Trainer`). TypeScript types included; importing in Node/SSR
is safe (mounting needs a DOM).

Full API, React example, sizing guidance, licensing notes and migration
guide: [docs/embedding.md](https://github.com/gdickinson/g1000-trainer/blob/main/docs/embedding.md).
Runnable example: [examples/embed.html](https://github.com/gdickinson/g1000-trainer/blob/main/examples/embed.html).
Changes: [CHANGELOG.md](https://github.com/gdickinson/g1000-trainer/blob/main/CHANGELOG.md).
Bugs and API requests: [GitHub issues](https://github.com/gdickinson/g1000-trainer/issues).

## Run / build the trainer
    node app/harness.mjs
    node tools/build-demo.mjs /tmp/index.html --variant=public
Open the built file, click to start. No install, no server required.

## Clean-room assets
Symbology originally redrawn as vector paths; bitmap font generated from
Noto Sans Condensed SemiBold outlines (SIL OFL 1.1, see licenses/) at native
pixel sizes with functional advance metrics; optional second face from
Inconsolata (SIL OFL 1.1). No proprietary bitmaps, fonts,
sounds, databases or code are included. Contributions must not add any —
see [CONTRIBUTING.md](https://github.com/gdickinson/g1000-trainer/blob/main/CONTRIBUTING.md).

## Data
FAA CIFP/NASR/d-TPP (public domain, cycle 2026-11-26, may be stale),
Natural Earth (public domain), IEM/NOAA/NWS, Open-Meteo (CC BY 4.0),
RainViewer. Hosted weather free tiers are non-commercial/educational.
Lightning/cloud-top products are synthetic SAMPLE data, labelled in-sim.

## Licence
MIT (LICENSE). Font OFL 1.1. Data as above (NOTICE).
