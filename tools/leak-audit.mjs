// Fail if private material enters public tree/bundle.
import fs from "fs"; import path from "path";
const bad=[/blitzortung/i,/font-full/,/textures-full/,/g1000-trainer-eosin/,/BETA_PASSWORD/,/data:image\/png/];
let fail=0;
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.name===".git"?[]:e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
for(const f of walk(process.argv[2]||".")){
  if(/\.(jpg|exe|dll)$/i.test(f)||(/\.png$/i.test(f)&&!/(og|favicon)\.png$/.test(f))){console.error("binary/private file",f);fail=1;continue;}
  const s=fs.readFileSync(f,"utf8");
  // allow this script + docs naming forbidden things in governance context
  if(f.endsWith("leak-audit.mjs")||f.endsWith("AGENTS.md")||f.endsWith("CONTRIBUTING.md")||f.endsWith("GOVERNANCE.md")||f.endsWith("build-demo.mjs")||f.endsWith("build-perspective.mjs")||f.endsWith("test-public-routing.mjs"))continue;
  for(const re of bad)if(re.test(s)){console.error("leak",re,f);fail=1;}
}
if(fs.existsSync("app/font-full.js")||fs.existsSync("app/textures-full.js")||fs.existsSync("spec")){console.error("private path present");fail=1;}
console.log(fail?"LEAK AUDIT FAIL":"LEAK AUDIT PASS"); process.exit(fail);
