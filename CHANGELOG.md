# Changelog

## Unreleased

X-Plane iPad displays prototype (`examples/xplane-ipad/`,
`docs/xplane-ipad.md`): one iPad shows both displays or two show
PFD and MFD, fed by a zero-dependency Node bridge that subscribes
to X-Plane datarefs over UDP RREF and pushes state to Safari over
SSE. The iPads show full bezel units — the trainer's own chrome
(knobs, AFCS/right keys, softkeys) via the new package API
`mountUnit(el, unit, {onControl})` + `g1000-trainer/bezel.css`
(extracted from the trainer CSS at build time, one source) — and
bezel touches relay UI state between the pair. Mirror mode by
default — the sim flies, the iPads display. With `--drive`, bezel
touches are forwarded as X-Plane's own G1000 commands
(`sim/GPS/g1000n1_*`/`g1000n3_*`, fixed allowlist, optional token,
rate-limited), so the iPads command radios, bugs, AFCS and the
FMS flight plan; AP annunciations mirror back from the sim's
status datarefs. `mountUnit` gained `onControlEvent(unit, event)`
reporting each bezel interaction semantically. `--demo` flies a
synthetic circuit so it can be tried with no sim. `/swipe` puts
one fullscreen unit on a single iPad, swipe left/right on the
display to switch PFD ↔ MFD. Verified live on the maintainer's
install (2027-01-01, photo in `docs/xplane-ipad.md`): mirror,
drive and swipe all confirmed against the Laminar 172.
Parked or taxiing slowly, track is pinned to heading below 5 kt
groundspeed instead of following the sim's jittering ground-track
angle, which swung the track-up map and HSI track pointer.
Engine readings verified live against the Laminar 172: RPM from
`engine_speed_rpm` (the old dataref read 0 with the engine
running), per-cylinder CHT/EGT from the always-Celsius
`*_CYL_deg_cel` arrays trimmed to the type, oil temperature no
longer double-converted (the sim's `deg_C` oil dataref is
Fahrenheit on the 172 — it read 310 °F and flashed off-scale;
conversion now follows the aircraft's `acf_oilT_is_C` flag), and
magnetic variation sign corrected (sim west-positive, package
east-positive).

A flight-plan leg already flown is now drawn thin on the map,
like a leg outside the segment being flown, instead of thick
white like the legs still to come in the current segment. The
active leg stays magenta and future legs in the current segment
stay thick white.

## 0.19.0 — 2027-01-01

Audible annunciations: "Minimums, minimums", "Vertical track",
traffic and terrain/TAWS voice alerts in the guide's wording, as
pre-rendered human-like clips (Kokoro-82M, Apache-2.0; male/female
per AUX setup; silent with GIA #1 failed), CAS warning/caution tones
(DA40 warning chimes every two seconds), altitude-alert and
AP-disconnect tones, ANN TEST, marker beacon tones, NAV Morse
ident, and the stall horn. Sound starts with the sim; the header
Sound button mutes it. Package hosts drain `audioEvents()` /
`audioChannels()`, opt in to the clips with `registerVoiceClips()`
(`g1000-trainer/audio`), play them from `voiceClip()` (MP3 bytes)
and tone PCM from `renderAudio()` / `renderAudioLoop()` — nothing
sounds until the host plays it. Catalogue and sources:
`docs/audible.md`.

A teardrop or parallel hold entry now draws the course to be flown
on the map, not just the racetrack: outbound 30 degrees into the
holding side, or parallel on the non-holding side, for the leg time
or distance, then the turn back to intercept the inbound course
and the fix. It is drawn for the hold being flown and for the next
hold on the leg into its fix. A direct entry draws nothing extra —
the racetrack itself is the course.

## 0.18.0 — 2026-12-31

The map opens track-up, with the 60-second track vector and the
Selected Altitude arc (the "banana") on. All three remain Map
Setup choices; these are the trainer's sensible defaults, not a
claim about a factory-fresh G1000.

## 0.17.0 — 2026-12-31

The trainer opens on the autopilot: direct to APART, the IAF for
the RNAV (GPS) RWY 22 at Caldwell, approach loaded and activated,
GPS and ALT coupled and the glidepath armed. The demo pilot is
gone — no demo mode, `D` key or overlay, and nothing invisible
flies the plan, chases the bugs, adds go-around power or retracts
the flaps. With the AP off the airplane is trimmed and
wings-level: the throttle climbs and descends it at its trim
speed, the bugs and flight plan steer nothing until a mode is
coupled and the AP engaged, and turning the ALT knob in Altitude
Hold changes the Selected Altitude only, as the guide has it
(190-00498-04 Rev. A p. 356). A ground slew disconnects the AP
(ROL/PIT, bug 1,000 ft above the field) and touchdown disconnects
it too. The package is unchanged at load — a fresh instance still
starts plain near KCDW — but `step()` hand-flown no longer flies
to the bugs or the plan; engage the AP through `afcs` for that.
Instructor Reset returns to the opening scene.

## 0.16.0 — 2026-12-31

### Flying

A procedure turn's 180 is flown the published way around, wherever it
is come to from. Come to nearly on the outbound course, it was taken
for a parallel entry of a hold, and turned the wrong way back (KSNA
LDA 20R, KAVX VOR/DME-B, KSLE LOC Y 31, KGCC ILS 34, KSEE LOC-D).

A timed hold settles in a strong wind. Each outbound leg lasted the
same minute, so into 30 knots the turn back never came to the inbound
course, and every lap crossed the fix off it. Now the first outbound
leg is the minute and each later one is lengthened or shortened by
what the inbound leg was short or long, as the AIM has it (5-3-8),
and the outbound track is a turn at the airspeed away from the
inbound one, not at the speed over the ground.

DME arcs and RF legs are curves [guide p. 139, 465, 478]. They were straight lines
between their ends, miles inside the arc on a long one. The course, crosstrack, distance
to go, turns, autopilot, maps and the pathway of synthetic vision follow the arc, and the
status box has its left or right arc symbol. No switch to the localizer until the arc is
done. `arcs` in a procedure: `[from, to, lat, lon, NM, "R"]`. The importer writes them;
the bundled region has none, the US tiles get theirs with their next build.

Fly-over waypoints: a procedure's are flown over before the turn, and the next leg is
joined after it (SPHNX in KEKS's ENNIS TWO). The corner was cut as at any other. `over`
in a procedure lists them; the importer writes it. The bundled region has none, the US
tiles get theirs with their next build.

Climb in a hold: departures that end in one, 34 of the FAA's charted obstacle departures
among them (TRUCK FIVE at KTRK), have the hold in the plan. It ends by itself: on from
the fix once the altitude is reached, and no hold if it is already. A track from a fix to
an altitude is flown too (KDVT's departure, the missed approach of KTRM's VOR RWY 30). The
importer writes both; the bundled region has none, the US tiles get theirs with their
next build.

Back course approaches (LOC BC) are tuned and flown as such [guide p. 63, 466]: the
Selected Course is the localizer's front course, the autopilot arms and captures BC, there
is no glideslope, and the pathway of synthetic vision is on the approach's side.
The importer finds a localizer's frequency by its identifier. Back course and circling
approaches had none, nor had the ILS approaches in Alaska, Hawaii and Puerto Rico; the LDA
RWY 20R at KSNA had the ILS's. The bundled region is the same; the US tiles have this from
their next build on.

Magnetic variation follows the airplane: the World Magnetic Model 2025 where it is
[guide p. 59], in place of 13°W everywhere. At Caldwell it is 12.3°W, in Los
Angeles 11°E, so headings, courses and the legs that intercept a course are right
there too. `setState({ magvar })` still sets one of your own; `null` hands it back.

A VOR's needle, TO/FROM, bearing pointer and CRS push go by the station's own
alignment, as its radials do [AIM 1-1-3; ARINC 424-18 5.66]: Sparta's are at 11°W.
A charted radial now centers on the charted course, whatever the variation is today.

Activating an enroute leg while waiting at the missed approach point, or in the missed
approach, goes on with the plan. It stayed suspended, with the approach still active.

A departure, arrival or approach that doesn't fit into a full flight plan (99 waypoints)
leaves the one loaded before in place. It was removed first, and the new one refused then.
One that fits in its place is no longer refused, and an approach can't go past 99.

The altitude and the altimeter setting given together, by a host's `setState` or a saved
flight: that altitude is shown. With 5,000 ft and 30.42 it showed 5,500.

### Terrain, maps and airspace

Water is back on the topography where the terrain comes from a host
(the US tiles on the web trainer): the sea, lakes and wide rivers were
painted the colour of sea-level ground, so the coast vanished inside
the terrain tile. The maps now paint water from the terrain's wet
mask when there are no shore outlines — the sea at every range, lakes
and rivers where RIVER/LAKE shows them — painted at the mask's own
resolution over the coarser topography cells, so the coast is not
in blocks. And sharp water vectors at small ranges, as the unit's
expanded basemap has: the US tile tree gains `water/` tiles of USGS
3D Hydrography Program waterbody outlines (lakes, reservoirs and wide
rivers of 0.1 km2 and up, simplified to ~44 m), which the shell hands
to `setTerrain({ shores })`; the wet mask still paints the sea under
them. Natural Earth 10m has no Kensico Reservoir at all and the wet
mask's flat-water detection misses much of one, so neither could do
this. The bundled Northeast terrain keeps its shore outlines,
unchanged.

SafeTaxi airport maps at KCDW, KMMU, KACY, KFOK, KILG, KPNE and KRDG, which the
FAA has not mapped: taxiways with their letters, ramps, buildings and hot spots,
read off the FAA's airport diagrams (`tools/fetch_airport_diagrams.py`). They are
approximate. `lab` in an airport map places the letters.

The R in a restricted (private) airport's map symbol is centred in
the disc and sized to fit inside it, on the legacy and Perspective+
maps. It was drawn below centre at a size that spilled out of the
bottom of the disc; the H and ? marks share the fix.

### Instructor panel and quadrant

Instructor slew Place and Airport fields have typeahead: type two or
more characters of an identifier (airport, intersection, VOR) or a
facility name and pick from the list — arrows and Enter, or click.
Offers come from the loaded data and, on the web trainer, the global
point index, so a place anywhere in the US can be picked before its
tile loads; picking a Place slews there (and the tiles follow).

Instructor ground presets (ramp / hold short / runway) and downwind now
use the Airport field when one is entered, else the nearest airport to
the airplane. They used the flight plan's destination, so with the
default plan every ground slew landed at KTEB wherever you were.

The wing-flap selector carries its extension limits beside the
detents, as the Cessna placard does: shaded bands between the labels
and the slot, each with the KIAS limit for extending to the detent
below it (182T 140/120/100, 172S 110 then 85 to FULL, DA40 108/91).

### For host apps and US data tiles

Charts from a host one at a time: registerCharts({ CHARTS, image }) asks for
a chart when it is looked at, blank while it is on its way.
`examples/chart-server` has the FAA's for every airport. Off by default.

US data tiles: an airspace is whole in every tile it touches. It was cut at
the tile's edge, and the cut was drawn as a boundary. `setNavData({ map })`
keeps one of an airspace that several joined tiles have.

US data tiles: the legs without a fix (climb on a heading, fly a heading to a course, or
until told) are in the procedures, as they are in the bundled region. Without them the ILS
RWY 08 missed approach at KBUR went straight to VTU, and departures that begin with vectors
had no vectors. They are in the tiles from their next build on.

US tiles can republish mid-cycle as a revision tree (`<cycle>r2`):
manifest `tree` separates the published directory/cache key from the
AIRAC cycle, so tile fixes need not wait for the next cycle.

## 0.15.0 — 2026-12-30

### Flying

The departures, arrivals, approaches and missed approaches in the data were flown
on the autopilot, in calm air and in wind. What that turned up:
the glideslope and the glidepath are followed once they are reached, not half a
scale before, so the FAF is no longer crossed low, and with the wind taken into
account. There is no glideslope behind the runway. Another roll mode takes it away.
GPS steering is back on its course sooner after an overshoot, so holds in a
crosswind come over their fix. Where the plan turns back the way it came, the
waypoint is flown over first; the airplane circled. The procedure turns of KPOU
VOR 24 and N40 VOR 07 are flown and shown; they were left out. A missed approach
heading along its course, as at KABE, no longer goes on for ever. A plan with a
departure or an arrival can be inverted; it stopped the simulation. One waypoint
alone is no leg to fly.

Direct-to begins with a standard rate turn to the fix, drawn on the maps and flown,
and goes straight on from there. The line began under the airplane, which swung
wide of it.

Procedures have their legs without a fix: headings and climbs to an altitude,
headings to a course, and MANSEQ, which goes on until SUSP is pressed. They
are dashed, HDG LEG is on the HSI, and departures that are vectors only are
there. `addLegs` reads them from the FAA's file.

Direct-to with an altitude some miles before flies to the waypoint; the point
before it has the altitude. HOLD? and the two hold items are in its window, and
after NRST on the PFD it opens on the nearest airport.

OBS mode is on the maps: the course through the waypoint, which stays after it.
The box reads "obs", and XTK, DTK and TO/FROM are of that course. It cannot be
set on the final approach course of a GPS approach.

The GPS CDI scale ramps between enroute, terminal and approach, over the miles the
guide gives, where it jumped.

Activating the approach being flown again, before the MAP, asks first.

What is not set for the approach is in the Alerts Window from 15 NM of the FAF:
not active, the frequency, the NAV on the CDI, the course. Loaded with only its
airport in the plan, an approach is active: its first leg is.

VNV says why it has no guidance: UNABLE V WPT, or an unsupported leg.

LOW ALT beside the altimeter, 164 feet under the altitude at the FAF on an
approach with vertical guidance, when terrain alerts are inhibited or out.

The minimums start at 0 and go 10 feet at a time, on the approach loading page
too, not digit by digit.

Wing flaps, all three airplanes: the quadrant gains the type's own
selector (Cessna slotted lever UP/10/20/FULL with the scale pointer
following the surfaces; DA40 UP/T/O/LDG switch with its position
lights, two lit while travelling), F / Shift+F steps a detent, and
the surfaces take seconds to travel. Detents, Vfe and stall speeds
are the handbook's (172S 110/85 KIAS, Vs 48/40; 182T 140/120/100,
51/41; DA40 T/O 108 / LDG 91, 52/51/49); transit time and the
drag/lift/pitch coefficients are synthetic [U]. Extending full flap
at cruise power balloons a few hundred fpm and costs about 15 KIAS
at the same throttle in altitude hold; holding 65 KIAS down 500 fpm
in a 172S takes throttle 0.12 clean, 0.23 full flap. The stall
break now keys on IAS (Vs is KIAS), so it arrives at a higher TAS
at altitude. Overspeed past Vfe is flagged on the selector — the
G1000 itself has no flap annunciation, so none is invented. GA
retracts one notch, like the balked-landing checklist. Package:
setState({flaps}) snaps to a detent and travels, {flapPos} starts
configured; aircraft configs may carry a flaps block (or none, for
the clean model).

Ground slew presets and a taxi model: the instructor panel can place the
airplane stopped on the ramp (the largest mapped apron's centre, else the
airport point), holding short of the runway, or lined up on it. On the
ground, part throttle taxis up to about 20 kt, full throttle is the takeoff
roll (rotate with ArrowUp at Vr), `,`/`.` steer the nosewheel and holding
`B` brakes; a descent to field elevation touches down and rolls out.

Instructor slew: reposition to a named fix/airport (altitude, heading, IAS), lat/lon, a runway threshold lineup, or FAF/downwind/hold/cruise/missed presets, from the instructor panel.

### Terrain, maps and airspace

The Terrain page is its own, as in the guide: heading up without the basemap,
rings or a 120 degree ARC from 1 to 200 NM, the GPS altitude, VIEW and INHIBIT,
and aviation data from its menu. TAWS-B can take the place of Terrain-SVS, from
the Instructor panel: PULL UP and cautions for terrain and obstacles ahead, a
high descent rate, a descent short of the destination and sinking after takeoff,
and its test. The annunciations have the guide's colors, on the Navigation Map
too. Without a GPS position terrain colors and obstacles go, and the icons are
crossed out.

Airport maps at close range (SafeTaxi): taxiways, ramps and hot spots where the
FAA has mapped them, and runways to scale at every airport, their
displaced thresholds too. SAFETAXI in Map
Setup, 3 NM by default. `setNavData({ airportMaps })` takes a host's own.

US data tiles carry SafeTaxi airport maps one airport at a time
(`apt/<APT>.json.gz` for every FAA-mapped airport, listed in the index),
so a hosted shell fetches taxiways, aprons and hot spots on demand
instead of the whole US set.

Class B, C and D airspace, restricted areas and MOAs are on every map the guide
lists, not only the Navigation Map: flight plan, catalog, loading, Direct-to,
waypoint and Trip Planning.

The altitudes of class B, C and D are no longer printed on the maps: the unit
does not. They are under the map pointer and on the nearest airspaces page.

Maps: the nearest and waypoint pages turn as the Navigation Map does, an
airport's stays north up; the track vector, wind, rings and airways are on the
other maps; the pointer works on the nearest and waypoint pages, on cities, and
only on what is shown. Roses, shields and names to the ranges of the guide.
VORs are received to 130 NM. NAV ANGLE TRUE is for the heading, the bug, the
course and the compass card too, with a T.

The range on every map is what it shows from top to bottom: the flight plan,
catalog, loading and Direct-to maps said a quarter of it.

With vectors to final the map has every leg from the FAF on, step-down fixes too.

Airports whose tower has approach control too, as Philadelphia and Allentown, are
towered: `fetch_faa_data.py` knew only plain towers. A heliport has an H.

### Displays, engine and radios

The 182T LEAN page has its fuel scale, the vacuum gauge its own, and the 172S
green arc steps at different altitudes up and down. The airspeed tape begins at
20 knots, and a turn past 4 degrees a second has an arrowhead. Full tanks read
24 or 35 gallons, short of F, with red under one. LEAN selects the hottest
cylinder, and CYL SLCT is subdued while one is too hot or with ASSIST. LEAN and
SYSTEM give way to ENGINE when a limit is passed.

Engine readouts, pointers and labels turn yellow or red with what is wrong;
the red ones flash.

The wind window is as in the guide's figure, with OFF beside OPTN 3; on the DA40
OPTN 3 has head or tailwind and crosswind. On the Cessnas ISA is beside OAT. The
baro alert flashes in light blue, COMP MIN is magenta, and the DME key is
lit with its window.

An alert that is over turns gray until the ALERTS key is pressed. The flight plan
has METAR flags, hollow for a station nearby, and the map pointer shows the
report. System Status has the databases' cycles and dates, yellow when expired.

Marker beacons, where the FAA has them: O, M and I beside the altimeter, MKR/MUTE
and HI SENS. A COM MIC key has its own receiver alone, the DME key only opens and
closes its window, and a transponder code is active 5 seconds after its last
digit. Without air data the transponder keeps its mode.

### Flight plans, checklists and charts

Stored flight plans: Load Airway shows its page, altitudes are not kept, the
catalog has the safe altitude, an import says what was left out, and an export's
name can be changed. Distances are in whole miles from 100.

The checklist page is as in the guide: one checklist at a time, numbered, dots to
the action at the right, GO TO NEXT CHECKLIST? in its own box. GROUP and
CHECKLIST have their lists, EMERGCY lets the pilot choose, and EXIT goes back to
the page before. SHW CHRT shows the destination's chart or that it has none, and
INFO-1 does nothing on the airport diagram.

RANGE turned clockwise zooms out on a chart too.

## 0.14.0 — 2026-12-30

FAA data of cycle 2026-12-24. New cycles are fetched, checked and proposed
by a daily workflow from now on (`docs/data-updates.md`).

- US-wide data tiles for hosted shells: `fetch_faa_data.py --us`
  (whole-US dataset, duplicate identifiers kept and U+2060-marked,
  procedure/airway references resolved to the nearest point of a
  name), `--us` modes for map/obstacles, per-airport charts
  (`fetch_charts.py --out-dir`), USGS terrain tiles
  (`fetch_terrain.py --tiles`), `tools/build_tiles.py` emitting the
  immutable per-cycle tile tree + sha256 manifest, and a `tiles` job
  in the data-update workflow that publishes to the `data-tiles`
  branch (GitHub Pages behind the shell's same-origin `/data`
  rewrite; no bucket, subdomain or secrets). Design and setup:
  `docs/us-data.md`. The library still fetches nothing.

The 182 cowl flaps answer the keyboard and the wheel: ;/' , wheel and
arrow-key steps move one detent each instead of snapping straight back
to the current eighth, so the CHTs respond (about 40 °F cooler fully
open in cruise, most of it within a minute).

Lean assist shows delta-peak promptly: the peak-detection fall gate
is 3 F, not 8, and the EGT indication lag is halved, so a small pull
just past peak registers in seconds instead of on the mixture lag's
exponential tail (18-23 s, or never for a smaller pull).

Nav data from a host can carry its localizers too: setNavData({ localizers })
takes the place of the bundled region's, [] is none at all, and the shapes
of setNavData, setNavSource and setTerrain are spelled out in
docs/embedding.md and in the types.

Manifold pressure lapses with altitude, baro setting and temperature:
ambient pressure is the baro setting lapsed at the ISA rate with the OAT
scale height, MP scales from the handbook table and is capped below
ambient, so wide-open throttle at 10000 ft reads about 20 inHg, not 29.

Power, TAS and fuel flow lapse with density too, not just the manifold
pressure indication: the throttle is a lever, so the same position makes
less power at altitude, opening it further holds power until the
wide-open-throttle cap, and past that nothing helps. Fuel flow and CHT
follow the achieved power down; TAS stays roughly flat to about 8000 ft
as in the handbooks (thinner air, less drag), and IAS is TAS x sqrt(sigma).
182T wide-open at 10000 ft is now about 66% / 136 KTAS / 12.2 GPH full
rich, against 100% / 150 KTAS / 20.3 GPH at sea level. Perspective+ SR20
lapses the same way (SR22 numerics still unknown, SR22T turbo holds power).

TFRs, AIREPs, icing and turbulence, from a server of the host's own:
`fetchWeather({ server })`. Off by default: without one they are N/A and
nothing more is asked for, as before. `examples/weather-server` is one that
works, without dependencies, and `build-demo.mjs --weather-server=URL` builds
a trainer page that reads it.

VAPP tracks a VOR closer than VOR does.

An approach is previewed to its end: the altitude after the runway, the
missed approach and its hold.

Reversionary mode works: the display that is left is the PFD, its keys and
knobs too, with ENGINE for the strip. The Inset Map is at the lower right,
the temperature under the true airspeed, and the radios of a lost display
are crossed out.

Approaches lose SBAS as in the airplane: LNAV, no glidepath, NO GP, and
APR DWNGRADE in the Alerts Window. The minimums are a click of the ALT knob;
the timer and a steep turn ahead have their messages; a departure is terminal
to its end, and the hold symbol shows the side.

VNAV as the guide flies it. Descents and their step-downs are captured,
with nothing to acknowledge inside 5 minutes or on later steps; ALTV also
from VS, FLC and PIT; ALTS and ALTV round out, without VPTH taking the
airplane back. Open chevrons, the target altitude beside the selected one
and kept while held, the armed modes in the guide's order. None in dead
reckoning.

Nav data from a host, for anywhere, not only around Caldwell: setNavData()
puts it in place of the bundled region at any time, and setNavSource()
answers for places that aren't near. Places that share an identifier are told
apart, and the nearest VOR on a frequency is the one received, up to 130 NM.
Without either call nothing changes.

Terrain from a host, for anywhere, not only around Caldwell: setTerrain()
takes heights and water around the airplane, again as it flies on, for
synthetic vision, topography and the terrain alerts. Without it nothing
changes.

The flight director holds what it is asked. FLC keeps its airspeed and never
leaves the Selected Altitude behind; HDG turns the way the bug went; ROL and
PIT hold an attitude, set with CWS by hand too. GPS captures under one dot,
another VOR arms again, banks stay within standard rate, and APR on a VOR is
VAPP. A VOR flown outbound has its needle.

Localizers are where the FAA has them, with their own course, width and
glide slope. They were worked out from the approach, which failed where the
missed approach point isn't at the runway: KLGA LOC 31, KAVP ILS and LOC 04,
KDXR LOC 08, KPHL ILS and LOC 26.

Small fixes: an EFC after midnight UTC is ahead, not expired; the airspeed
digits turn yellow with the trend that is drawn; the joystick's arrows are
printed on the bezel, not white buttons.

FPL pressed again closes the flight plan to the page before, also after
PROC. VOR roses, fuel rings and the altitude arc stay inside their map on
an iPad. An empty `setFlightPlan([])` also clears the loaded procedures,
Direct-To and holds.

## 0.13.0 — 2026-12-29

Failures/CAS/DR, AP disconnect, PROC direct-to, smoke matrix, golden screenshots, efficiency. NOTE: state.alerts texts now whole guide messages.

## Next

Failures as the guides show them. The Annunciation Window has the airplane's
own alerts only (172S, 182T and DA40, `cas` in a config), from the readings:
a failed unit is a red X and the guide's message in the Alerts Window, whose
texts in `state.alerts` are now whole. The softkey says WARNING, CAUTION or
ADVISORY. Loss of GPS: LOI, INTEG OK, NO GPS POSITION and dashes, or dead
reckoning enroute; a GIA takes its GPS receiver with it. HSI Track Mode,
ATTITUDE FAIL and the air data tapes redrawn.

## 0.12.1 — 2026-12-28

Mixture EGT lag curve.

## 0.12.0 — 2026-12-28

Engine quadrant levers + POH model + cowl flaps, instructor panel, club checklists.

## 0.11.0 — 2026-12-28

Approach/AP matrix, sim rate, exercises (XC/holds/lean/fuzz/wx/failures/Perspective+), twin+Perspective EIS kinds, unification plan.

## 0.10.1 — 2026-12-28

182T LEAN FUEL QTY plain label per Fig 3-7; glyph log hook shared.

## 0.10.0 — 2026-12-28

Antoine stack #96-#121: SVT+terrain, Weather Data Link,
Navigation Map, WPT/AUX/NRST/charts rebuilds, host API.
Perspective+ SVT-lite. P0 test gate. README refresh.

## Unreleased

Synthetic vision [Pilot's Guide 190-00498-08 sec. 8.1]: terrain,
pathways, flight path marker, horizon headings, airport signs, runways,
obstacles and traffic on the PFD, field of view on the MFD, and the
Terrain-SVS alerts. Terrain and runway ends are a new opt-in entry
point (`g1000-trainer/terrain`, USGS and FAA data, 100 NM around KCDW).

## 0.9.0 — 2026-12-27

Perspective+ parity Phase 1 + graphics A-D: FPL/data ports,
map symbology, AUX/checklist/chart, font atlas, EIS kit,
symbol textures, geometry audit.

## 0.8.1 — 2026-12-27

MUTCD interstate shields; US/state route glyphs by road class.

## 0.8.0 — 2026-12-27

Antoine Moreau stack #80-#85: approaches flown from CIFP,
FPL pages/windows, procedure loading, VNV/DTO/holds digit
entry, FPL maps/catalog, References cursor. DA40 SVT-lite.

## 0.7.0 — 2026-12-27

DA40 full-page rotary ENGINE display + strip corrections,
approach altitude restrictions from CIFP, APR scoreboard
crash fix, plain airspace ceiling labels.

## 0.6.0 — 2026-12-27

Audit leftovers: WPT/NRST pages with full frequency lists,
AUX/checklist/FliteCharts, audio panel + GA/CWS/AP DISC,
Map Setup + Auto Zoom, VNV/DTO/ident entry, obstacles +
airport size classes, METAR flags, EIS clip fix, airspace
labels above markers. Antoine Moreau PRs #62-#73.

## Unreleased

Airport size classes per Pilot's Guide Table 5-2 (Large ≥8100 ft /
250 NM, Medium ≥5000 ft or towered / 150 NM, Small <5000 ft
non-towered / 50 NM): range gating on MFD map and PFD inset, disc
size and label priority by class. Obstacles from the FAA Digital
Obstacle File (public domain, DOF 2026-11-22, ≥200 ft AGL within
100 NM of KCDW): App. F caret symbology, red/yellow caution-warning
colouring with TERRAIN on and on the Terrain Proximity page, range
and declutter gates. DEM terrain shading and SafeTaxi remain
unmodelled [U] — see docs/obstacles-airports.md.

GMA 1347 audio panel in the centre stack (COM MIC/receiver
selection with green active COM, speaker, marker, DME/ADF/NAV
audio, clearance playback, intercom isolation and PILOT/PASS
volume/squelch knob, red DISPLAY BACKUP manual reversionary;
COM3/COM 1/2/TEL/AUX shown not used in Cessna Nav III, PA 182T
only) plus GA go-around, CWS control wheel steering and AP DISC
yoke/throttle switches, per Pilot's Guide 190-00498-08 sec.4/7.
Package audio()/ga()/cws()/apDisc() API.

## 0.5.0 — 2026-12-27

Failure modes: AHRS/magnetometer (HSI Track Mode)/ADC/OAT,
GIA/COM/NAV/GS/GPS/XPDR/AFCS, per-sensor and per-cylinder
engine red-X, per-wing fuel quantity, display reversion,
instructor Failures panel, package fail() API. Checklist
scrolls within its box. DCO CI check fixed.

## 0.4.0 — 2026-12-27

Antoine Moreau PRs #29-#43 (magnetic courses, VTF, VOR approach
frequencies, DTO ident matching, APR arming, EIS strip, PFD
windows, traffic, tape bugs, altitude alerting, XPDR, hi-dpi)
plus audit PRs #44-#48 (FMS rings, ACT LEG, AFCS validity/
reversion, holds SUSP, DTO cancel, ASI bands, minimums, DA40
EIS, map range gates/defaults, catalog semantics).

## 0.3.0 — 2026-12-27

Merged Antoine Moreau PRs #14-#28: ILS/LOC frequencies for
runways 1-9, CRS/BARO rings, approach NAV tuning + LOC switch,
GS/GP scale per guide, solid attitude lines, softkey dimming,
wind options, selected-altitude bug, OBS/SUSP placement, nav
status box, PFD inset map, Arc HSI, one PFD window at a time,
ALTS capture + mode flashing, EIS gauges as data.

## 0.2.4 — 2026-12-26

Hide GS/GP vertical-deviation scale when no vertical regime
applies (guide: GS only with ILS tuned, GP only with GPS vertical
guidance loaded, VDI only near VNV TOD). LOC without GS now
annunciates NO GS.

## 0.2.3 — 2026-12-26

DA40 fuel indication dead zone: with long-range tanks the main
indication caps at 16 gal/side and aux below 3 gal cannot be
indicated, so 16-19 gal/side reads 16 (AFM 2.5/4A). Gauge models
it; usable fuel corrected to 50 gal.

## 0.2.2 — 2026-12-26

Fix duplicate script line from PR #9 merge that left aircraft.js
unbundled (trainer froze, empty aircraft menu). Build now fails if
any external script tag remains.

## 0.2.1 — 2026-12-26

DA40 (IO-360 XLS) aircraft config from Diamond AFM 6.01.01-E:
speeds, ASI arcs, engine markings, performance table. In trainer
dropdown and ?aircraft=DA40.

## 0.2.0 — 2026-12-26

Aircraft configs (PR #9, Antoine Moreau): per-airframe speeds, ASI
ranges, EIS gauges/layout, fuel and handbook performance in
app/aircraft.js; createG1000/setAircraft accept custom configs,
aircraft(id) returns a copy, trainer ?aircraft=172S. 182T now loads
its own V-speeds.

## 0.1.26 — 2026-12-26

Map pan translates ownship and compass rose with the map (dragging
no longer appears to slew the aircraft across the ground).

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
