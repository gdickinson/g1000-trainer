// g1000-trainer package entry — GENERATED into dist/ by
// tools/build-package.mjs, which inlines the app/ sources at the marker
// below. Do not import this file directly; import "g1000-trainer".
//
// Unofficial training aid. Not affiliated with or endorsed by Garmin or
// Textron/Cessna. Training only — not for navigation.

export const VERSION = /*@g1000-version@*/ "0.0.0";
export const DISPLAY_WIDTH = 1024;
export const DISPLAY_HEIGHT = 768;

// Create an isolated G1000 display instance (PFD + MFD sharing one state).
// The host owns the clock: nothing runs, fetches, or listens until the
// host calls render(), step(), start(), or fetchWeather().
export function createG1000(options = {}) {
  // Shadowed so the inlined sources cannot leak globals or touch the
  // host page's localStorage (checklist persistence is a trainer-page
  // feature, not a library one). `document` is deliberately NOT shadowed:
  // the texture/font renderers need real canvases in the browser, and
  // they already guard for its absence (SSR / Node).
  const globalThis = {};
  const localStorage = undefined;
  // Chart data is opt-in (2.6 MB): registerCharts() fills these in.
  // The MFD guards every use with typeof, so undefined = no charts.
  let CHARTS, CHART_IMGS, CHART_META, CHART_IMAGE;

  const PKG_FONT = options.font || "inconsolata"; // read by font-inconsolata.js

  /*@g1000-sources@*/

  // ---- package API (closure over the inlined sources) ----
  let pkgPfd = null, pkgMfd = null; // {canvas, ctx, created}
  let pkgRaf = null, pkgLastT = null, pkgDestroyed = false;
  let pkgWxTimer;

  function pkgMount(el, which) {
    if (!el || typeof el !== "object") throw new TypeError("mount" + which + ": element or canvas required");
    let canvas = el, created = false;
    if (!el.getContext || (el.tagName && el.tagName !== "CANVAS")) {
      if (typeof document === "undefined" || !document.createElement)
        throw new Error("mount" + which + ": no DOM — pass a canvas (or a canvas-like object with getContext)");
      canvas = document.createElement("canvas");
      created = true;
      el.appendChild(canvas);
    }
    if (!canvas.width || canvas.width === 300) canvas.width = DISPLAY_WIDTH;
    if (!canvas.height || canvas.height === 150) canvas.height = DISPLAY_HEIGHT;
    if (created && canvas.style) { canvas.style.width = "100%"; canvas.style.height = "auto"; canvas.style.display = "block"; }
    const slot = { canvas, ctx: canvas.getContext("2d"), created };
    if (which === "PFD") pkgPfd = slot; else pkgMfd = slot;
    pkgDraw(which);
    return canvas;
  }
  function pkgDraw(which) {
    const slot = which === "PFD" ? pkgPfd : pkgMfd;
    if (!slot || pkgDestroyed) return;
    const { canvas, ctx } = slot;
    if (slot.created || slot.bezel) fitCanvas(ctx);
    ctx.save();
    if (canvas.width !== DISPLAY_WIDTH || canvas.height !== DISPLAY_HEIGHT)
      ctx.scale(canvas.width / DISPLAY_WIDTH, canvas.height / DISPLAY_HEIGHT);
    if (which === "PFD") drawPFD(ctx); else drawMFD(ctx);
    ctx.restore();
  }

  // The trainer's real bezel chrome around a display: the same
  // buildUnit() the web trainer uses (knobs, AFCS/right keys, 12
  // softkeys, labels, screws), not a redraw. Native size 1446x946,
  // transform-origin top left — the host scales it to fit. The host
  // must also load g1000-trainer/bezel.css. opts.onControl(unit) is
  // called after any bezel interaction settles, for hosts syncing
  // several units. opts.onControlEvent(unit, event) reports each
  // interaction semantically as it happens — {type:"knob", control,
  // ring:"inner"|"outer", dir} per detent, {type:"push"|"dblpush",
  // control}, {type:"key", control}, {type:"softkey", index 1-12} —
  // for hosts driving an external sim from the bezel. Control names
  // are the bezel labels: "NAV VOL", "NAV tuning", "NAV SWAP", "HDG",
  // "ALT", "AP"/"FD"/… (AFCS), "CRS/BARO", "RANGE", "PAN ▲"…, "D→",
  // "MENU", "FPL", "PROC", "CLR", "ENT", "FMS", "COM tuning",
  // "COM SWAP", "COM VOL". One unit of each kind per page (the bezel builder
  // addresses units by id, as in the trainer).
  function mountUnit(el, unit, opts = {}) {
    const which = String(unit).toUpperCase();
    if (which !== "PFD" && which !== "MFD")
      throw new TypeError('mountUnit: unit must be "PFD" or "MFD"');
    if (!el || typeof el !== "object" || !el.appendChild)
      throw new TypeError("mountUnit: element required");
    if (typeof document === "undefined" || !document.createElement)
      throw new Error("mountUnit: no DOM");
    const id = which === "PFD" ? "pfdUnit" : "mfdUnit";
    const existing = document.getElementById && document.getElementById(id);
    if (existing && existing.isConnected)
      throw new Error("mountUnit: a " + which + " unit is already mounted on this page");
    const host = document.createElement("section");
    host.id = id;
    el.appendChild(host);
    if (opts.onControlEvent)
      bezelControlHook = (hostId, ev) =>
        opts.onControlEvent(/pfd/i.test(hostId) ? "PFD" : "MFD", ev);
    const ctx = buildUnit(id, which === "PFD");
    const canvas = (ctx && ctx.canvas) || host.children?.[0] || null;
    const slot = { canvas, ctx, created: true, bezel: true, host };
    if (which === "PFD") pkgPfd = slot; else pkgMfd = slot;
    if (opts.onControl && host.addEventListener) {
      let queued = false;
      const notify = () => {
        if (queued) return; queued = true;
        setTimeout(() => { queued = false; opts.onControl(which); }, 0);
      };
      for (const ev of ["click", "wheel", "pointerup", "contextmenu", "dblclick"])
        host.addEventListener(ev, notify, true);
    }
    pkgDraw(which);
    return host;
  }

  function setState(patch = {}) {
    // Documented fields (see docs/embedding.md); unknown keys pass
    // through to the internal state as an escape hatch.
    const p = { ...patch };
    if (p.alt != null && p.altTrue == null) p.altTrue = p.alt;
    if (p.hdg != null && p.trk == null && patch.trk === undefined && options.deriveTrack) p.trk = p.hdg;
    // Merge, so a host can send only the values it has: replacing the
    // object left the EIS without the rest, and it threw.
    if (p.engine) p.engine = { ...S.engine, ...p.engine };
    // Flap selector snaps to the type's detents; flapPos (where the
    // surfaces are) passes through clamped, for a host replaying a
    // flight or starting configured. Without flapPos the surfaces
    // travel to the new selection in step().
    if (p.flaps != null) p.flaps = flapSnap(p.flaps);
    if (p.flapPos != null) p.flapPos = clamp(p.flapPos, 0, flapFullDeg());
    const air = p.alt != null && p.baro != null; // the altitude shown at that setting
    if (p.fail) { const f = p.fail; delete p.fail;
      Object.assign(S, p); if (air) airGiven();
      for (const [n, on] of Object.entries(f)) setFail(n, on);
      return S; }
    Object.assign(S, p); if (air) airGiven();
    return S;
  }

  function addWaypoints(list = []) {
    for (const w of list) {
      if (!w || !w.id || typeof w.lat !== "number" || typeof w.lon !== "number")
        throw new TypeError("addWaypoints: each waypoint needs {id, lat, lon}");
      const rec = { name: w.id, kind: "FIX", ...w };
      const i = WPTS.findIndex(x => x.id === w.id);
      if (i >= 0) WPTS[i] = rec; else WPTS.push(rec);
    }
    _apts = null;
    return WPTS.length;
  }

  function setFlightPlan(legs = [], opts = {}) {
    const ids = legs.map(leg => {
      if (typeof leg === "string") return leg;
      addWaypoints([leg]);
      return leg.id;
    });
    if (!ids.length) clearPlan(); // with what was loaded into it
    S.fpl = ids;
    S.fplActive = Math.min(Math.max(opts.activeLeg ?? 0, 0), Math.max(ids.length - 2, 0));
    S.fplCursor = Math.min(S.fplActive + 1, Math.max(ids.length - 1, 0));
    S.directTo = null;
    S.seqSuspended = false;
    if (opts.directTo) { S.directTo = opts.directTo; }
    gpsCrs(); // pointer = DTK of the active leg; setState({crs}) still wins
    return ids.slice();
  }

  function knob(name, delta = 1, opts = {}) {
    const d = Math.sign(delta) * Math.max(1, Math.abs(Math.round(delta)));
    switch (String(name).toUpperCase()) {
      case "HDG": S.hdgBug = wrap360(S.hdgBug + d); break;
      case "ALT": setAltBug(S.altBug + d * 100); break;
      case "CRS": turnCrs(d); break;
      case "BARO": setBaro(S.baro + d * 0.01); break;
      case "FMS": fmsTurn(d, !!opts.outer); break;
      case "RANGE":
        if (opts.unit === "PFD") S.pfd.insetRangeIdx = clamp(S.pfd.insetRangeIdx + d, 0, RANGE_STEPS.length - 1);
        else { S.mfd.rangeIdx = clamp(S.mfd.rangeIdx + d, 0, RANGE_STEPS.length - 1); S.mfd.range = RANGE_STEPS[S.mfd.rangeIdx]; }
        break;
      case "NAV": stepFreq(opts.radio || "NAV1", !!opts.outer, d); break;
      case "COM": stepFreq(opts.radio || "COM1", !!opts.outer, d); break;
      default: throw new TypeError("knob: unknown knob " + name + " (HDG ALT CRS BARO FMS RANGE NAV COM)");
    }
  }

  const api = {
    version: VERSION,
    // Internal state object. Documented setState() fields are the stable
    // API; direct state access is an escape hatch and may change in
    // minor releases.
    state: S,
    mountPFD: el => pkgMount(el, "PFD"),
    mountMFD: el => pkgMount(el, "MFD"),
    mountUnit,
    render() { pkgDraw("PFD"); pkgDraw("MFD"); },
    drawPFD: ctx => drawPFD(ctx),
    drawMFD: ctx => drawMFD(ctx),
    setState,
    setFlightPlan,
    addWaypoints,
    // A copy of a known waypoint, to see whether it is the one you mean.
    waypoint: id => { const w = wpt(id); return w ? { ...w } : null; },
    // A host's own nav data, at any time, in place of the bundled region; and
    // where to ask for a place that isn't in it (docs/embedding.md).
    setNavData(data) {
      const d = data || {}, bad = why => { throw new TypeError("setNavData: " + why); };
      if (d.points && !d.points.every(p => p && p.id && Number.isFinite(p.lat) && Number.isFinite(p.lon))) bad("each point needs {id, lat, lon}");
      if (d.obstacles && d.obstacles.length % 5) bad("obstacles need five numbers each");
      if (d.airportMaps && !Object.values(d.airportMaps).every(a => a && Array.isArray(a.at) && a.at.length === 2 && a.at.every(Number.isFinite) && ["twy", "apron", "hot", "bldg"].every(k => !a[k] || a[k].every(f => Array.isArray(f) && f.slice(1).every(r => Array.isArray(r) && r.length >= 6 && r.length % 2 === 0))) &&
        (!a.way || a.way.every(f => Array.isArray(f) && f[1] > 0 && f.slice(2).every(r => Array.isArray(r) && r.length >= 4 && r.length % 2 === 0))) && (!a.hold || a.hold.every(r => Array.isArray(r) && r.length === 4)) && (!a.lab || a.lab.every(l => Array.isArray(l) && l.length === 3 && Number.isFinite(l[1]) && Number.isFinite(l[2])))))
        bad("each airport map needs {at: [lat, lon], twy, apron, hot}, each of these [name, ring, ...] and a ring at least three pairs of metres");
      if (d.localizers && !d.localizers.every(l => l && l.apt && l.rwy && Number.isFinite(l.freq) && Number.isFinite(l.lat) && Number.isFinite(l.lon) && Number.isFinite(l.t) && l.w > 0))
        bad("each localizer needs {apt, rwy, freq, lat, lon, t, w}: the antenna, its true course and the width of it in degrees");
      if (d.map && !(d.map.meta && d.map.meta.bbox && d.map.airspace && ["land", "lakes", "urban", "rivers", "states", "roads", "cities"].every(k => d.map.geo && d.map.geo[k])))
        bad("a map needs {meta: {bbox}, geo: {land, lakes, urban, rivers, states, roads, cities}, airspace}, a list empty if there are none");
      setNavData(d);
    },
    setNavSource(source) {
      if (source && typeof source.point !== "function") throw new TypeError("setNavSource: needs {point(id)}");
      NAVD.source = source || null;
    },
    // One of the built-in airplanes by id, or your own config with an id.
    setAircraft(aircraft) {
      if (typeof aircraft === "string") return setAircraft(aircraft);
      addAircraft(structuredClone(aircraft));
      return setAircraft(aircraft.id);
    },
    // A copy of an airplane's config, to start your own from.
    aircraft: id => Object.hasOwn(AIRCRAFT, id) ? structuredClone(AIRCRAFT[id]) : null,
    softkey: (unit, i) => onSoftkey(String(unit).toUpperCase(), i),
    softkeyLabels: unit => String(unit).toUpperCase() === "PFD" ? pfdSoftLabels() : mfdSoftLabels(),
    key: (label, unit = "MFD") => rightKey(label, String(unit).toUpperCase() === "PFD"),
    knob,
    afcs: label => afcsPress(label),
    // GMA 1347 audio panel key by its panel label; false for the keys
    // not used in Cessna Nav III (COM3 MIC, COM3, COM 1/2, TEL, AUX)
    // and for PA outside the 182T. "DISPLAY BACKUP" toggles manual
    // reversionary mode.
    audio: key => audioPress(key),
    // Audible annunciations: one-shot voice/tone events queued since
    // the last call (drained) and what should be sounding continuously.
    // Voice alerts are pre-rendered clips (voiceClip -> MP3 bytes for
    // decodeAudioData); tones render to PCM (renderAudio). The host
    // owns playback; nothing sounds until it plays these. Voice gender
    // follows the AUX setup MALE/FEMALE choice unless overridden.
    audioEvents: () => drainAudioEvents(),
    audioChannels: () => audioChannels(),
    registerVoiceClips: data => registerVoiceClips(data),
    voiceClip: (ev, opts = {}) => voiceClip(
      typeof ev === "string" ? ev : ev && ev.id, opts.gender || S.setup.voice),
    renderAudio: (ev, opts = {}) => renderAudioEvent(ev, opts),
    renderAudioLoop: (kind, opts = {}) => kind && kind.startsWith("morse:")
      ? morsePcm(kind.slice(6), opts.sampleRate) : renderChannelLoop(kind, opts.sampleRate),
    // Yoke/throttle AFCS switches: GA go-around, CWS hold/release,
    // AP DISC autopilot disconnect.
    ga: () => gaPress(),
    cws: held => cwsPress(!!held),
    apDisc: () => apDiscPress(),
    fail: (name, on = true) => setFail(name, on),
    failures: () => ({ ...S.fail }),
    step: dt => stepSim(dt),
    registerCharts(data) {
      const d = data && data.default ? data.default : data;
      if (!d || !d.CHARTS) throw new TypeError("registerCharts: pass the g1000-trainer/charts module");
      // A host with a chart at a time has no CHART_IMGS, but image(pdf), asked while drawing: an image or a canvas,
      // null while it is on its way, false when it can't be had. It is asked again, so false can turn into the chart.
      if (d.image !== undefined && typeof d.image !== "function") throw new TypeError("registerCharts: image must be a function of the chart's file name");
      CHARTS = d.CHARTS; CHART_IMGS = d.CHART_IMGS; CHART_META = d.CHART_META; CHART_IMAGE = d.image;
      return Object.keys(CHARTS);
    },
    // Synthetic vision's terrain; resolves once it can be shown
    registerTerrain(data) {
      const d = data && data.default ? data.default : data;
      if (!d || !d.TERRAIN) throw new TypeError("registerTerrain: pass the g1000-trainer/terrain module");
      return svtLoad(d.TERRAIN).then(() => svt.state === "ready");
    },
    // A host's own terrain around the airplane, again as it flies on (docs/embedding.md)
    setTerrain(data) {
      const grid = (g, need) => { if (!(g && g.h instanceof Int16Array && g.cols > 1 && g.rows > 1 && g.h.length === g.cols * g.rows && g.step > 0 && Number.isFinite(g.north) && Number.isFinite(g.west)))
        throw new TypeError("setTerrain: " + need + " {north, west, step, cols, rows, h}, h an Int16Array with a height for each cell"); };
      if (data) {
        grid(data, "needs"); if (data.wide) grid(data.wide, "wide needs");
        if (!(data.wet instanceof Uint8Array && data.wet.length === data.h.length)) throw new TypeError("setTerrain: wet must be a Uint8Array, 0 or 255 for each cell");
      }
      svtSet(data || null);
    },
    // Opt-in live weather. Hosted free tiers (RainViewer, Open-Meteo)
    // are non-commercial/educational — see NOTICE before enabling in a
    // commercial product. Default state is labelled SAMPLE data.
    // server: the host's own address for what no page can read: TFRs,
    // AIREPs, icing and turbulence (docs/embedding.md).
    // With a server, a source that failed is asked again after a minute,
    // twice: some count requests by the minute, and two screens can share
    // an address. Without one, each call asks once.
    fetchWeather: options => {
      if (options?.server !== undefined) wxFrom(options.server);
      clearTimeout(pkgWxTimer);
      const again = (ok, left) => {
        if (ok && left && wxServer && WX.failed.length && !pkgDestroyed) {
          clearTimeout(pkgWxTimer);
          pkgWxTimer = setTimeout(() => wxFetchLive(WX.failed).then(() => again(true, left - 1)), 70e3);
          if (pkgWxTimer.unref) pkgWxTimer.unref(); // Node: don't wait for it
        }
        return ok;
      };
      return wxFetchLive().then(ok => again(ok, 2));
    },
    start(opts = {}) {
      if (pkgRaf != null || typeof requestAnimationFrame === "undefined") return false;
      const sim = opts.sim !== false;
      const frame = now => {
        if (pkgDestroyed) { pkgRaf = null; return; }
        const dt = pkgLastT == null ? 0 : Math.min(0.1, Math.max(0, (now - pkgLastT) / 1000));
        pkgLastT = now;
        if (sim && !S.paused) stepSim(dt);
        api.render();
        pkgRaf = requestAnimationFrame(frame);
      };
      pkgRaf = requestAnimationFrame(frame);
      return true;
    },
    stop() {
      if (pkgRaf != null && typeof cancelAnimationFrame !== "undefined") cancelAnimationFrame(pkgRaf);
      pkgRaf = null; pkgLastT = null;
    },
    destroy() {
      api.stop();
      pkgDestroyed = true;
      clearTimeout(pkgWxTimer);
      for (const slot of [pkgPfd, pkgMfd]) {
        if (slot && slot.host && slot.host.remove) slot.host.remove();
        else if (slot && slot.created && slot.canvas && slot.canvas.remove) slot.canvas.remove();
      }
      pkgPfd = pkgMfd = null;
    },
  };

  if (options.aircraft) api.setAircraft(options.aircraft);
  if (options.charts) api.registerCharts(options.charts);
  if (options.terrain) api.registerTerrain(options.terrain);
  gpsCrs();
  if (options.flightPlan) setFlightPlan(options.flightPlan, options.flightPlanOptions);
  if (options.state) setState(options.state);
  return api;
}
export default createG1000;
