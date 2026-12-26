# G1000 Trainer (Unofficial)

Browser-based legacy G1000 trainer for Cessna 172S/182T glass-cockpit practice:
programmable PFD + MFD, flight plan, procedures, direct-to, radios, autopilot,
charts and datalink weather. Live: https://g1000.flyingclub.org/

**Unofficial. Not affiliated with or endorsed by Garmin or Textron/Cessna.
Training only — not for navigation.** Names used nominatively.

## Run / build
    node app/harness.mjs
    node tools/build-demo.mjs /tmp/index.html --variant=public
Open the built file, click to start. No install, no server required.

## Embed in your app (npm)
The PFD/MFD displays are published as a package for downstream apps —
flight-review tools, lesson players, panel builders — no copy-pasting:

    npm install g1000-trainer

```js
import { createG1000 } from "g1000-trainer";
const g = createG1000({ aircraft: "172S" });
g.mountPFD(el1); g.mountMFD(el2);
g.setFlightPlan([{ id: "KWITE", lat: 40.92, lon: -74.42 }, "KMMU"], { activeLeg: 0 });
g.setState({ lat, lon, alt, hdg, trk, pitch, roll, ias, gs, vs });
g.render(); // host owns the clock; nothing auto-runs or fetches
```

Entry points: `g1000-trainer` (with bundled regional data),
`g1000-trainer/core` (displays only), `g1000-trainer/charts` (opt-in
plates), `g1000-trainer/global` (CDN script). Full API, licensing
notes and migration guide: [docs/embedding.md](docs/embedding.md).
Runnable example: [examples/embed.html](examples/embed.html).

## Clean-room assets
Symbology originally redrawn as vector paths; bitmap font generated from
Noto Sans Condensed SemiBold outlines (SIL OFL 1.1, see licenses/) at native
pixel sizes with functional advance metrics. No proprietary bitmaps, fonts,
sounds, databases or code are included. Contributions must not add any —
see CONTRIBUTING.md.

## Data
FAA CIFP/NASR/d-TPP (public domain, cycle 2026-11-26, may be stale),
Natural Earth (public domain), IEM/NOAA/NWS, Open-Meteo (CC BY 4.0),
RainViewer. Hosted weather free tiers are non-commercial/educational.
Lightning/cloud-top products are synthetic SAMPLE data, labelled in-sim.

## Licence
MIT (LICENSE). Font OFL 1.1. Data as above (NOTICE).
