// The CHANGELOG section of one version, for the GitHub release (publish.yml):
//   node tools/release-notes.mjs 0.16.0
import fs from "node:fs";
import { fileURLToPath } from "node:url";

export function releaseNotes(changelog, version) {
  const lines = changelog.split("\n");
  const at = lines.findIndex(l => l === `## ${version}` || l.startsWith(`## ${version} `));
  if (at < 0) return "";
  const rest = lines.slice(at + 1);
  const end = rest.findIndex(l => l.startsWith("## "));
  return rest.slice(0, end < 0 ? rest.length : end).join("\n").trim();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const version = process.argv[2];
  const file = new URL("../CHANGELOG.md", import.meta.url);
  console.log(releaseNotes(fs.readFileSync(file, "utf8"), version) ||
    `g1000-trainer ${version} — see CHANGELOG.md.`);
}
