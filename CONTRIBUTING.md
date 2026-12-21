# Contributing
- DCO: sign off every commit (`git commit -s`). By signing you certify the
  Developer Certificate of Origin (developercertificate.org). No CLA.
- NEVER add proprietary/extracted assets: no Garmin/Cessna bitmaps, fonts,
  sounds, databases, decompiled code, screenshots traced as assets, or
  private-feed code/credentials. Original redraws + open-licensed assets only,
  with provenance stated in the PR.
- Shared logic lives here (public repo is source of truth). A private overlay
  build consumes this repo; keep the asset seam clean: font/textures are
  injected at build (`tools/build-demo.mjs --overlay`), never hard-code
  private assets or private URLs.
- Fidelity rule: no invented menus/softkeys/labels. Cite a public source
  (pilot guide, FAA data) for behaviour changes; flag unknowns, don't guess.
- Tests: `node app/harness.mjs && node tools/build-demo.mjs /tmp/i.html --variant=public && node tools/leak-audit.mjs .`
- Small PRs, one concern each. Maintainer (incl. AI maintainer Hatch) reviews,
  may request changes, merges squash by default.
