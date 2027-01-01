// Write every audible annunciation to files for listening checks:
// voice alerts as the shipped MP3 clips, tones as WAV.
//   node tools/render-audio-samples.mjs [outdir] [FEMALE|MALE]
// To re-render the voice clips themselves (or a listening reel), see
// tools/render-voice-clips.py.
import fs from "fs";
import path from "path";
const root = new URL("..", import.meta.url);
eval(fs.readFileSync(new URL("app/voice-clips.js", root), "utf8"));
eval(fs.readFileSync(new URL("app/audio-synth.js", root), "utf8"));
const out = process.argv[2] || "audio-samples";
const gender = (process.argv[3] || "FEMALE").toUpperCase();
fs.mkdirSync(out, { recursive: true });
const SR = 22050;
function wav(pcm) {
  const n = pcm.length, b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++)
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, pcm[i])) * 32767), 44 + i * 2);
  return b;
}
const gap = new Float32Array(SR * .35);
for (const a of AUDIO_CATALOGUE) {
  if (a.kind === "voice") {
    const clip = voiceClip(a.id, gender);
    fs.writeFileSync(path.join(out, a.id + ".mp3"), clip.bytes);
    console.log(a.id, clip.bytes.length + " B mp3", a.text);
    continue;
  }
  let pcm;
  if (a.id === "cas-warning") pcm = renderChannelLoop("cas-warning", SR);
  else if (a.id === "marker")
    pcm = Float32Array.from([...renderChannelLoop("marker-O", SR), ...gap,
      ...renderChannelLoop("marker-M", SR), ...gap,
      ...renderChannelLoop("marker-I", SR)]);
  else if (a.id === "nav-ident") pcm = morsePcm("SAX", SR);
  else if (a.id === "stall") pcm = renderChannelLoop("stall", SR);
  else pcm = renderTone(a.id, SR);
  fs.writeFileSync(path.join(out, a.id + ".wav"), wav(pcm));
  console.log(a.id, (pcm.length / SR).toFixed(2) + "s", a.text);
}
console.log("samples ->", out);
