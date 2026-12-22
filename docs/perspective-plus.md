# Cirrus Perspective+ (G1000 NXi) — spec, inventory, provenance

"Perspective+" is Cirrus's name for its G1000 NXi installation, including
the extra keyboard rig and controls (GCU 479 keypad, GMC 707 autopilot
panel) — not a separate Garmin product line (Guy, Dec 22, 2026).

Additive second app (`/perspective/`), legacy G1000 untouched. Zero-invention
rule: every value below is labelled extracted / measured / unknown.
Placeholders in the build are labelled as placeholders on screen.

## Sources, ranked
1. Online trainer oracle (recompiled SR2X trainer v20.81, SR20/SR22/SR22T,
   PFD+MFD+GCU 479/GMC 707-20) — behavioural ground truth. **Blocked on
   this VM: WebGPU unavailable** (`navigator.gpu === undefined`, Vulkan
   init fails). Shell/bundle facts extracted: startup flow (database
   summary → Cirrus logo, rightmost MFD softkey → GCU ENT accepts initial
   fuel → Weight & Balance Confirm 2nd-from-right → MENU×2 Demo Mode
   POS/VEL), asymmetric bezels (PFD knobs right, MFD NAV left), GMC/GCU
   panel label inventories. Screen-level facts await captures in a
   WebGPU-capable Chrome (checklist below).
2. Garmin Pilot's Guide 190-02183-03 Rev. A, SR2x, software 2647.N3+ —
   page/softkey/menu/EIS inventory below, cited by printed page.
3. Decompiled third-party repo — contains **no** Cirrus reconstruction
   (its decompiled/Rust work is Cessna NAV III); Perspective+ there is the
   same recompiled oracle. Behavioural facts only, no code/assets copied.

## Known (manual-cited)
- Displays: two 12" GDU 1250A (10" GDU 1050A optional), p1. Resolution
  stated nowhere; embedded figure captures are 1024×768 / 4:3 (Fig 3-1
  p95) — build uses 1024×768 as measured-from-figure placeholder.
- Bezels asymmetric (Fig 1-2 p4): COM+BARO PFD right strip; NAV MFD left
  strip; joystick/MENU/PROC/ENT/CLR/FPL/Direct-to/FMS right strips;
  12 bottom softkeys; 2 SD slots/bezel. No HDG/ALT/CRS bezel knobs:
  HDG+ALT SEL on GMC 707 (Fig 7-1 p389), CRS + alphanumeric keyboard on
  pedestal GCU 479 (Fig 1-3 p6). No touchscreen described.
- PFD (Fig 2-1 p46): top bar % Power | nav/AFCS status | COM box; no NAV
  box on PFD (NAV top-left MFD). IAS tape 56 kt viewable (p48), ALT
  600 ft (p51), VSI (p54), HSI 360° rose or 210° HSI Map, inset map
  lower-left, layouts Map Off/Inset/HSI/Inset Trfc/HSI Trfc.
- PFD softkeys L1 (Fig 1-9 p21, Table 1-3 pp21–23): blank, Map/HSI,
  TFC Map, PFD Opt, OBS, CDI, DME, XPDR, Ident, TMR/REF, Nearest,
  Alerts. Sublevel tree inventoried (Map/HSI overlays, PFD Opt
  SVT/AOA/Wind/Bearing, XPDR, …); Alerts at all levels, 45 s revert.
- MFD groups (Table 1-5 pp28–29): Map / WPT / Aux / FPL / NRST / EIS +
  PROC loading pages. Nav-map L1 (Table 1-4, Fig 3-1): Engine, Map Opt
  far left; Detail, Charts, Checklist far right.
- EIS: strip on MFD left edge, full Engine page via Engine softkey
  (pp95–102). % Power arc, RPM+MAN numeric, L/R fuel + FF bars, oil
  temp/pressure band bars, Batt1 A/Ess Bus V, CHT/EGT bars 4-cyl SR20 /
  6-cyl SR22/T (+TIT SR22T).
- AFCS: GMC 707 + LVL + stick AP DISC/MET + TO/GA; status box top-centre
  PFD, armed white/active green (Fig 7-2 p391); modes PIT/ALTS/ALT/VS/
  FLC, ROL/HDG/NAV/BC, VPTH/ALTV (**VNV**, not VNAV), APR GP/GS, TO/GA,
  LVL. ESP, hypoxia auto-descent, SVT, TAWS-B, ADS-B traffic, XM/FIS-B/
  Connext weather, split-screen charts, checklists, Connext/Bluetooth.

## Unknowns (do not invent)
Native raster/geometry/fonts/colours; sublevel softkey left-to-right
positions; map symbology depiction; gauge band thresholds (flight
manual); chosen option fit (SVT/TAWS-B/TAS/weather source/ESP/AOA/TKS);
post-2647.N3 software changes; GCU/GMC exact artwork; startup-page
layouts beyond oracle shell facts.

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
Private seam: `--variant=full --overlay=DIR` requires
`textures-persp-full.js` in the private overlay (not yet created; real
extracted assets only ever live there). Public build fails on private
references/PNG data URIs, same as legacy.
Backport lessons applied day one: no invented softkey rows (legacy
ENGINE-on-PFD lesson), click-to-start, selection guard, press feedback.

## Capture checklist (WebGPU Chrome, oracle trainer)
1. Built-in Screen Capture (Ctrl+S) per display at startup; record PNG
   pixel dimensions (settles native raster).
2. Startup: database summary, Cirrus logo, Initial Usable Fuel, W&B.
3. PFD default + every L1 softkey sublevel row (photograph each row).
4. MFD nav map + EIS strip per airframe (SR20/SR22/SR22T), Engine page.
5. Each MFD page group/page title + softkey row; FPL active page.
6. GMC/GCU panels full-frame; AFCS status box with modes engaged.
7. Demo Mode POS/VEL screen and defaults; scenario dialog contents.
8. Bezel close-ups both displays (knob/key legends, SD slots).

## Plan
Slice 1 (this commit): inventory + static prototype + build/test seam.
Next: oracle captures → measured geometry → interactive PFD/MFD pages in
inventory order, harness per page, mobile/fullscreen, data/weather reuse.
No deploy without maintainer go-ahead.

## Maintainer decisions (Dec 22, 2026)
- `/perspective` may be public (indexable/linked, unlike the legacy
  private build which stays unlinked).
- `/perspective/full` private gated equivalent: yes, build it (same
  pattern as legacy `/full`; never linked from public pages).
