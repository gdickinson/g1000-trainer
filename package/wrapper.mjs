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
  let CHARTS, CHART_IMGS, CHART_META;

  /*@g1000-sources@*/

  // ---- package API (closure over the inlined sources) ----
  let pkgPfd = null, pkgMfd = null; // {canvas, ctx, created}
  let pkgRaf = null, pkgLastT = null, pkgDestroyed = false;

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
    ctx.save();
    if (canvas.width !== DISPLAY_WIDTH || canvas.height !== DISPLAY_HEIGHT)
      ctx.scale(canvas.width / DISPLAY_WIDTH, canvas.height / DISPLAY_HEIGHT);
    if (which === "PFD") drawPFD(ctx); else drawMFD(ctx);
    ctx.restore();
  }

  function setState(patch = {}) {
    // Documented fields (see docs/embedding.md); unknown keys pass
    // through to the internal state as an escape hatch.
    const p = { ...patch };
    if (p.alt != null && p.altTrue == null) p.altTrue = p.alt;
    if (p.hdg != null && p.trk == null && patch.trk === undefined && options.deriveTrack) p.trk = p.hdg;
    Object.assign(S, p);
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
    return WPTS.length;
  }

  function setFlightPlan(legs = [], opts = {}) {
    const ids = legs.map(leg => {
      if (typeof leg === "string") return leg;
      addWaypoints([leg]);
      return leg.id;
    });
    S.fpl = ids;
    S.fplActive = Math.min(Math.max(opts.activeLeg ?? 0, 0), Math.max(ids.length - 2, 0));
    S.fplCursor = Math.min(S.fplActive + 1, Math.max(ids.length - 1, 0));
    S.directTo = null;
    S.seqSuspended = false;
    if (opts.directTo) { S.directTo = opts.directTo; }
    return ids.slice();
  }

  function knob(name, delta = 1, opts = {}) {
    const d = Math.sign(delta) * Math.max(1, Math.abs(Math.round(delta)));
    switch (String(name).toUpperCase()) {
      case "HDG": S.hdgBug = wrap360(S.hdgBug + d); break;
      case "ALT": setAltBug(S.altBug + d * 100); break;
      case "CRS": S.crs = wrap360(S.crs + d); break;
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
    render() { pkgDraw("PFD"); pkgDraw("MFD"); },
    drawPFD: ctx => drawPFD(ctx),
    drawMFD: ctx => drawMFD(ctx),
    setState,
    setFlightPlan,
    addWaypoints,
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
    step: dt => stepSim(dt),
    registerCharts(data) {
      const d = data && data.default ? data.default : data;
      if (!d || !d.CHARTS) throw new TypeError("registerCharts: pass the g1000-trainer/charts module");
      CHARTS = d.CHARTS; CHART_IMGS = d.CHART_IMGS; CHART_META = d.CHART_META;
      return Object.keys(CHARTS);
    },
    // Opt-in live weather. Hosted free tiers (RainViewer, Open-Meteo)
    // are non-commercial/educational — see NOTICE before enabling in a
    // commercial product. Default state is labelled SAMPLE data.
    fetchWeather: () => wxFetchLive(),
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
      for (const slot of [pkgPfd, pkgMfd])
        if (slot && slot.created && slot.canvas.remove) slot.canvas.remove();
      pkgPfd = pkgMfd = null;
    },
  };

  if (options.aircraft) api.setAircraft(options.aircraft);
  if (options.charts) api.registerCharts(options.charts);
  if (options.flightPlan) setFlightPlan(options.flightPlan, options.flightPlanOptions);
  if (options.state) setState(options.state);
  return api;
}
export default createG1000;
