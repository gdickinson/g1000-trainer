// A release's notes are its own CHANGELOG section, not the ones after it.
import assert from "node:assert/strict";
import fs from "node:fs";
import { releaseNotes } from "./release-notes.mjs";

const changelog = fs.readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
const versions = [...changelog.matchAll(/^## (\d+\.\d+\.\d+)( |$)/gm)].map(m => m[1]);
assert(versions.length > 10, "the changelog has its versions");
for (const v of versions) {
  const notes = releaseNotes(changelog, v);
  assert(notes, `${v} has notes`);
  assert.doesNotMatch(notes, /^## /m, `${v}: the notes stop at the next heading`);
}

const sample = "# Changelog\n\n## Next\n\nn\n\n## 1.10.0 — d\n\n### Flying\n\na\n\n## 1.1.0 — d\n\nb\n";
assert.equal(releaseNotes(sample, "1.10.0"), "### Flying\n\na", "its own sections are kept");
assert.equal(releaseNotes(sample, "1.1.0"), "b", "the last one, and not 1.10.0");
assert.equal(releaseNotes(sample, "1.1"), "", "no such version");
console.log(`ok - release notes of ${versions.length} versions`);
