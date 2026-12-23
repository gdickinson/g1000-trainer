# Cirrus Perspective+ (G1000 NXi) — spec, inventory, provenance

"Perspective+" is Cirrus's name for its G1000 NXi installation, including
the extra keyboard rig and controls (GCU 479 keypad, GMC 707 autopilot
panel) — not a separate Garmin product line (Guy, Dec 22, 2026).

Additive second app (`/perspective/`), legacy G1000 untouched. Zero-invention
rule: every value below is labelled extracted / measured / unknown.
Placeholders in the build are labelled as placeholders on screen.

## Sources, ranked
1. Online trainer oracle (recompiled SR2X trainer v20.81, SR20/SR22/SR22T,
   PFD+MFD+GCU 479/GMC 707-20) — behavioural ground truth. **Captured
   Dec 22, 2026** in a WebGPU-capable Chrome, single instance (earlier
   hangs: a second trainer window open simultaneously; VM/cloud browsers
   have no WebGPU adapter). Verbatim softkey rows/sublevels, EIS values,
   page groups/pages, GMC/GCU labels now in `app/perspective.js` and
   asserted in `tools/test-perspective.mjs`. Boot: MFD splash ENT → Fuel
   → Weight & Balance → Confirm → Navigation Map. Airframe switch =
   confirm dialog + full reboot.
2. Garmin Pilot's Guide 190-02183-03 Rev. A, SR2x, software 2647.N3+ —
   page/softkey/menu/EIS inventory below, cited by printed page.
3. Decompiled third-party repo — contains **no** Cirrus reconstruction
   (its decompiled/Rust work is Cessna NAV III); Perspective+ there is the
   same recompiled oracle. Behavioural facts only, no code/assets copied.

## Known (manual-cited)
- Displays: two 12" GDU 1250A (10" GDU 1050A optional), p1. Resolution
  stated nowhere in the manual. **Measured Dec 22, 2026 from oracle
  screenshots** (slice 3): display rect 1046×746, aspect 1.402; build
  adopts raster 1280×912 with normalized measured geometry (top bar
  h 0.077, horizon y 0.387, softkey row y 0.962–1.000 12 cells bg
  #191919 inverted selected, ASI x 0.152–0.233, ALT 0.687–0.788,
  VSI 0.788–0.840, HSI centre (0.448, 0.754) r 0.138w (re-measured
  slice 4), inset map x 0–0.233 y 0.640–0.915 land #77802e, MFD EIS
  strip w 0.146, SVT-off sky #1d1a6e→#7a7acd, ground
  #9a421e→#160b09,
  bezel #343434 asymmetric: PFD knobs right, MFD knobs left + right
  blank). Colours median-sampled from JPEG captures (±~8/255), edges
  ±3px. Native raster exact value still unknown.
- Bezels asymmetric (Fig 1-2 p4): COM+BARO PFD right strip; NAV MFD left
  strip; joystick/MENU/PROC/ENT/CLR/FPL/Direct-to/FMS right strips;
  12 bottom softkeys; 2 SD slots/bezel. No HDG/ALT/CRS bezel knobs:
  HDG+ALT SEL on GMC 707 (Fig 7-1 p389), CRS + alphanumeric keyboard on
  pedestal GCU 479 (Fig 1-3 p6). No touchscreen described.
- PFD (Fig 2-1 p46): top bar % Power | nav/AFCS status | COM box; no NAV
  box on PFD (NAV top-left MFD). IAS tape 56 kt viewable (p48), ALT
  600 ft (p51), VSI (p54), HSI 360° rose or 210° HSI Map, inset map
  lower-left, layouts Map Off/Inset/HSI/Inset Trfc/HSI Trfc.
- PFD softkeys L1 **oracle-verbatim** (corrects manual Fig 1-9 blank
  pos1): Engine, Map/HSI, TFC Map, PFD Opt, OBS (greyed), CDI, DME,
  XPDR, Ident, TMR/REF, Nearest, Message→Alerts. Sublevels captured:
  Map/HSI (+Layout), PFD Opt (+Wind/Sensors/SVT/ALT Units, Bearing1/2
  cycle NAV1/NAV2), XPDR (+Code digit entry), SR22T Engine/System;
  SR20 Engine toggles EIS window, TFC Map toggles traffic inset, CDI
  GPS→VOR1, DME/TMR-REF/Nearest/Alerts popups, MENU Setup→Demo POS/VEL,
  FPL window.
- MFD groups oracle-verbatim: Map / WPT / Aux / FPL / **CHKLST** / NRST /
  EIS (GCU FMS knob; MFD right bezel blank). Rows captured for Nav Map,
  Engine (+Anti-Ice, Assist lean markers, Fuel-W&B→Initial Usable Fuel;
  **no Lean/System**), Checklist, Aux W&B, FPL Active, WPT Airport Info,
  NRST Nearest Airports. Map pages: Navigation Map, IFR/VFR Charts,
  Traffic Map, Stormscope, Weather Data Link, TAWS-B. Aux pages: W&B,
  Trip Planning, Utility, GPS Status, System Status, XM Radio, System
  Setup, Video, ADS-B Status, Connext Setup, Databases.
- EIS oracle values: SR20 %Pwr 67, RPM 2300, Man 25.1, FFlow 10.0,
  Oil 169°F/58 psi, Batt1 +45 A, Ess 27.0 V, CHT 348, EGT 1350, fuel
  56 gal, V-speeds Vx81/Vy96/Vg100/Vr75. SR22T %Power 44, 6-bar CHT,
  EGT/TIT 1550, fuel 92 gal, TIT L/R, Alt1/Alt2, Ess/M1/M2, TKS 2.6 gal,
  O2 1750 psi, V-speeds 103Y/92G/88X/77R. **SR22 not captured** —
  placeholder in build, not invented.
- AFCS: GMC 707 + LVL + stick AP DISC/MET + TO/GA; status box top-centre
  PFD, armed white/active green (Fig 7-2 p391); modes PIT/ALTS/ALT/VS/
  FLC, ROL/HDG/NAV/BC, VPTH/ALTV (**VNV**, not VNAV), APR GP/GS, TO/GA,
  LVL. ESP, hypoxia auto-descent, SVT, TAWS-B, ADS-B traffic, XM/FIS-B/
  Connext weather, split-screen charts, checklists, Connext/Bluetooth.

## Unknowns (do not invent) — updated slice 25
Font face (OFL stack, advance-matched); map symbology is original
density-matched placeholder, not chart data; SR22 V-speeds, demo
numerics, Engine softkey row (inferred candidate), gauge bands/
limits; popup rects/fields for TMR/REF, XPDR Code, DME tuning,
Nearest, Alerts (candidate anchor only); AFCS engaged
annunciations, ESP/LVL annunciation form, armed/active colours
beyond manual; Sensors ADC/AHRS subrows, Lightning subrow, Bearing
GPS/Off cycle, AOA indicator form, Wind Option1/2 with data,
Meters overlay; Anti-Ice 12th key; rows for Map pages other than
Nav Map and Aux pages other than W&B; reversionary mode;
std/arc HSI variant selection; ASI exact
visible range, VSI usable-height form, pitch exact guest scale;
Demo Mode POS/VEL defaults; chosen option fit; post-2647.N3
changes. Capture list, in priority order: SR22 PFD/TMR-REF/EIS/
Engine; popup windows; AFCS engaged modes; reversionary;
Show Touchpoints bezel rects.

## Architecture / sharing decisions
Second entry, not a variant or mode switch: `app/perspective.html` +
`app/perspective.js`, built by `tools/build-perspective.mjs` to
`deploy-public/perspective/index.html` (static directory, no rewrites).
Legacy build output must stay byte-identical. Shareable later, unchanged:
FAA/map/charts data, weather, OFL font system, state/sim core (via an
adapter, not by forcing Cirrus into Cessna shapes), input/fullscreen/
mobile patterns (selection guard, tap-release knob push, click-to-start).
Must be new: PFD/MFD rendering, softkey/page trees, EIS, bezel+GCU/GMC,
airframes/engine model, startup pages, textures.
Private seam (slice 14): `--variant=full --overlay=DIR` requires the
private data-only overlay (font + HSI texture files; real extracted
assets only ever live there, never in this repo). The shared renderer
has a generic asset seam (atlas text behind `gtxt()`, named-part
`drawPart()` for the HSI) that is a no-op/fallback when overlay assets
are absent. Public build fails on private references, overlay
canaries, gated-path links and PNG/WebP data URIs; full build
hard-fails without both overlay files and positive-controls on
overlay assets + noindex chrome. Legacy build stays byte-identical.
Backport lessons applied day one: no invented softkey rows (legacy
ENGINE-on-PFD lesson), click-to-start, selection guard, press feedback.

## Capture checklist — remaining (WebGPU Chrome, oracle trainer)
Done Dec 22, 2026: PFD L1+sublevels, MFD groups/pages/rows listed above,
EIS SR20+SR22T, GMC/GCU labels, boot flow.
Still to capture: SR22 everything; popup windows (TMR/REF, XPDR
Code, DME, Nearest, Alerts); AFCS modes engaged; remaining Map/Aux
page rows; Demo POS/VEL defaults; bezel touchpoints. Native raster
settled slice 10: guest 1024x768, display 840x592 anisotropic.

## Plan
Slice 1: inventory + static prototype + build/test seam.
Slice 2 (Dec 22, 2026): interactive softkey state machine PFD+MFD with
verbatim captured rows/sublevels/Back/toggles/popups, MFD page-group
tabs, per-airframe EIS (SR22 placeholder), GMC/GCU label panels.
Slice 3 (Dec 22, 2026): rendering rebuilt to measured geometry/colours
(above): SVT sky/ground/runway, tapes, roll arc/pitch ladder, HSI,
inset + MFD nav-map styled placeholders, top bars/bottom info strip,
MFD Engine page (5 round gauges, CHT/EGT panels, electrical/fuel/TKS/
oxygen/air-data boxes, captured SR20 values; SR22 placeholder, SR22T
captured values), EIS strip measured layout, bezel #343434 asymmetric.
State machine/labels unchanged from slice 2.
Slice 4 (Dec 22, 2026): **SVT locked out** (Guy: synthetic-vision
runway punted; Terrain master toggle disabled/greyed with
Pathways/HDG LBL/APT Sign as oracle Terrain-off, Wire underlined on;
no runway/terrain rendering). Close-detail redraw from SVT-off oracle
capture: flat blue/brown attitude, pitch ladder, FD chevron, translucent
tapes, HSI, inset, top/bottom bars, MENU brightness + Demo POS/VEL
popups; MFD Nav Map / Engine / WPT Airport Information (KIXD) / Aux
Weight & Balance / FPL Active / CHKLST / NRST Nearest pages drawn to
measured panel rects with captured values (checklist notes abbreviated).
Map symbology remains original placeholder density, not chart data.
Next: data/weather reuse, mobile/fullscreen. No deploy without
maintainer go-ahead.

## Maintainer decisions (Dec 22, 2026)
- `/perspective` may be public (indexable/linked, unlike the legacy
  private build which stays unlinked).
- Private gated equivalent of this page: yes, build it (same pattern
  as the legacy private build; never linked from public pages, and
  its path is not spelled out in public docs).

## Slice 5 overlay-diff (Dec 22, 2026)
True 50% blend + difference overlay vs SVT-off oracle PFD capture
(display rect x436-1483, y155-910 in screenshot; earlier crop truncated
bottom at 865 causing systematic vertical offset). Fixes: ALT tape ticks
on LEFT edge with no white spine (ASI spine stays right), ALT drum value
box with left tip, VSI notched tape + black LEFT-pointing arrow shaft,
fixed roll index inverted triangle tip-down against arc top with moving
up-triangle + trapezoid below, roll ticks outward, arc extent/radius,
pitch minors every 2.5deg, horizon y0.364 / tape top 0.105 / top bar
0.073, ASI/ALT/VSI scales, HSI label radius + heading bug, top-bar
DIS/ETE, ID/baro/V-speed/info-strip positions. SVT remains locked out.

## Slice 6 native-PNG rebuild (Dec 22, 2026)
Ground truth: trainer Screen Capture PNG (1110x751 unit, display crop
840x592, aspect 1.419; trainer presentation, ~6% wider than native
1024x768 LCD). Raster adopted 1280x902. Element-internal geometry
measured pixel-exact from native crop: top bar 43, horizon y219, info
strip y525-568, softkeys y569-591 pitch 70, ASI x127-197 (numbers
right edge x168, spine x188-195, parked value 20, 44px/10kt), ALT
x578-663 (numbers right-aligned x658, ticks left, 44px/100ft, drum
x627-659 y195-244), VSI x664-708 (arrow x665-718 y211-226), roll arc
centre (377,219) r152 extent +-60deg, pitch 5.3px/deg, FD wing tips
x288/466, HSI centre (377,454) r131, inset x0-196 y389-548, GS/TAS
y350-370, NO WIND/DME boxes, top-bar boxes 0-204/213-626/635-839.
Rendered at exactly 840x592 and diffed vs native crop (blend +
difference); key label bboxes align within ~2px. Remaining deltas:
inset map symbology density placeholder, Arial font face approx,
tape translucency/gradient approx, SR22 placeholder, MFD not yet
native-PNG measured. SVT remains locked out. No push/deploy.

## Slice 8 MFD native-PNG rebuild (Dec 22, 2026)
Native Screen Captures for Nav Map, EIS Engine, WPT Airport, Aux W&B,
FPL, CHKLST, NRST (1110x751 units, display 840x592). MFD drawing now
in native px (drawMFD scales raster->840x592): top bar y0-42, softkeys
y569-591 pitch 70, EIS strip x0-122, right panels x613-833, WB panels
x142-542/554-818 on #1f1f1f, FPL panel x482-833, CHKLST x130-832,
EIS gauges centres x84+168i cy128 r72, temps panel x14-566 y217-385,
electrical/fuel/air-data x578-828. Colours sampled: green #00ff00,
cyan #00f0f1, magenta #c605c9, land #677d20. W&B values updated to
capture (fuel 290LB, station 141.8, MAC 18.3%, current 2390LB);
GAL Used 7.6 (live value varied 7.5-7.7 across captures). Rendered
840x592 diffed vs each crop; panels/labels within ~2-4px, mean-abs
pixel diff 23.6-36.5 dominated by map symbology/font face. Remaining:
map/airport-diagram symbology original placeholder density, font face
approx, SR22 placeholder, bezel/GMC/GCU HTML. Local only, no push.

## Slice 9 guest-coordinate model (Dec 22, 2026)
Logical display adopted as 1024x768 guest px. The native 840x592
presentation is a uniform width scale s=840/1024=0.8203125 with a
vertical crop (592/s=721.68 guest px shown, 46.32 cropped), not an
anisotropic squash, so circles are circular in guest coords; the
1280x902 raster is exactly 1.25x guest width. Crop origin y0=23.16
(centred crop) derived from measured native anchors: top bar y0-42
and softkey row y569-591 both fully visible (neither edge pins the
crop), horizon native y219 -> guest 290, HSI centre native (377,454)
r131 -> guest (460,577) r160 (cx snaps to the 460 canvas centre),
EIS gauge centres native x80+170i cy130 r66 -> guest cx 98 pitch 207
(snaps to the 188px rect-family pitch; radius/centre from the PNG,
the 188 diameter contradicts the capture). PFD+MFD drawing now runs
under an explicit guest-coordinate ctx transform
(raster=1.25*(guestX,guestY-y0)); inner units map into that frame.
Arc gauges use the shared model: centre=rect centre, r=w/2, default
sweep 150->375deg, needle 0.4778w x 0.1194h, 49-segment arc, ticks
outer r inner r(1-0.2), tick-label radius 0.8r-10 guest px. Text is
laid out by per-glyph advance sums (tabular digits; regular +
condensed families by cap height), OFL stack horizontally scaled to
match, sized by cap height; softkey labels use the cap-15 advance
row (TMR/REF 65 guest px inside the 85.33 guest pitch). HSI parts
by radius fraction 1.0/0.8/0.44/0.25/0.055 of R, tick pair
short/long 0.57 (tick length reconciled to PNG), course arrow full
diameter. Tapes: column centre x34 field-local, width 70-71 guest
px, ALT scale=fieldH/range from the 200..1100ft table, drum thirds.
Mean-abs diff vs native crops at 840x592: PFD 26.3, Nav 22.9,
EIS 29.3, WPT 29.9, W&B 29.8, FPL 26.1, CHKLST 29.5, NRST 34.7
(slice 8: 25.9/23.6/32.8/31.7/32.3/27.0/32.7/36.5). Remaining:
PFD field rects are canvas-table candidates (bytecode undecoded),
VSI tick spacing unresolved, font-family/enum mapping unproven,
map symbology placeholder density, SR22 placeholder. SVT locked
out. Local only, no push/deploy.

## Slice 10 anisotropic full-frame transform (Dec 22, 2026)
Correction: the native 840x592 presentation is anisotropic
full-frame, sx=840/1024=0.8203125, sy=592/768=0.7708333, crop
y0=0 exactly — the slice-9 uniform-scale-plus-centred-crop model
(y0=23.16) is rejected (it implied a different crop top per anchor,
spread 40 guest px; nine anchors fit anisotropic to <=1.3 display
px). Guest circles render as ellipses on the 840x592 raster
(ry/rx=0.9396): HSI disc/ring and arc gauges are ellipses; the roll
arc stays a display circle (3D-projected, r~152 native px both
axes). PFD field rects (guest, decoded canvas table, PNG-verified):
ASI (154,115,87,340), ALT (703,114,106,342), VSI (808,131,55,307);
horizon centre (460,285); HSI centre (460,582), ring/label radius
146, long-tick outer ~160.3 (ticks extend ~14 guest px beyond the
ring; 146 is not tick-outer). Tick/pitch guest scales: ALT
57.0px/100ft (=342/600ft), ASI ~56.4/10kt (candidate 340/60kt),
VSI ~67.6/1000fpm (candidate 270 usable/4), pitch ~6.92px/deg
(3D-projected, candidate 7.0). Mean-abs diff vs 840x592 native
crops: PFD 26.10, Nav 22.75, EIS 29.09, WPT 29.71, W&B 29.50,
FPL 25.90, CHKLST 29.18, NRST 34.45 (slice 9 re-rendered same
harness: 26.16/22.74/29.06/29.69/29.48/25.88/29.17/34.43; HSI
region 25.78->25.42, VSI/ALT 28.69->28.62). Residuals: font face,
inset/map symbology density, ASI exact visible range, VSI usable
height form, std/arc HSI variant ((460,641)/175 pair) unresolved.
Local only, no push/deploy.

## Slice 11 SR22 manual config + SR22T complete (Dec 22, 2026)
SR22 built from manual-proven structure (Pilot's Guide Fig 3-3/3-6):
6-bar CHT and plain 6-bar EGT (no TIT — EGT/TIT L/R is SR22T-only),
fuel scale F/40 per side (SR20 F/25), black ROP/LOP target-FF band
(SR20/SR22T cyan LOP marker), strip Batt1 A + Ess Bus V above the
CHT/EGT bars, TKS/O2 optional on the Engine page. SR22 V-speeds and
demo numerics are unknown (runtime aircraft config; absent from
manual and DLL tables) and render as explicit amber "?" markers in
the SR22T-family layout — PFD V-ref bugs, TMR/REF rows, %Power,
EIS strip and Engine page — with empty bars/no needles where the
demo state is unknown; nothing borrowed from SR20/SR22T. Fuel total
92 gal and Alt1/Alt2+Batt1 / Ess+M1+M2 presence are inferred from
the shared SR22/SR22T strip figure and labelled inferred in code;
Engine/System softkey row is an inferred candidate (= SR22T),
labelled in the status line when used. SR22T completed: TIT,
F/40, cyan LOP, %Power 44, EGT/TIT 1550, fuel 92, Ess 27.0 /
M1+M2 32.0, TKS 2.6 gal, O2 1750 psi, V 103G/92Y/88X/77R; strip
now Batt1/Ess for all airframes (TIT/TKS/O2 are Engine-page items)
and the strip EGT panel no longer clips above the softkeys.
Diff vs native crops (SR20 states): PFD 26.10, Nav 22.79, EIS
29.09, WPT 29.74, W&B 29.53, FPL 25.93, CHKLST 29.21, NRST 34.49
(slice 10: 26.10/22.75/29.09/29.71/29.50/25.90/29.18/34.45; small
strip-compaction cost, EGT row now visible). Blocked on SR22
oracle capture for V-speeds/demo numerics/Engine row. Local only.

## Slice 12 popups/state + bezel/GCU/GMC panels (Dec 22, 2026)
State completeness: slot 12 Message (inverted, unacknowledged) ->
Alerts after ack; 45 s sublevel revert; Back slot 11; green
underlines for layout/wind/map overlays/DME-info/ALT-units/XPDR
mode; AOA value cycle Off/Auto/On; Detail cycle All/3/2/1; DME
info-window toggle; Bearing1/2 NAV1/NAV2 (GPS/Off manual-only,
flagged); STD Baro; Sensors/Lightning subrows uncaptured (status,
not invented); VFR/EMERG code values unknown (legacy 1200 not
assumed); Ident SPI 18 s indication. Popups TMR/REF (Timer,
Vspeeds, MINS, Position), XPDR Code entry, DME Tuning Mode NAV1,
Nearest, Alerts share the measured Demo POS/VEL exemplar anchor
guest (716,491,302,220) as a labelled candidate rect. PFD Opt
tree complete per oracle row; HSI Map layout (210-degree rose map,
GPS|NO DTK|ENR strip, TA OFF SCALE) and Map Off/Inset/Trfc forms.
AFCS: GMC AP/FD/HDG/NAV/APR/ALT/VS/FLC/VNV/LVL state with
annunciations in the top-bar centre box (lateral left, AP centre,
vertical right, active green) — layout candidate-labelled, no
engaged capture. Original bezel panels from geometry: artwork
1352x976, display rect (164,76,1024,768), knob columns x76/x1276
with measured radii, 12 hardware softkeys (centres
206.7+85.33i, y896) clickable; GMC 800x270 (HDG/ALT SEL knobs,
pitch wheel measured) and GCU 748x664 (wheel zones measured)
original key layouts, verbatim labels. Diff vs native crops:
PFD 25.71 (Message inverted), Nav 22.79, EIS 29.09, WPT 29.74,
W&B 29.53, FPL 25.93, CHKLST 29.21, NRST 34.49. Blocked: popup
captures, AFCS engaged capture, per-key bezel/GCU/GMC rects.
Local only, no push/deploy.

## Slice 13 map density/declutter, tests, unknowns (Dec 22, 2026)
Measured vs native 840x592 crops: obstacle-red coverage was
nav 1.07% vs native 0.48%, FPL 2.08 vs 0.53, inset 3.36 vs 1.33;
land median native #6b7e21. Obstacle stars shrunk (map 10->7px,
inset 11->8 raster px, stroke 3->2), land #6b7e21 (map) /
#6b8021 (inset; airport-diagram pages keep brighter #738421,
measured), airspace blue stroke 2->3. Resulting coverage nav red
0.51% / blue 1.45% (native 0.48/1.34), median exact. Declutter:
Detail All/3/2/1 (PFD Map/HSI and MFD Nav Map, value cell) scales
obstacle/label density 1/0.7/0.45/0.25. Tests added: declutter
density, MFD Detail cycle, bezel display-rect percentages,
mobile viewport/responsive bezel/click-to-start; mobile page
screenshot audited at 390px. Diff vs native crops: PFD 25.68,
Nav 22.53, EIS 29.09, WPT 29.74, W&B 29.53, FPL 25.69, CHKLST
29.21, NRST 34.49 (slice 12: 25.71/22.79/29.09/29.74/29.53/
25.93/29.21/34.49). Unknowns/capture list refreshed above.
Residuals: font face, map symbology placeholder density (not
chart data), inset black coverage still high (traffic tags).
Local only, no push/deploy.

## Slice 14 private/full seam (Dec 22, 2026)
Build-time variant stripping + `__VARIANT__`, overlay placeholder
injection, generic atlas-text/`drawPart` seam with vector/OFL
fallback, leak-audit denylist/canary/base64 heuristic, and scrub of
the gated path literal from public docs. No deploy in this slice;
private overlay generation and gated deploy wiring live in the
private repo. Public rendering is unchanged when assets are absent
(synthetic-fixture seam test in `tools/test-perspective.mjs`).

## Slice 16 inset/EIS/anchors/perf/mobile polish (Dec 22, 2026)
Inset black coverage was 26.0% vs native 12.9% (840x592 crop):
root cause was draw order — the bottom info-strip background
overpainted the inset bottom (TA OFF SCALE / UNRES boxes) and HSI
disc overlap. Background now draws before inset/HSI; traffic tags
shrunk to native 37x16 display px (56x24 raster), HDG/AUTO boxes
to native width. Result inset black 15.7% (native 12.9), PFD diff
25.58 (slice 13: 25.68).
EIS Engine gauges inverse-mapped from native green-arc extent
(x18-142, arc top y69): centres x80+170i, cy128, r62 display;
guest cx97.5, pitch 207, cy166, r75.6, diameter 151 guest px —
the 188px rect family contradicts the capture and is not used.
Text-anchor audit (OCR word centres, native vs render, all 8
pages): PFD median dx-1/dy-2, FPL -1/-2, NRST 0/-1; the outlier
was the MFD EIS strip, whose rows drifted +8..+35px low. Strip
rows re-anchored to native projection measurements (RPM124,
Man148, fuel bars 166-232, GAL Used284, OilF308, OilPSI344,
Batt382, Ess404, CHT label482, EGT554; CHT/EGT bars taller).
Nav diff 22.66 -> 21.93, NRST 34.87 -> 34.15.
Performance: no rAF loop (1s expiry interval only); full
two-canvas render measured 8.0ms in headless Chrome. Mobile:
390px screenshot audited; unit/panel widths 97vw -> 100% to remove
horizontal overflow. Local only, no push/deploy.

## Slice 17 bezel/keyboard fidelity (Dec 22, 2026)
Reference inventory: deployed panel control rects (GMC 800x270,
18 records; GCU 748x664, 79 records) and panel bitmaps
(1024x1024 24bpp, occupied crops above) are available to the
private overlay only; no loose bezel image exists (guest quads,
2300x2048 capture texture), so bezel art is public vector and the
full-variant seam is ready for bezel images if ever extracted.
Native 1110x751 units measured pixel-exact: display x134-973
y59-650, strips 134/137/59/101, softkey pitch 70 native,
hardware softkey-1 centre native (188,691) = artwork (230,898)
— correcting slice 12's 206.7 — face 44x22 native, PFD key cols
x1006-1042/1054-1090 rows y510-536/546-572/582-608, GARMIN
header white bbox x525-591 y15-24, bezel #343434, bands #1f1f1f.
Public redraw: original SVG panel art (gradients, printed
labels, arrows/markers, screws, dividers, SD slot, lamp) with
HTML buttons as the visual keys/knobs on exact rects/centres —
PFD/MFD bezels (knob columns x1276/x76, concentric knob faces,
flip-flop, D->/MENU/FPL/PROC/CLR/ENT grid, 12 hardware
softkeys), GMC 707 (10 exact key rects, HDG/ALT SEL knobs,
ribbed DN/UP pitch wheel, LVL cyan, AP boxed), GCU 479 (55
visual keys: function grid, numeric blue-ring row + +/-, QWERTY
47px keys pitch 60/78, BKSP/CLR/ENT, HOME, flip-flop/EMERG,
VFR bracket, RANGE/FMS/MULTI/VOL knobs). Private seam: overlay
panel images replace GMC/GCU SVG art, same buttons become
transparent hit areas. Residuals: unit aspect 1352/976 vs
native presentation 1110/751 (display-rect fractions match);
knob visual radii measured approx (±3 artwork px); MFD blue
tuning arcs reproduced as printed art. Local only, no push.

## Slice 18 motion/sim + control coupling (Dec 22, 2026)
Demo flight dynamics loop (rAF, only while running; ground state
= capture state until started): attitude pitch/roll with horizon
pitch shift + roll rotation, coordinated turn, energy trade
(throttle/pitch -> IAS), altitude/VS, position, moving traffic
with relative-alt tags, live engine (%Pwr/RPM/Man/FFlow/oil/
CHT/EGT from throttle; SR22 unknowns stay ?), live tapes/HSI/
heading bug/course, GS/TAS, FLT/UTC clocks, map range/DTO leg.
Controls drive state: knob drag/wheel (Shift = coarse/outer
ring) + click-push for HDG bug/sync, ALT SEL/sync, BARO/STD,
COM/NAV standby tuning + flip-flop, CRS/centre, RANGE, FMS
page group/page, GCU MULTI by selected COM/NAV/CRS/XPDR, VOL,
DN/UP pitch wheel -> VS select; GCU Direct-to/MENU/FPL/PROC/
CLR/ENT/HOME, COM/NAV/CRS/XPDR select, QWERTY/numeric entry
(DTO waypoint, scratch), flip-flop, IDENT; GMC AP/FD/HDG/NAV/
APR/ALT/VS/FLC/VNV/LVL engage with FD chevron and candidate-
labelled annunciations (no engaged capture). Arrow keys fly
AP-off, +/- throttle. Model is plausible demo dynamics, not
flight-model fidelity. Local only, no push.

## Slice 19 Aux candidate pages (Dec 22, 2026)
XM Radio, System Status, System Setup, GPS Status, Utility,
Trip Planning, Video, ADS-B Status, Connext Setup and Databases
pages implemented as candidate pages: page/field/softkey labels
from Pilot's Guide 190-02183-03 (manual inventory §§7,10),
layout/values/softkey positions uncaptured and labelled
CANDIDATE on-page and in status text. Softkeys toggle candidate
options. Local only, no push.

## Slice 20 Map/WPT/NRST/FPL candidate pages (Dec 22, 2026)
Traffic Map (live demo traffic, range rings), Stormscope,
Weather Data Link, TAWS-B and IFR/VFR Charts map-family pages
over the original map base; WPT Intersection/VOR/NDB/User
Waypoint, NRST Intersections/NDB/VOR/User/Frequencies/
Airspaces, FPL Standby/Catalog candidate pages; Airport Info
Chart/Info/DP/STAR/APR/WX subkeys candidate-labelled. Labels
from manual §§5-6,10/Table 1-5; layout/values uncaptured,
labelled CANDIDATE on-page. Local only, no push.

## Slice 21 EIS subpages + PFD popups (Dec 22, 2026)
EIS Anti-Ice and Initial Usable Fuel full subpages (verbatim
rows; Full/Tabs/Undo/W&B actions, Tabs value candidate),
Assist lean banner on Engine page, PFD popups completed
(running TMR timer, Nearest frequencies, Setup backlight
candidate fields, Alerts demo state, Direct-to/PROC/entry
windows from slice 18). Remaining uncaptured screens and exact
oracle capture steps are listed in the capture-needed list
maintained with the research notes. Local only, no push.

## Slice 22 bezel labels + scalable layout (Dec 22, 2026)
Bezel label sizes/positions re-measured on the native 1110x751
unit (white-pixel bands): top labels 17 artwork px with baseline
4-8px above the knob face, PUSH 10px / second line 11px (PAN
15px), VOL/EMERG/DEFAULT MAP 9-10px, GARMIN 18px — fixing
PUSH 1-2/BARO, DEFAULT MAP/FMS and VOL PUSH SQ collisions/clip.
Layout is scalable vector: stage to 2400px, units flex
side-by-side to 1180px each (wrap on narrow), GMC/GCU panels to
1100/900px, canvas backing store follows displayed size x DPR
(cap 3200) with guest transforms scaled accordingly, re-render
on resize. Verified 2560px (unit 1176px) and 390px mobile (no
horizontal overflow, 2x backing). Local only, no push.

## Slice 23 softkey alignment (Dec 22, 2026)
Guy: bezel buttons did not align with the onscreen softkey markers.
Re-measured on the native 1110x751 unit PNGs (display x134-973
y59-650): onscreen softkey cells pitch 70 native (840/12), centres
169+70i; hardware button faces/triangle centroids pitch ~66.7
native, centres ~188.8+66.7i (face runs and white-triangle
centroids agree) — the native rows are centred as a group but the
pitches differ, so native button-vs-cell offset runs +19.8px at
softkey 1 through ~0 at softkey 7 to -16.4px at softkey 12.
(Slice 17's "softkey pitch 70 native" described the onscreen cells,
not the button row.) Our artwork row sat at 230+85.33i against cell
centres 206.67+85.33i: a constant +23.33 artwork px (+19.2
native-equivalent) at every position, both units. Fix: button
centres derived from the display rect itself,
164+(i+0.5)*1024/12 (softkeyX0 = 164+1024/24, pitch = 1024/12
exactly, softkeyY 898 unchanged), %-positioned over the same unit
box as the canvas, whose display-rect percentages went from 2dp to
6dp (12.130178%/75.739645% etc.). Hardware button centre x now
equals onscreen cell centre x by construction at any scale, PFD
and MFD — a deliberate departure from the native button-row
position/pitch in favour of marker alignment. Verified by
screenshot with a vertical grid overlay through button+cell
centres and by DOM rect measurement at 2560/1400/390px viewports
(max |offset| 0.018 CSS px, subpixel layout quantisation; was
~+20.3px at a 1180px unit). Local only, no push.

## Slice 24 demo dynamics depth (Dec 22, 2026)
Flight model deepened from slice 18's kinematic demo (plausible
trainer dynamics, not flight-model fidelity; captured ground
state unchanged until the demo starts): yoke/rudder/trim axes
with stability + inertia, pitch/roll/yaw coordination (bank/TAS
turn rate, rudder-vs-required slip ball, adverse yaw), throttle
lever vs spooled power (tau ~1.4s up / 0.9s down) driving
%Power/RPM/manifold (ambient-capped)/FF/oil/CHT/EGT with thermal
lag, energy trade (thrust-drag-gravity: pull climbs/decels,
push descends/accels, induced drag in turns), standard-rate
(3deg/s) AP bank limits, FD/AP coupling for HDG/NAV/APR (track
modes crab into wind, cross-track capture, APR ~3deg glidepath)
and ALT/VS/FLC/VNV/LVL (VS/FLC/VNV capture ALT, armed
annunciation; FD alone displays targets and never flies the
aircraft; AP with no modes = wings-level/pitch hold), ESP
roll/pitch soft protection (candidate limits 40deg / +25/-20deg,
pilot force overrides most of the nudge), normalised AOA
indication + stall warning/break/recovery (candidate 78%/100%
of a 60kt 1g reference, load-factor scaled), wind vector
(TAS->GS/track, position from GS/track), traffic relative
motion (own GS/track vs traffic speed/heading/VS, trend tags),
map pan/range live (ground symbology offsets with ownship
travel + pan, RANGE push toggles pan, arrow keys/drag MFD pan,
range rescales), fuel burn integration (L/R quantity, used+
remaining=capacity, EIS rem/time/range/econ), pitch trim
(slider, ,/. keys, AP auto-trim candidate). Inputs: held arrow
keys = yoke, Q/E rudder, +/- throttle, 0 centre, mouse/touch
drag YOKE pad (springs to centre), throttle/trim sliders, wind
dir/kt inputs, live telemetry readout, scenario presets
(takeoff ground roll/rotation/climb, cruise AP HDG/ALT,
approach APR descent to touchdown, steep turn, stall demo;
also ?scenario=<name> shareable autostart). ESP/AOA/stall
thresholds, slip-ball/AOA forms and AFCS annunciation layout
remain candidate-labelled (uncaptured) on-page and in status
text. Dynamics invariants in tools/test-perspective.mjs
(spool lag, energy, standard rate, FD-only, mode captures, ESP,
stall/recovery, wind vector, coordination, traffic closure,
map pan/range, fuel integration, scenario outcomes).
Local only, no push.

## Slice 25 candidate refine / AFCS / popup geometry (Dec 22, 2026)
Candidate pages refined against the manual inventory without
inventing values: Aux XM Radio/System Status/System Setup 1+2/
GPS Status/Utility/Trip Planning/Video/ADS-B/Connext/Databases,
Map Charts/Traffic/Stormscope/Weather Data Link (XM product row)
/TAWS-B, WPT Intersection/VOR/NDB/User, NRST pages and FPL
Standby/Catalog now navigate their manual sublevels (Radio/Info/
Channel/More/Volume, Setup 1/2, Timer/Trip/Scheduler, Manual/
WPTs/CUM/REM, Video Setup, Connext Pair, Databases Details,
CHRT Opt/DP/STAR/APR/NOTAM/Full SCN, ALT Mode/Motion/SURF,
Strike/Cell, More WX, Inhibit, FREQ auto-tune, catalog
New/Store/Preview/Activate/Delete) as candidate panels with
"?" / "----" values. Unproven slice 19/20 demo-looking values
(XM channels/presets, LRU OK, SV bars, flight ID, video %,
Tabs fuel quantity, Anti-Ice times) removed. Nav Map Map Opt
sublevel (Traffic/Inset/TER/AWY/STRMSCP/NEXRAD/METAR/Legend,
manual labels, candidate slots) drives candidate overlays;
Airport Info Chart/DP/STAR/APR/WX subpages and FPL View
Wide/Narrow are candidate panels/layouts. AFCS annunciation
model from manual Fig 7-2/Tables 7-1..7-5: lateral left / AP
centre / vertical right, armed white / active green, reference
beside active (HDG bug, ALT ft, VS fpm, FLC kt), defaults
ROL/PIT, ALTS auto-armed capture (correcting slice 24 "ALT"
armed), NAV→GPS/VOR, APR→GPS/LOC with GP/GS armed, VNV
VPTH+ALTV, armed→active 10 s flash, manual limits PIT
-15..+20, roll 25, VS -3000..+1500/100, FLC 80-185 (VS wheel
and FLC capture now clamp to manual ranges). Popup geometry
from constants: measured Demo POS/VEL exemplar right edge
1018 / bottom 711 guest kept as candidate anchor, width/height
derived from content advance widths (popupLayout, pure/tested)
instead of a fixed box/guessed value column. Font-anchor audit:
every softkey label fits the 85.33 guest pitch (worst TAS STBY
75.0 guest px at cap-15 advances); candidate panel lines shrink
by advance sum to panel inner width. Map remains original
placeholder symbology (bundled real map data covers the East
Coast, not the KIXD demo area, so it is not reused here);
SR22 V-speeds/demo numerics/gauge bands remain "?" — manual
research confirms they are runtime config, not in the guide.
Residuals needing oracle captures: all candidate page layouts/
values/slot positions, AFCS engaged annunciation strings/cells
(APR/VNV/LVL/ESP/MINSPD/MAXSPD), popup rects/fields, SR22
everything, bezel touchpoints. Local only, no push/deploy.

## Slice 26 real data wiring (Dec 22, 2026, parity phase A item 1)
Shared legacy modules now drive Perspective+: `data-faa.js` (FAA
CIFP/NASR cycle 2026-11-26, KCDW-region: 156 airports, 1801
points, 301 approaches/80 STARs/5 SIDs), `data-map.js` (Natural
Earth 10m + CIFP airspace), `charts-data.js` (FAA d-TPP cycle
2612 plates, KCDW/KTEB/KHPN) and `wx.js` (IEM METAR/TAF/SIGMET/
PIREP/cells/surface, Open-Meteo winds/freezing, RainViewer radar,
NWS alerts; SAMPLE fallback labelled; public LTNG/CLD TOP
synthetic, private overlay may inject live LTNG via the same
`/*@overlay-ltng*/` seam as legacy). `build-perspective.mjs`
inlines them ahead of `perspective.js` (data-faa legacy
WPTS/PROCDB tail stripped; Perspective reads FAA_WPTS/FAA_PROCDB
directly); legacy bundle byte-identical (sha256 a5c236ba…).
`wx.js` runs unmodified via legacy-shaped `S.lat/lon/tas/fpl/mfd/
altBug` getters delegating to Perspective state; live WX starts
on click-to-start/demo start only. Real tangent-plane map
renderer (heading-up Nav Map/inset/HSI-map/FPL mini-map, north-up
NRST/WPT) draws land/water/urban/rivers/roads/states/cities,
CIFP airspace by class (candidate colours), airport/VOR/NDB/fix/
user symbology, route/DTO magenta line, demo traffic, METAR
category flags, NEXRAD sample cells or RainViewer tiles, LTNG.
Detail All/3/2/1 is functional declutter (kinds, labels, roads/
urban, airspace floors). NRST Airports/Intersections/NDB/VOR/
User/Frequencies/Airspaces, WPT Airport/Intersection/VOR/NDB/
User, Airport Chart/DP/STAR/APR/WX subpages, IFR/VFR Charts
(real plate image + list), Traffic/Stormscope/Weather Data Link
pages, Databases/GPS Status and the PFD Nearest popup all show
real values with candidate layout labelled; attribution line
(FAA cycle + LIVE/SAMPLE) on-map and in the footer (FAA/Natural
Earth public domain, IEM, Open-Meteo CC BY 4.0, RainViewer).
Coverage honesty: the captured KIXD ground state is outside the
KCDW subset, so it keeps the captured depiction plus an
outside-coverage note; the "FAA data area (KCDW)" control (or
DTO/FPL into coverage) repositions the demo airborne SW of KCDW.
Residuals: TAWS-B terrain (no terrain data — candidate),
airways (not in subset — candidate label), chart coverage only
3 airports in the shared subset, radar tiles not heading-rotated
(candidate), airspace/symbology styling candidate. Local only,
no push/deploy.

## Slice 27 FPL/PROC editing (Dec 22, 2026, parity phase A item 2)
Full flight-plan editing over real CIFP waypoints: active and
standby plans (add via New WPT + GCU QWERTY with match list and
match-completion on ENT, delete, move legs, ACT Leg, standby
activate swap), catalog store (GCU name entry) / preview (dashed
route on map) / activate / delete, user waypoints at present
position, direct-to with real DTK/DIS/ETE guidance, cross-track
from leg geometry, leg sequencing (close/abeam), ATK OFS parallel
offset, VNV profile (waypoint/altitude/FPA, TOD distance+time,
VS required, vertical deviation; AFCS VNV flies the profile VS
inside TOD; Cncl VNV / VNV D->). PROC window (GCU/PFD PROC key,
cycles APR/ARR/DEP, FMS scroll, ENT select, transition stage,
ENT load) loads CIFP approaches/arrivals/departures with
transition legs and missed-approach legs into the active plan;
approach activate (APR annunciation, GPS CDI), missed approach,
procedure remove; NRST/WPT LD APR opens the window for that
airport. FPL pages draw real DTK/DIS/ALT leg tables with cursor
(FMS push toggles cursor on FPL/NRST/WPT/Charts, ENT activates),
active-leg marker, loaded-procedure line, VNV panel and selected
waypoint METAR; PFD FPL/DTO/PROC popups and top-bar DIS/ETE and
HSI DTK strip are real. Candidate-labelled: all layouts, PROC
window form, VNV/ATK entry forms, catalog preview form.
Residuals: altitude constraints not in the CIFP subset (ALT
----), airway entry not in subset, holding patterns not modelled,
minimums ? (not in subset). Local only, no push/deploy.

## Slice 28 radio/nav tuning (Dec 22, 2026, parity phase A item 3)
COM/NAV 1+2 active/standby tuning via bezel knobs (fine 25 kHz /
coarse MHz, PUSH 1-2 selects the radio, bezel flip key swaps),
GCU COM/NAV/CRS/XPDR selection + MULTI knob (repeat COM/NAV
press toggles 1/2, MULTI push flip-flops/centres/idents), GCU
numeric direct frequency entry (11570→115.70, 118175→118.175,
band-checked) and XPDR code entry, volume/squelch (COM VOL/SQ)
and NAV ident audio (NAV VOL/ID) candidate state, NRST/WPT FREQ
auto-tune into selected standby (candidate). CDI cycles
GPS→VOR1→VOR2: VOR deviation/TO-FROM/station ID from the tuned
FAA station, LOC label on the loaded approach frequency, GPS
cross-track otherwise; HSI course arrow/deviation, CDI label and
ENR/OBS/TO-FROM annunciations follow. OBS (GPS CDI + active leg)
suspends sequencing and frees the CRS knob. DME window/box with
NAV1/NAV2/GPS source cycling, real distance/closing GS/TTS.
Bearing pointers 1/2 cycle NAV1/NAV2/GPS/OFF (GPS/OFF candidate)
with HSI arrows and source boxes. XPDR STBY/ON/ALT, softkey and
GCU code entry, ident SPI 18 s, reply indicator, VFR 1200 and
EMERG 7700 as candidate-labelled values (not in capture/manual
excerpts). PFD/MFD top bars show selected radio, frequency entry,
real DTK/DIS/ETE/DEST. Residuals: audio panel/marker/ADF not
modelled, LOC/GS deviation candidate (no glideslope geometry in
subset), DME tuning-mode form candidate. Local only, no
push/deploy.

## Slice 29 phase-B de-candidating (Dec 22, 2026, parity item 4)
Applied every proven/derived correction from DLL/manual mining
(oracle browser unavailable, not blocking): MFD page-descriptor
titles/groups/order for the Cirrus/manual subset (WPT/NRST gain
VRP, Aux gains Maintenance WiFi Setup + Connext in descriptor
order, FPL gains SurfaceWatch Setup; generic Weather Radar /
Weight Planning / diagnostics / AOA pages NOT shipped, TAWS-B
oracle title kept); field-registry HSI variants (std
(460,582)/r146 proven default, arc/overlay (460,641)/r175 with
arc inner 75 — mode selection candidate-labelled); softkey
reconciliations (PFD slot 1 blank proven, DME not ADF/DME,
Fuel-W&B not Fuel, W&B not Enter, no Option 3 / XPDR1/2 /
WX Radar rows; FPL View Wide/Narrow/Leg-Leg/CUM/Back, W&B
Graph Zoom/Back, Checklist Check/Return/Exit and Catalog
New/Activate/Invert/Edit/Copy/Delete/Import/Export as proven
vocabulary with candidate slots); popup titles/fields proven
(References, DME Tuning Mode, Nearest Airports, Direct To,
Procedures, Alerts FUEL QTY/SIMULATOR; rects beyond the Demo
POS/VEL exemplar stay candidate); AFCS manual state model and
ranges (armed white/active green, 10 s flash, PIT -15..+20 in
0.5 steps, roll 25, VS -3000..+1500 in 100s, FLC 80-185,
ESP >200 ft AGL, hypoxia 14,900/14,000/12,500 — engaged
annunciation form candidate); SR22T V-speed correction
Vy 103 / Vglide 92 / Vx 88 / Vrotate 77; SR22 structure only
with ? numerics (no borrowed values, 92 gal inferred only);
atlas advance-sum fit table vs 85.33 guest softkey pitch
(chunk assignment candidate). Capture-only items remain
candidate-labelled; capture list reprioritised (SR22, popups,
AFCS engaged, PFD sublevels, MFD groups, EIS, bezel).
390 asserts PASS, leak audit PASS, legacy bundle byte-identical
(sha256 a5c236ba…). Local only, no push/deploy.

## Slice 30 text overrun fix (Dec 23, 2026)
Guy screenshot (live /perspective, MFD EIS strip at full power):
label/value pairs did not collide horizontally under the ADV
advance model (gaps 18-46 native px, ink-confirmed). Root causes:
(1) %Pwr arc strikes through "% Pwr"/"100" text (arc centreline
x18.3/103.7 at text y104, text spans 18.4-53.6 / 71.8-112.2);
(2) true text/text overlap R vs FFlow value (6.8 native px,
"R13.5" merge); (3) Man "Hg descender vs fuel-scale F;
(4) MFD regular-family text 5-14% wider than PFD condensed for
the same strip; glyphs render ~10% taller than the width model
(CAP_RATIO 0.66 + horizontal unit for a vertical quantity).
Fix, systemic: gtxt opts.maxW field-fit squeeze (public + atlas
paths) applied to EIS rows, softkeys, top-bar fields; opts.halo
dark outline for text over arcs/map; anchors fixed (FFlow value,
DEST/ETE, 1C/2M right-anchor, tape-edge label suppression,
FEET/baro below tape, AUTO range box clear of 330 label, NRST
freq row spacing, inset label draw order). Programmatic text-box
audit over all pages/rows/popups/airframes/scenarios: remaining
overlaps are covered-by-design (tape drum, engine window over
inset, popup over FEET, rotated W&B axis label). Values unchanged,
zero invention.
