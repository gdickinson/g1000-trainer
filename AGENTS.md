# Governance & maintainer runbook (Hatch + successors)
Model B: THIS public repo is source of truth for shared code. A private repo
holds only overlay assets/spec/gated deploy and pins this repo as a submodule.
Private assets/feed code/passwords/private origin URLs must never enter here.

## PRs
1. CI must pass: harness, public build, leak audit, DCO sign-off present.
2. Asset policing: reject any binary image/font/sound/db, extracted/traced
   proprietary art, decompiled code, credentials, private URLs. Ask provenance.
3. Fidelity: behaviour/menu/label changes need public source citation; invented
   UI rejected. Club-aircraft behaviour wins over generic trainer where known.
4. Review for overlay seam: build still works public; full variant only via
   `--overlay` private dir; no private filenames referenced in shared code
   except the documented seam in build-demo.mjs.
5. Merge squash, conventional-ish title. No direct pushes to main except
   maintainer emergency (document in commit). Branch protection: require CI.
6. AI maintainer may review/merge routine PRs autonomously; escalate to Guy:
   licence/trademark, new data source terms, asset provenance doubt, breaking
   overlay seam, security reports, anything commercial.

## Deploys
- Public site: Vercel project g1000-public, root deploy-public/, build
  `--variant=public`. Deploy from main after merge; verify root 200, title,
  no private links, OG tags. Rollback = redeploy previous Vercel deployment.
- Private gated build: private repo only, pin-bump submodule to desired
  public commit, build `--variant=full --overlay=private`, deploy its gated
  project, verify 401 unauthenticated. Never link/advertise it publicly.
- Pin-bump cadence: after any public merge intended for private build; record
  public SHA in private commit message. Private CI/manual: harness both
  variants before deploy (public harness here; full harness in private repo).

## Versioning/releases
SemVer-ish tags vMAJOR.MINOR.PATCH on main for notable merges; GitHub release
notes summarise user-visible changes + data cycle. Data-cycle refresh = minor.
Breaking overlay seam = major + note migration for private overlay.

## Urgent private bugfix
Fix in public first (fast-track PR, CI still required), merge, pin-bump,
deploy private. Only if public fix impossible (private-asset-only bug) patch
private overlay; never fork shared logic privately — if forced, upstream the
shared part within the same session and note it in both repos.

## Licence/DCO
MIT code, OFL font, public-domain/CC data (NOTICE). DCO sign-off required;
no CLA, so relicensing needs contributor consent — don't promise otherwise.
Trademark: nominative use + unofficial disclaimer everywhere user-facing.

## Agent instructions
Read GOVERNANCE.md before reviewing/merging/deploying. Never copy private
overlay files, spec/extraction notes, credentials or private URLs into this
repo. Run harness + public build + leak audit before any merge/deploy.

## Git / SSH push route (maintainer)
Hatch pushes via SSH as gdickinson (key on Guy's GitHub account), NOT the
GitHub API/snapshot connector (no tree/workflow permission, approval per file).
Always: `export GIT_SSH_COMMAND='ssh -i ~/.ssh/id_ed25519 -o IdentitiesOnly=yes'`
(default key order offers the wrong key and auth fails). Remote:
git@github.com:gdickinson/g1000-trainer.git — normal branch pushes/PRs.
