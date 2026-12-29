# FAA data cycle updates (automated)

The bundled nav data (`app/data-faa.js`, `app/charts-data.js`) is FAA
CIFP/NASR/d-TPP public-domain data on a 28-day AIRAC cycle. It is kept
current by `.github/workflows/data-update.yml` with no human or agent
in the loop:

1. **Daily 11:23 UTC** (after the 0901Z cycle flip), `tools/data_cycle.py
   check` streams the first ~2 KB of the FAA d-TPP `current.xml` and
   compares its cycle/effective date with the bundled data. Unchanged,
   not-yet-effective, or older cycles are a no-op — no download, no commit.
2. On a new effective cycle it downloads CIFP + NASR + d-TPP and rebuilds
   both data files (`tools/fetch_faa_data.py --cycle <date> --dtpp-cycle
   <code>`, `tools/fetch_charts.py --cycle <code>`), and updates the static
   cycle strings in README/index/perspective footers.
3. **Gates, all must pass or nothing is committed:**
   - dataset validation (`tools/data_cycle.py validate`): expected cycle,
     counts within 15% of the previous dataset (parsed from the data, not
     the header), no unresolved procedure legs, KCDW/KTEB/KHPN procedures
     and chart plates present, sane file sizes;
   - `npm test` (exactly CI);
   - golden screenshot diff. A data update is an intentional change, so
     up to 4 changed scenes are regenerated and included in the commit;
     more than that aborts for a human look (renderer drift / bad data).
4. It commits as `github-actions[bot]` (DCO signed-off) and tries to push
   straight to `main`. Branch protection's required `test` check rejects
   that push — the Actions token is not an admin and has no bypass
   (verified 2026-12-29, run 52631019223) — so on rejection it force-pushes
   the same gated commit to `data/cycle-<date>` and opens a PR. A PR opened
   with `GITHUB_TOKEN` does not trigger CI, so a maintainer pushes a
   trigger commit to that branch, waits for `test`, and merges. If the
   repo setting "Allow GitHub Actions to create and approve pull
   requests" is off, PR creation is refused too; the workflow then opens
   a "Data cycle <date> awaiting PR merge" issue instead of failing, and
   the maintainer opens the PR from the preserved branch. Tiles
   (below / `docs/us-data.md`) are not blocked by this: an explicit
   `tiles` dispatch runs even if the bundled-data job failed, as long as
   a cycle was detected.
5. A failed scheduled run opens/comments on a "Data cycle update failed"
   issue. Bundled data is left untouched, so failure mode is *stale and
   labelled*, never corrupt.

Manual runs: Actions → "Data cycle update" → Run workflow, with
`dry_run` to rebuild/validate/test without committing. A non-dry-run
dispatch only commits when run from `main`.

Out of scope for the pipeline: npm release and site deploy (private
pin-bump) remain deliberate maintainer steps, as do map/obstacle/terrain
data (slower cadence, separate fetchers). CIFP redistribution carries an
error-notification obligation — subscribe to FAA Safety Alerts for the
cycle. Training only, NOT for navigation; the in-app cycle label is the
authority on what is bundled.
