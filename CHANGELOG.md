# Changelog

## 0.1.25 — 2026-12-26

Guard aircraft-symbol texture lookup for overlay builds without the
new side-wing texture. Includes merged PRs #1-#7, #10-#13.

## 0.1.24 — 2026-12-26

Inconsolata bitmap face (PR #8, Antoine Moreau) is now the default
lettering in package and public trainer; font:"noto" restores the
previous face. Same advance widths, layout unchanged.

## 0.1.23 — 2026-12-26

Hold entry recommendation as PFD nav-status message (HOLD DIRECT/
TEARDROP/PARALLEL) per training guide; no entry course drawn on map.

## 0.1.22 — 2026-12-26

Hold racetrack redrawn true: two straights + two 180deg standard-rate
turns (radius from groundspeed), outbound on holding side. Entry
sectors corrected to AIM 5-3-8 (direct 180/teardrop 70/parallel 110).
Hold at present position activates immediately and suspends FPL
sequencing.

## 0.1.21 — 2026-12-26

Hyphen/minus glyph redrawn wide and thin at every size (was a
square blob); unicode minus/en/em dashes map to it.

## 0.1.20 — 2026-12-26

Page-menu scrolling skips greyed-out options; menu opens on first
enabled item.

## 0.1.19 — 2026-12-26

Holds wired end to end: Direct-To HOLD? option, PFD FPL-window hold
menu items, published missed hold auto-loads on go-missed, SUSP exits
active hold, hold-entry sector (direct/teardrop/parallel) on map.

## 0.1.18 — 2026-12-26

Holding patterns: FPL menu Hold At Waypoint / Hold At Present
Position / Remove Hold with HOLD AT window (course, inbound/outbound,
time/dist leg, turn direction, EFC), map racetrack, sequencing
suspends in hold, SUSP exit. Published procedure holds parsed from
CIFP HM/HF legs (301 approaches) into proc data.

## 0.1.17 — 2026-12-26

Runway-extension centrelines only for airports in the flight plan.

## 0.1.16 — 2026-12-26

Airways per guide: low gray, high green drawn on top, no route
labels (0.1.15 labels/white-blue colours were invented).

## 0.1.15 — 2026-12-26

Real airways from FAA CIFP ER records (public domain, same cycle):
252 low/high segments in region, drawn on MFD map via AIRWAYS
softkey cycle ON/LO/HI with route labels, replacing the placeholder
line. FPL airway expansion: airwayFixes()/fplAddAirway().

## 0.1.14 — 2026-12-26

Airport marker runway bar is 1 px wide (13 px long), matching the
extracted symbol.

## 0.1.13 — 2026-12-26

Map gaps: user-waypoint orange symbol (was intersection triangle),
runway-extension centreline dashes at <=40 NM, lat/lon grid with
edge labels (state.mfd.latLon=false disables), highway shields with
route numbers at <=50 NM.

## 0.1.12 — 2026-12-26

Magnetic-north arrow on VOR compass roses, pointing outward at
radial 0.

## 0.1.11 — 2026-12-26

VOR-family map symbology by subtype (NASR NAV_TYPE now in data):
VOR hexagon, VOR/DME hexagon in square frame, VORTAC/TACAN tabbed
hexagon, DME frame with cross — all cyan. VOR compass roses on the
MFD map at range >= 2 NM: 36 ticks, numeric labels every 30 degrees,
magnetic orientation.

## 0.1.10 — 2026-12-26

Intersection/waypoint map symbol is now a cyan filled triangle with
black outline (guide Appendix F; extracted symbol geometry), replacing
the cyan diamond outline. Perspective+ triangle matched to pure cyan
with black outline.

## 0.1.9 — 2026-12-26

Direct-To glyph in PFD nav row redrawn: magenta D with arrow shaft
through it left-to-right, head protruding right of the bowl (was a
play-triangle inside the D).

## 0.1.8 — 2026-12-26

BRG1 HSI pointer matched to its legend icon: single shaft, single
long chevron, centre point protruding past apex, plain tail.

## 0.1.7 — 2026-12-26

BRG2 pointer corrected to reference: wide double shaft, single
chevron head with shaft lines converging to the apex, single centre
line protruding at head and tail, tail bar joining shaft lines.
(0.1.6 double-chevron was wrong.)

## 0.1.6 — 2026-12-26

Bearing-pointer arrowheads redrawn to reference geometry: chevron
junction lower and wings wider/longer, BRG2 double chevron pairs
emanating from the junction (not nested apexes), shaft lines no
longer running into the apex; BRG2 U-fork tail proportions matched.

## 0.1.5 — 2026-12-26

Airport symbols completed per Pilot's Guide Appendix F: serviced
airports (fuel on field) get protruding tick marks at screen
top/bottom/left/right, restricted (private) airports show a centred
R, soft-surface public airports a hollow centre circle. Runway bar
now uses NASR true alignment where known. Data gains svc/rstr/soft/
rwyTrue flags from the same NASR cycle.

## 0.1.4 — 2026-12-26

Airport symbol runway bar now aligned to the longest runway's
orientation (was a fixed diagonal), rotating correctly on
track/heading-up maps.

## 0.1.3 — 2026-12-26

Airport symbol colours corrected to the Pilot's Guide: towered airports
blue, non-towered purple (they were swapped). Nearest-airport frequency
labels now read TWR for towered and CTAF for non-towered fields.

## 0.1.2 — 2026-12-26

Map label declutter fixes: host/FPL coordinate waypoints now get a
symbol and label on the MFD map (the map list is live, not a load-time
snapshot); coincident airport/RNAV-waypoint/fix labels no longer stack
(expanded placement candidates, coincident-symbol collision, non-FPL
intersections on an airport symbol suppressed, active/FPL labels never
dropped); waypoint labels avoid basemap city and airspace shelf labels.

## 0.1.1 — 2026-12-26

Documentation only: README screenshot and runnable quick start,
React example, sizing/SSR guidance, charts and troubleshooting
sections in docs/embedding.md. No code changes.

## 0.1.0 — 2026-12-26

First npm release: embeddable PFD/MFD displays for downstream apps.

- `createG1000()` isolated instances; `mountPFD`/`mountMFD`, host-driven
  `setState`/`render`, coordinate `setFlightPlan`/`addWaypoints`,
  programmatic softkey/key/knob/AFCS controls, optional sim `step`/`start`.
- Entry points: main (bundled KCDW-region FAA/map data), `/core`
  (displays only), `/charts` (opt-in plates), `/global` (CDN script).
- TypeScript declarations, embed example, embedding guide.
- No auto-run, keyboard capture, single-instance claim, or weather
  fetch on import — the host owns the clock and the network.
