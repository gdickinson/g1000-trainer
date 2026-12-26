// g1000-trainer — unofficial embeddable G1000 PFD/MFD displays.
// Training only — not for navigation. Not affiliated with or endorsed
// by Garmin or Textron/Cessna.

export const VERSION: string;
export const DISPLAY_WIDTH: 1024;
export const DISPLAY_HEIGHT: 768;

export interface Waypoint {
  id: string;
  lat: number;
  lon: number;
  name?: string;
  /** APT | VOR | NDB | FIX | USER (default FIX) */
  kind?: string;
  elev?: number;
  freq?: string | number;
  [key: string]: unknown;
}

/** A flight-plan leg: a known waypoint id, or a waypoint with coordinates. */
export type FlightPlanLeg = string | Waypoint;

export interface G1000Engine {
  rpm: number;
  /** Manifold pressure, inHg. */
  man: number;
  /** Fuel flow, gal/h. */
  ff: number;
  oilP: number;
  oilT: number;
  cht: number;
  egt: number;
  fuelL: number;
  fuelR: number;
  volts: number;
  essVolts: number;
  amps: number;
  sbyAmps: number;
  vac: number;
  engHrs: number;
  fuelUsed: number;
  galRem: number;
}

/**
 * Documented, stable state fields for setState(). Angles in degrees,
 * altitude feet, speeds knots, vertical speed ft/min, baro inHg.
 * Unknown keys pass through to the internal state as an escape hatch.
 */
export interface G1000StatePatch {
  lat?: number;
  lon?: number;
  /** Indicated altitude (what the tape shows). */
  alt?: number;
  /** Geometric/pressure altitude; defaults to alt when alt is set. */
  altTrue?: number;
  hdg?: number;
  trk?: number;
  pitch?: number;
  roll?: number;
  slip?: number;
  ias?: number;
  tas?: number;
  gs?: number;
  vs?: number;
  hdgBug?: number;
  altBug?: number;
  crs?: number;
  baro?: number;
  windDir?: number;
  windSpd?: number;
  oat?: number;
  throttle?: number;
  paused?: boolean;
  /** Sim clock, seconds. */
  time?: number;
  /** EIS values. Those left out keep their current value. */
  engine?: Partial<G1000Engine>;
  [key: string]: unknown;
}

export interface G1000Options {
  aircraft?: "172S" | "182T";
  /** Screen lettering. Default "inconsolata"; layout is the same with either. */
  font?: "noto" | "inconsolata";
  /** The g1000-trainer/charts module, if charts are wanted. */
  charts?: unknown;
  flightPlan?: FlightPlanLeg[];
  flightPlanOptions?: { activeLeg?: number; directTo?: string };
  state?: G1000StatePatch;
  /** When setState sets hdg without trk, copy hdg to trk. */
  deriveTrack?: boolean;
}

export interface G1000Instance {
  readonly version: string;
  /**
   * Internal state object (escape hatch). The documented setState()
   * fields are the stable API; direct state shape may change in
   * minor releases.
   */
  readonly state: Record<string, any>;
  /** Mount the PFD into an element (creates a canvas) or onto a canvas. Returns the canvas. */
  mountPFD(el: HTMLElement | HTMLCanvasElement): HTMLCanvasElement;
  mountMFD(el: HTMLElement | HTMLCanvasElement): HTMLCanvasElement;
  /** Draw both mounted displays once. The host owns the clock. */
  render(): void;
  drawPFD(ctx: CanvasRenderingContext2D): void;
  drawMFD(ctx: CanvasRenderingContext2D): void;
  setState(patch: G1000StatePatch): Record<string, any>;
  setFlightPlan(legs: FlightPlanLeg[], opts?: { activeLeg?: number; directTo?: string }): string[];
  addWaypoints(list: Waypoint[]): number;
  setAircraft(id: "172S" | "182T"): boolean;
  softkey(unit: "PFD" | "MFD", index: number): void;
  softkeyLabels(unit: "PFD" | "MFD"): string[];
  /** Bezel keys: MENU, CLR, ENT, "D→", FPL, PROC. */
  key(label: string, unit?: "PFD" | "MFD"): void;
  knob(
    name: "HDG" | "ALT" | "CRS" | "BARO" | "FMS" | "RANGE" | "NAV" | "COM",
    delta?: number,
    opts?: { outer?: boolean; unit?: "PFD" | "MFD"; radio?: string }
  ): void;
  /** AFCS keys: FD, AP, YD, HDG, NAV, APR, BC, ALT, VS, FLC, VNV, UP, DN. */
  afcs(label: string): void;
  /** Advance the built-in flight model by dt seconds. */
  step(dt: number): void;
  /** Pass the g1000-trainer/charts module. Returns chart airport ids. */
  registerCharts(chartsModule: unknown): string[];
  /**
   * Opt-in live weather fetch. Hosted free tiers are
   * non-commercial/educational — see NOTICE. Default is SAMPLE data.
   */
  fetchWeather(): Promise<boolean>;
  /** Optional rAF loop (sim + render). Returns false if unavailable/already running. */
  start(opts?: { sim?: boolean }): boolean;
  stop(): void;
  destroy(): void;
}

export function createG1000(options?: G1000Options): G1000Instance;
export default createG1000;
