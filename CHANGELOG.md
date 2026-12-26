# Changelog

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
