// Build single-file bundle. Public variant is default and self-contained.
// Full variant requires a private overlay dir (NOT in this repo):
//   node tools/build-demo.mjs out.html --variant=full --overlay=/path/private
// Overlay must contain font-full.js, textures-full.js, optionally wx-ltng.js
// (defines wxOverlayLtngStart/Tick) injected at /*@overlay-ltng*/ in wx.js.
// --weather-server=/api/wx: where the page asks for TFRs, AIREPs, icing and
// turbulence (docs/embedding.md). Without it they are N/A and nobody is asked.
import fs from "fs"; import path from "path";
const args=process.argv.slice(2);
const out=args.find(a=>!a.startsWith("--"));
const variant=(args.find(a=>a.startsWith("--variant="))||"--variant=public").split("=")[1];
const overlay=(args.find(a=>a.startsWith("--overlay="))||"").split("=")[1];
const wxServer=(args.find(a=>a.startsWith("--weather-server="))||"").slice(17);
if(!out||!["full","public"].includes(variant)){console.error("usage: build-demo.mjs <out> [--variant=public|full --overlay=DIR] [--weather-server=URL]");process.exit(1);}
if(variant==="full"&&!overlay){console.error("full variant requires --overlay private dir");process.exit(1);}
const root=new URL("..",import.meta.url);
const strip=s=>{const drop=variant==="public"?"full":"public";return s
 .replace(new RegExp(`<!--@${drop}-only-->[\\s\\S]*?<!--@/${drop}-only-->`,"g"),"")
 .replace(new RegExp(`/\\*@${drop}-only\\*/[\\s\\S]*?/\\*@/${drop}-only\\*/`,"g"),"")
 .replace(/<!--@\/?(?:full|public)-only-->/g,"").replace(/\/\*@\/?(full|public)-only\*\//g,"");};
let html=strip(fs.readFileSync(new URL("app/index.html",root),"utf8")).replaceAll("__VARIANT__",variant);
html=html.replace('<link rel="stylesheet" href="style.css">',"<style>\n"+strip(fs.readFileSync(new URL("app/style.css",root),"utf8"))+"\n</style>");
const asset=f=> variant==="full"&&(f.startsWith("font-")||f.startsWith("textures-"))
  ? fs.readFileSync(path.join(overlay,f),"utf8")
  : fs.readFileSync(new URL("app/"+f,root),"utf8");
for(const f of [`font-${variant}.js`,...(variant==="public"?["font-inconsolata.js"]:[]),`textures-${variant}.js`,"aircraft.js","voice-clips.js","audio-synth.js","checklists.js","state.js","data-faa.js","data-map.js","data-obstacles.js","data-airports.js","data-terrain.js","wx.js","charts-data.js","pfd.js","eis.js","mfd.js","wpt.js","aux-pages.js","nrst.js","svt.js","topo.js","navmap.js","wxmap.js","bezel.js","main.js","mobile.js"]){
  let js=strip(asset(f));
  if(f==="wx.js"){
    const ltng=variant==="full"&&overlay&&fs.existsSync(path.join(overlay,"wx-ltng.js"))?fs.readFileSync(path.join(overlay,"wx-ltng.js"),"utf8"):"";
    js=js.replace("/*@overlay-ltng*/",ltng);
    if(wxServer){const none="let wxServer=null;";if(!js.includes(none))throw new Error("wx.js: no place for the weather server");js=js.replace(none,()=>`let wxServer=${JSON.stringify(wxServer).replaceAll("<","\\u003c")};`);}
  }
  html=html.replace(`<script src="${f}"></script>`,"<script>\n"+js+"\n</script>");
}
if(variant==="full")html=html.replace('<script src="font-inconsolata.js"></script>',"");
if(/@(?:full|public)-only|__VARIANT__|@overlay-ltng/.test(html))throw new Error("unresolved marker");
if(/<script src=/.test(html))throw new Error("external script tag left in bundle");
if(variant==="public"){
  if(/blitzortung/i.test(html))throw new Error("public bundle contains private lightning feed");
  if(html.includes("data:image/png"))throw new Error("public bundle contains PNG data URI");
  for(const f of ["app/font-full.js","app/textures-full.js","spec"])if(fs.existsSync(new URL(f,root)))throw new Error("private file present in public tree: "+f);
}
fs.writeFileSync(out,html); console.log("wrote",out,variant,html.length,"bytes");
if(variant==="public")for(const n of ["og.png","favicon.png"]){const b=new URL("deploy-public/"+n+".b64",root);
 if(fs.existsSync(b)){fs.writeFileSync(path.join(path.dirname(path.resolve(out)),n),Buffer.from(fs.readFileSync(b,"utf8"),"base64"));}}
