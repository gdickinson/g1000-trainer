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
