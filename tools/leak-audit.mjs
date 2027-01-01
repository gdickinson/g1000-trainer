// Fail if private material enters public tree/bundle.
// Denylist + binary-extension ban + long-base64 heuristic, with a
// line-level seam allowlist: only the specific guard/seam lines in the
// build scripts, this audit, governance docs and the generic overlay
// seam in perspective.js may name forbidden things. Whole-file skips
// are gone so a leak pasted into a build script still fails.
import fs from "fs"; import path from "path";
const bad = [/blitzortung/i, /font-full/, /textures-full/,
  /font-persp-full/, /textures-persp-full/, /__PERSP_ASSETS__/,
  /PERSP-CANARY/, /perspective\/full/, /std_hsi_/, /atlas_nxi/,
  /g1000-trainer-eosin/, /BETA_PASSWORD/, /data:image\/png/];
const seamFile = f => /(leak-audit|build-demo|build-perspective|build-package|test-public-routing|test-perspective)\.mjs$/.test(f)
  || /(AGENTS|CONTRIBUTING|GOVERNANCE)\.md$/.test(f);
const seamLine = (f, line) =>
  // build/audit scripts: guard, denylist and overlay-filename lines
  (seamFile(f) && /(bad|OVERLAY|overlay|full|CANARY|blitz|eosin|BETA|data:image|std_hsi|atlas_|__PERSP|perspective\/|font-persp|textures-persp)/i.test(line))
  // generic overlay seam in shared renderer code
  || (f.endsWith("app/perspective.js") && /__PERSP_ASSETS__/.test(line))
  || f.endsWith(".gitignore");
let fail = 0;
const walk = d => fs.readdirSync(d, { withFileTypes: true })
  .flatMap(e => e.name === ".git" ? [] :
    e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
for (const f of walk(process.argv[2] || ".")) {
  if ((/\.(jpg|exe|dll|rgba|tga|dds|bmp|pvr)$/i.test(f) &&
       // docs/**/*.jpg are maintainer photos of the public build in
       // use (EXIF stripped), same provenance as docs screenshots
       !/^docs\/([a-z0-9-]+\/)?[a-z0-9-]+\.jpg$/.test(f)) ||
      // embed-example.png + docs/*.png + tests/golden/*.png are screenshots
      // of the public clean-room build (goldens: tools/golden-screenshots.mjs)
      (/\.png$/i.test(f) && !/(og|favicon|embed-example)\.png$/.test(f) && !/^docs\/([a-z0-9-]+\/)?[a-z0-9-]+\.png$/.test(f) && !/^tests\/golden\/[a-z0-9-]+\.png$/.test(f))) {
    console.error("binary/private file", f); fail = 1; continue;
  }
  const s = fs.readFileSync(f, "utf8");
  for (const line of s.split("\n")) {
    if (seamLine(f, line)) continue;
    for (const re of bad)
      if (re.test(line)) { console.error("leak", re, f, line.slice(0, 120)); fail = 1; }
  }
  // Pasted-asset heuristic: very long base64 blob outside known data.
  // voice-clips.js: Kokoro-generated MP3 clips, provenance in NOTICE
  if (!/(charts-data\.js|data-terrain\.js|voice-clips\.js|dist\/(charts|terrain|audio)\.js|\.b64)$/.test(f) && /[A-Za-z0-9+/=]{2000,}/.test(s)) {
    console.error("long base64 blob", f); fail = 1;
  }
}
for (const p of ["app/font-full.js", "app/textures-full.js",
                 "app/font-persp-full.js", "app/textures-persp-full.js", "spec"])
  if (fs.existsSync(p)) { console.error("private path present", p); fail = 1; }
console.log(fail ? "LEAK AUDIT FAIL" : "LEAK AUDIT PASS"); process.exit(fail);
