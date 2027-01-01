# Flight-sim integration — X-Plane architecture (future work)

Note for a future contributor. The maintainer has X-Plane but not
MSFS, and no motion sim to test against, so this is analysis,
not a roadmap commitment. Researched 2026-12-28 against X-Plane
12.4.4 / SDK 440.

## Headline: X-Plane now hosts HTML avionics

Since X-Plane 12.4.4 (SDK 440, Nov 2026) a plugin can create a
cockpit device whose screen is a CEF web view
(`xplm_WindowContentTypeBrowser` via `XPLMCreateAvionicsEx`),
shown in the 3D cockpit (via `ATTR_cockpit_device` in the
aircraft OBJ) and as pop-up/pop-out windows, subject to cockpit
lighting/power. The page loads from `file:` or URL
(`XPLMAvionicsSetURL`); JS calls into the plugin as
`xplane.<name>(arg)` → Promise of JSON
(`XPLMAvionicsAddBrowserFunction`, registered before navigation);
the plugin pushes into the page with `XPLMAvionicsInjectScript`.
That removes the old "C plugin shim hosting a webview, or
renderer port — the expensive path" blocker: our Canvas 2D
PFD/MFD run as-is inside the sim. Caveats: brand-new API (12.4.4
release notes fix greyscale 3D-object rendering, keyboard focus,
cold-and-dark crashes); browser content is valid only for custom
devices, not for overriding the built-in G1000 devices
(`xplm_device_G1000_PFD_1/MFD/PFD_2` overrides are OpenGL /
PanelGraphics only) — so we ship our own device IDs and an
aircraft whose panel references them, or pop-outs only.

## Already there

Display-first package API: mount PFD/MFD canvases, host-owned
render clock, `setState({...})` (attitude, tapes, wind, OAT,
baro, levers, engine incl. per-cylinder, COM/NAV, xpdr, measured
CDI/GS/FD overrides), coordinate flight plans, programmatic
softkeys/knobs/AFCS, failure injection via `fail()`.
Deterministic, no rAF/keyboard hijack unless requested,
instances isolated.

## Transports (pick per deployment)

1. **Native plugin (full integration).** C/C++ `.xpl` per
   platform (win/mac/lin x64; mac universal/arm64), XPLM400+.
   Flight-loop callback reads/writes datarefs by cached handle
   (`XPLMFindDataRef`), fires commands (`XPLMCommandOnce/Begin/
   End`), creates the two CEF devices, bridges state JSON to the
   pages each frame (inject) and bezel/softkey events back
   (browser functions). Only path that puts displays in the 3D
   cockpit and gets FMS/navdb APIs. Cost: native build matrix,
   signing/notarisation on macOS, plugin crash = sim crash.
2. **Local Web API (external display, no plugin).** Since 12.1.1:
   REST + WebSocket at `localhost:8086/api/v3` (datarefs v1,
   commands 12.1.4/v2, v3 in 12.4). Subscribe to dataref values
   (~10 Hz changed-only), PATCH writes, activate commands. IDs
   are per-session; look up by name each connect. Localhost only
   — a browser page on the sim machine (or relay) can drive our
   web build directly. Ideal first prototype: zero native code.
   10 Hz is fine for tapes/map, marginal for attitude — smooth/
   extrapolate client-side.
3. **UDP (legacy/external, LAN).** RREF subscribe / DREF write /
   CMND to port 49000, float32 values, works across machines,
   no strings/arrays/acks. Superseded by the Web API on one
   machine; keep as the second-monitor/tablet option.

## Data mapping

- **State in:** `sim/flightmodel/position/*` (lat/lon, elevation,
  theta/phi/psi, mag variation), `sim/cockpit2/gauges/
  indicators/*` (airspeed, altitude, VVI, heading, slip),
  `sim/weather/*` (wind, OAT, baro), `sim/cockpit2/engine/
  indicators/*` + `sim/flightmodel/engine/ENGN_*` (RPM, MP, FF,
  CHT/EGT per cylinder arrays, oil, fuel quantities),
  `sim/cockpit2/radios/actuators/*` (COM/NAV active/standby,
  CDI source, OBS), `sim/cockpit2/autopilot/*` (mode status
  datarefs), transponder, gear/flaps/trim, electrical buses.
  Units/signs must be pinned in a schema table; several are
  metric or true-vs-magnetic traps.
- **Control out, two models:**
  a. *Mirror:* X-Plane's own G1000/autopilot flies; we display
     its state (AP modes from `sim/cockpit2/autopilot/*_status`,
     CDI/GS deviation via measured overrides). Easiest, always
     consistent, but our AFCS/FPL logic is decorative.
  b. *Drive:* our softkeys/knobs write radios and fire
     `sim/GPS/g1000n3_*` / `sim/autopilot/*` commands, flight
     plan pushed via FMS API (below), AP mode readback closes
     the loop. Full fidelity needs care: two FMSs (ours and
     X-Plane's) must not fight — pick one owner per subsystem.
- **Flight plan / navdata:** plugin-only `XPLMNavigation` reads
  and programs the built-in FMS (`XPLMCountFMSEntries`,
  `XPLMGetFMSEntryInfo`, setters; XPLM410 per-plan variants)
  and searches the sim's nav database, so procedures match the
  sim's cycle (incl. Navigraph/Custom Data). External (Web/UDP)
  hosts cannot see the FMS plan — they'd sync only via our own
  FPL UI. Bundled regional data stays the fallback; worldwide
  use wants the sim's database or a runtime CIFP adapter.
- **Failures:** X-Plane failure datarefs (`sim/operation/
  failures/*`) map onto `fail()` both ways — instructor panel
  can fail the sim, sim failures light our annunciations.

## Architecture sketch

```
X-Plane --datarefs/commands/FMS-- native plugin (.xpl)
                                      |  state JSON @ frame rate (inject)
                                      |  events (browser functions)
                              CEF device PFD   CEF device MFD
                              (our package, host clock = plugin)
```
External variant replaces plugin+CEF with Web API WebSocket →
browser tab/second monitor running the same package; a tiny
relay extends it off-machine. Shared work either way: dataref→
`setState` schema + smoothing, radio/AP sync with loop
prevention, FPL ownership rules.

Update 2027-01-01: the tablet variant of the external display is
prototyped in `examples/xplane-ipad/` — UDP RREF into a LAN
bridge, SSE out to one or two iPads running the package displays
with touch softkeys relayed between them, mirror mode. See
`docs/xplane-ipad.md`.

## Risks / unknowns

- CEF device API is weeks old; expect churn, test on the
  maintainer's install first. Pop-out-only v1 avoids OBJ/panel
  surgery on stock aircraft (which we can't redistribute
  modified anyway — users would edit their own copy or use a
  provided panel mod).
- Stock X-Plane G1000 aircraft already exist; value here is our
  fidelity (failures, checklists, DA40/182T specifics), not
  replacing Laminar's for everyone.
- Performance: two 1024x768 canvases + map label placement at
  sim frame rate inside CEF; profile before promising 60 fps.
- Licensing: SDK headers/libs are Laminar's, plugin code ours
  (MIT); no Garmin assets, same rule as the web build.

## Rough scope

Web-API external display mirroring state + bidirectional
radios: days. Native plugin with CEF pop-outs + drive-mode
AP/FMS sync: weeks of evenings. In-cockpit 3D panel integration
for a specific aircraft: on top of that, per aircraft.
