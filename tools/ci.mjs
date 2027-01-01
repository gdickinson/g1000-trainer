// Single source of truth for the test suite: `npm test` and CI both run
// exactly this, so a green local run means a green CI run (and vice versa).
// DCO sign-off stays in the workflow (needs PR context).
import { spawnSync } from "child_process";

const steps = [
  ["node", ["app/harness.mjs"]],
  ["node", ["app/test-failures.mjs"]], // failures and annunciations as the guides show them
  ["node", ["app/test-localizers.mjs"]], // approaches flown on the FAA's localizers (all of them: --all)
  ["node", ["tools/test-flights.mjs"]], // real departures, arrivals, approaches and holds flown on autopilot
  ["node", ["tools/test-fuzz.mjs"]], // seeded input fuzz + 1h endurance (4h: --endurance-hours=4)
  ["node", ["tools/test-smoke-matrix.mjs"]], // pairwise state-space render smoke
  ["node", ["tools/build-demo.mjs", "/tmp/g1000-demo-test.html", "--variant=public"]],
  ["node", ["tools/test-perspective.mjs"]],
  ["node", ["tools/perspective-geometry-audit.mjs"]],
  ["node", ["tools/build-perspective.mjs", "/tmp/perspective/index.html", "--variant=public"]],
  ["node", ["tools/build-package.mjs"]],
  ["node", ["tools/test-package.mjs"]],
  ["node", ["tools/test-release-notes.mjs"]], // a release's notes are its own changelog section
  ["node", ["examples/xplane-ipad/test.mjs"]], // X-Plane iPad bridge: RREF codec, mapping, SSE relay
  ["python3", ["tools/test_tiles.py"]], // US tile tree: manifest hashes, wrap, duplicates
  ["npm", ["pack", "--dry-run"]],
  ["node", ["tools/check-screenshots.mjs"]],
  ["node", ["tools/leak-audit.mjs", "."]],
];
for (const [cmd, args] of steps) {
  console.log("\n== " + cmd + " " + args.join(" "));
  const r = spawnSync(cmd, args, { stdio: "inherit" });
  if (r.status !== 0) { console.error("FAILED: " + cmd + " " + args.join(" ")); process.exit(r.status ?? 1); }
}
console.log("\nALL CHECKS PASS");
