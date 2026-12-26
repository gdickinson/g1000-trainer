# Embedding the G1000 displays in your app

`g1000-trainer` is an unofficial, embeddable legacy-G1000 PFD + MFD
(Cessna 172S/182T) for the browser. **Training only — not for
navigation.** Not affiliated with or endorsed by Garmin or
Textron/Cessna; names are used nominatively. Keep that disclaimer
visible wherever you embed it.

## Install

```sh
npm install g1000-trainer
```

No-build / CDN:

```html
<script src="https://cdn.jsdelivr.net/npm/g1000-trainer@0.1.0/dist/index.global.js"></script>
<script>
  const g = window.G1000Trainer.createG1000({ aircraft: "172S" });
</script>
```

Entry points:

| Import | Contents | Size (gzip) |
|---|---|---|
| `g1000-trainer` | Displays + bundled FAA/nav/map data (KCDW region) | ~258 KB |
| `g1000-trainer/core` | Displays only; you supply waypoints/flight plan | ~122 KB |
| `g1000-trainer/charts` | Opt-in FAA chart plates (KCDW/KTEB/KHPN) | ~1.96 MB |
| `g1000-trainer/global` | Classic-script build (`window.G1000Trainer`) | ~258 KB |

Bundled data covers roughly −80…−68.6° lon, 37.7…44.4° lat (FAA
CIFP/NASR + Natural Earth, public domain, static cycle — may be
stale). Outside that region use `/core` plus your own waypoints; the
PFD works anywhere.

## Quick start

```js
import { createG1000 } from "g1000-trainer";

const g = createG1000({ aircraft: "172S" });   // or "182T" (default)
g.mountPFD(document.getElementById("pfd"));    // creates a 1024×768 canvas
g.mountMFD(document.getElementById("mfd"));

g.setFlightPlan(
  [{ id: "KWITE", lat: 40.92, lon: -74.42 },
   { id: "HOSBE", lat: 40.85, lon: -74.40 },
   "KMMU"],                                    // known ids also work
  { activeLeg: 1 });

// You own the clock. Feed flight data and render each frame:
function frame(sample) {
  g.setState({
    lat: sample.lat, lon: sample.lon,
    alt: sample.altFt, hdg: sample.hdg, trk: sample.trk,
    pitch: sample.pitch, roll: sample.roll,
    ias: sample.iasKt, gs: sample.gsKt, vs: sample.vsFpm,
  });
  g.render();
}
```

Nothing runs on import or construction: no animation loop, no
keyboard listeners, no network fetches, no globals. Multiple
instances on one page are fully isolated. Call `g.destroy()` on
unmount (React/Vue/etc. cleanup) — it stops the optional loop and
removes canvases it created (a canvas you supplied is left in place);
the instance should not be reused afterwards.

Importing the package in Node or during SSR is safe; only mounting
and rendering need a DOM/canvas. TypeScript declarations ship with
the package (`index.d.ts`, `charts.d.ts`).

### React

```jsx
import { useEffect, useRef } from "react";
import { createG1000 } from "g1000-trainer";

export function G1000Panels({ sample }) {
  const pfdRef = useRef(null), mfdRef = useRef(null), gRef = useRef(null);

  useEffect(() => {
    const g = createG1000({ aircraft: "172S" });
    g.mountPFD(pfdRef.current);
    g.mountMFD(mfdRef.current);
    gRef.current = g;
    return () => g.destroy();
  }, []);

  useEffect(() => {           // host owns the clock
    const g = gRef.current;
    if (!g || !sample) return;
    g.setState(sample);
    g.render();
  }, [sample]);

  return (<div style={{ display: "flex", gap: 16 }}>
    <div ref={pfdRef} style={{ flex: 1 }} />
    <div ref={mfdRef} style={{ flex: 1 }} />
  </div>);
}
```

### Sizing

Each display is natively 1024×768 (4:3). The created canvas gets CSS
`width: 100%`, so size the container and the panel follows; keep the
container at a 4:3 aspect ratio to avoid distortion. For small
panels, keep the 1024×768 backing store and let CSS scale it down —
the bitmap font is drawn at native pixel sizes and stays crisp.
Enlarging the backing store beyond 1024×768 scales the drawing up
(it will not add detail). If you supply your own canvas, set its
`width`/`height` before mounting.

## API

- `createG1000(options?)` — `aircraft` (`"172S" | "182T"`, or a config
  of your own, see [Airplanes](#airplanes)), `charts`
  (the `/charts` module), `flightPlan`, `state`, `deriveTrack`.
- `mountPFD(el)` / `mountMFD(el)` — element (canvas created, CSS
  width 100%) or an existing canvas. Backing store defaults to
  1024×768; if you set a different backing size, rendering scales to
  fit. For small panels, keep the 1024×768 backing store and scale
  with CSS — the bitmap font is drawn at native pixel sizes.
- `render()` — draw both mounted displays once.
  `drawPFD(ctx)` / `drawMFD(ctx)` draw to a context you supply.
- `setState(patch)` — documented fields: `lat, lon, alt` (indicated
  ft), `altTrue` (defaults to `alt`), `hdg, trk, pitch, roll, slip`
  (deg), `ias, tas, gs` (kt), `vs` (ft/min), `hdgBug, altBug, crs`,
  `baro` (inHg), `windDir, windSpd, oat, throttle` (0–1), `paused`,
  `time` (s). Unknown keys pass through to internal state.
- `setFlightPlan(legs, {activeLeg, directTo})` — legs are waypoint
  ids or `{id, lat, lon, name?, kind?, elev?, freq?}` objects.
  `addWaypoints(list)` registers more.
- `setAircraft(idOrConfig)` changes airplane; `aircraft(id)` gives a copy
  of an airplane's config.
- Controls, if your host builds its own bezel:
  `softkey("PFD"|"MFD", 0–11)`, `softkeyLabels(unit)` (12 labels,
  for rendering your own softkey row),
  `key("MENU"|"CLR"|"ENT"|"D→"|"FPL"|"PROC", unit?)`,
  `knob("HDG"|"ALT"|"CRS"|"BARO"|"FMS"|"RANGE"|"NAV"|"COM", delta, {outer, unit, radio})`,
  `afcs("FD"|"AP"|"YD"|"HDG"|"NAV"|"APR"|"BC"|"ALT"|"VS"|"FLC"|"VNV"|"UP"|"DN")`.
- `step(dtSeconds)` — advance the built-in flight model (demo/AP
  servo) instead of feeding external data.
- `start({sim})` / `stop()` — optional `requestAnimationFrame` loop.
  By default it also steps the built-in flight model; pass
  `start({ sim: false })` for a render-only loop while you feed
  `setState` yourself. Returns `false` if already running or rAF is
  unavailable.
- `registerCharts(chartsModule)` — enable chart plates (below).
  Returns the chart airport ids.
- `fetchWeather()` — opt-in live weather, returns
  `Promise<boolean>` (see Licensing). Until called, weather is
  labelled SAMPLE data.
- `state` — the internal state object, as an escape hatch. The
  documented `setState` fields are the stable API; internal shape may
  change in minor releases.

`setState` patches are partial — fields you omit keep their previous
values, so a replay host can send only what changed. A fresh instance
starts airborne near KCDW (2,500 ft, 105 kt, heading north); set
`lat/lon/alt/hdg` (and usually `ias/gs/vs`) before the first
`render()` for a sensible first frame.

CDI/vertical deviation are computed from the active leg geometry and
your position, like the real unit. If your host already knows the
deviation, feed position + leg and it will match; there is no
direct needle override in 0.1.x — open an issue if you need one.

### Charts (opt-in)

Chart plates are a separate, large entry point so they never weigh
down the main bundle:

```js
import * as charts from "g1000-trainer/charts";
g.registerCharts(charts);        // or pass { charts } to createG1000
```

### Troubleshooting

- **Blank/black panel** — `render()` was never called after mounting
  (the host owns the clock), or the container has zero size.
- **Blurry text** — the canvas backing store was shrunk below
  1024×768; keep the native backing store and scale with CSS.
- **Empty MFD map** — you are outside the bundled data region
  (see entry points above); the PFD still works, and `/core` plus
  your own waypoints is the intended route there.
- **Wrong CDI** — deviation follows the active leg; check
  `activeLeg` and that leg coordinates are decimal degrees.

## Airplanes

What differs between airplanes is data, in `app/aircraft.js`: reference
speeds, airspeed ranges, engine gauges and what each engine page shows,
fuel, and the performance the built-in flight model flies with. To add
one, start from the closest and change it:

```js
const g = createG1000();
const mine = { ...g.aircraft("172S"), id: "172R" };
mine.speeds = { vr: 55, vx: 60, vy: 79, vglide: 65 };  // your handbook's
g.setAircraft(mine);        // or createG1000({ aircraft: mine })
```

An incomplete config throws a `TypeError` that names what is missing. The
trainer page starts with an airplane from its address: `?aircraft=172S`.

## Migrating from copy-pasted sources

If you previously vendored `app/*.js` and used the globals: replace
the script tags with the import, `S` with `g.state` (prefer
`g.setState`), `drawPFD(ctx)` with `g.drawPFD(ctx)`, and delete
`main.js`/`mobile.js` (trainer-page chrome). Your host loop replaces
the click-to-start/single-instance machinery.

## Licensing and data terms

Code MIT; bitmap font SIL OFL 1.1 (see `licenses/`); FAA and Natural
Earth data public domain. Weather defaults to labelled SAMPLE data.
`fetchWeather()` uses hosted free tiers (IEM/NOAA, Open-Meteo
CC BY 4.0, RainViewer) whose terms are non-commercial/educational —
check them before enabling live weather in a commercial product, and
keep the attributions in `NOTICE`.

## Versioning

SemVer. The documented API above is the contract; `state` internals
are not. Data-cycle refreshes are minor releases. Pin an exact
version if you ship a training product against specific behaviour.
See [CHANGELOG.md](../CHANGELOG.md).

## Support

Bugs, missing API surface (e.g. a direct CDI override), and data
requests: [GitHub issues](https://github.com/gdickinson/g1000-trainer/issues).
If you embed this in something public, a link back is appreciated
but not required (MIT).
