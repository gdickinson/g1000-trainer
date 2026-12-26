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
  [key: string]: unknown;
}

/** An airplane that comes with the trainer. */
export type AircraftId = "172S" | "182T";

export interface GaugeConfig {
  /** The two ends of the scale. */
  scale: [min: number, max: number];
  /** Colored ranges, drawn in order. */
  bands: [from: number, to: number, color: "white" | "green" | "yellow" | "red"][];
}

/**
 * Everything that differs between airplanes. Start from a copy of a
 * built-in one, aircraft("172S"), and take the numbers from the
 * airplane's own handbook. app/aircraft.js explains each field.
 */
export interface AircraftConfig {
  id: string;
  /** Reference speeds, KIAS. */
  speeds: { vr: number; vx: number; vy: number; vglide: number };
  /** Colored ranges of the airspeed tape, KIAS. */
  asi: Record<"red" | "white" | "green" | "yellow", [from: number, to: number]> & { low?: [from: number, to: number] };
  cylinders: number;
  /** Usable gallons in both tanks, filled to the tabs and full. */
  fuel: { tabs: number; full: number };
  /** Engine gauges by name: man, rpm, ff, oilP, oilT, cht, egt, vac, fuel. */
  gauges: { fuel: GaugeConfig; [name: string]: GaugeConfig };
  /** What each engine page shows, top to bottom: [name, y]. */
  eis: Record<"ENGINE", [name: string, ...y: number[]][]> & Partial<Record<"LEAN" | "SYSTEM", [name: string, ...y: number[]][]>>;
  performance: {
    /** Level flight: [power 0-1, KTAS, RPM, GPH, manifold inHg?], from 0 to 1. */
    power: [power: number, ktas: number, rpm: number, gph: number, man?: number][];
    /** Rate of climb at sea level with full power, ft/min at Vy. */
    climb: number;
    /** Stall speed with the flaps up, KIAS. */
    stall: number;
  };
}

export interface G1000Options {
  /** A built-in airplane, or your own (default "182T"). */
  aircraft?: AircraftId | AircraftConfig;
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
  /**
   * Change airplane: its reference speeds, engine gauges, fuel and
   * performance. False if the id is unknown; throws a TypeError that
   * names the missing field if a config is incomplete.
   */
  setAircraft(aircraft: AircraftId | AircraftConfig | (string & {})): boolean;
  /** A copy of an airplane's config, or null. */
  aircraft(id: AircraftId | (string & {})): AircraftConfig | null;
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
