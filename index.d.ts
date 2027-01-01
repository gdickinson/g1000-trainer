// g1000-trainer — unofficial embeddable G1000 PFD/MFD displays.
// Training only — not for navigation. Not affiliated with or endorsed
// by Garmin or Textron/Cessna.

export const VERSION: string;
export const DISPLAY_WIDTH: 1024;
export const DISPLAY_HEIGHT: 768;

/** One bezel interaction, as mountUnit's onControlEvent reports it. */
export interface BezelControlEvent {
  type: "knob" | "push" | "dblpush" | "key" | "softkey";
  /** Bezel label: "NAV VOL", "NAV tuning", "NAV SWAP", "HDG", "ALT",
   *  AFCS keys ("AP", "FD", "NAV", "APR", "VS", "FLC", "BC", "VNV",
   *  "NOSE UP", "NOSE DN"), "CRS/BARO", "RANGE", "PAN ▲" (etc.),
   *  "D→", "MENU", "FPL", "PROC", "CLR", "ENT", "FMS",
   *  "COM tuning", "COM SWAP", "COM VOL", "SOFTKEY". */
  control: string;
  /** Knob detents: which ring turned. */
  ring?: "inner" | "outer";
  /** Knob detents: +1 clockwise, -1 counter-clockwise. */
  dir?: 1 | -1;
  /** Softkeys: 1-12, left to right. */
  index?: number;
}

export interface Waypoint {
  id: string;
  lat: number;
  lon: number;
  name?: string;
  /** APT | VOR | NDB | FIX | USER (default FIX) */
  kind?: string;
  elev?: number;
  freq?: string | number | null;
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
  /** Effective fraction of rated power from throttle/prop/mixture. */
  power?: number;
  /** Mixture lean enough for rough running. */
  rough?: boolean;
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
  /** One for each cylinder, in place of values spread around cht and egt. null: a dead probe. */
  chts?: (number | null)[];
  egts?: (number | null)[];
}

/**
 * Documented, stable state fields for setState(). Angles in degrees,
 * altitude feet, speeds knots, vertical speed ft/min, baro inHg.
 * Unknown keys pass through to the internal state as an escape hatch.
 */
/**
 * What a host measured, for a flight it replays (a data log): shown in place
 * of what the trainer works out from the position. A field left out is still
 * worked out. Each setState({measured}) replaces the one before.
 */
export interface MeasuredReadings {
  /** CDI, full scale at -1 and 1, positive with the course to the right. null: no needle. */
  cdi?: number | null;
  /** "": neither is shown. */
  toFrom?: "TO" | "FROM" | "";
  /** Distance (NM) and bearing (degrees magnetic) to the active waypoint. */
  to?: { dis: number; brg: number };
  /**
   * Vertical deviation, full scale at -1 and 1, positive above the path:
   * glideslope, glidepath or VNV. null: no scale.
   */
  vertical?: { kind: "GS" | "GP" | "V"; dev: number } | null;
  /** Flight director command bars, degrees; shown with afcs.fd on. */
  fd?: { pitchCmd: number; rollCmd: number };
  /** The PFD's time box, for example { zone: "UTC", hms: "17:42:01" }. */
  clock?: { zone: string; hms: string };
  /** How fast the airspeed changes, knots per second, for the trend vector. */
  iasTrend?: number;
}

export interface G1000StatePatch {
  lat?: number;
  lon?: number;
  /** Indicated altitude (what the tape shows). */
  alt?: number;
  /** Geometric/pressure altitude; defaults to alt when alt is set. */
  altTrue?: number;
  /** Magnetic, like trk, crs, hdgBug and windDir. */
  hdg?: number;
  trk?: number;
  measured?: MeasuredReadings;
  pitch?: number;
  roll?: number;
  slip?: number;
  ias?: number;
  tas?: number;
  gs?: number;
  vs?: number;
  /** null: not known. No bug is drawn, and no value ("---" for the altitude). */
  hdgBug?: number | null;
  altBug?: number | null;
  crs?: number;
  /** Magnetic variation, east positive; -13, New York's, until set. */
  magvar?: number;
  baro?: number;
  windDir?: number;
  windSpd?: number;
  oat?: number;
  /** Engine levers, 0-1, full forward 1: black throttle, blue prop
   *  (constant-speed types; selects governed RPM), red mixture
   *  (1 full rich, 0 idle cutoff). */
  throttle?: number;
  prop?: number;
  mixture?: number;
  /** Cowl flaps 0 closed – 1 open (182T); cools CHT, small drag cost. */
  cowlFlaps?: number;
  /** Wing-flap selector, degrees, snapped to the type's detents
   *  (172S/182T UP/10/20/FULL=30, DA40 UP/T/O=20/LDG=42). The
   *  surfaces travel to it in step(); drag, lift and the stall
   *  speed follow where they are. */
  flaps?: number;
  /** Where the flap surfaces are now, degrees. Set with flaps to
   *  start configured or replay a flight without the transit. */
  flapPos?: number;
  paused?: boolean;
  /** Sim clock, seconds. */
  time?: number;
  /** EIS values. Those left out keep their current value; null shows none. */
  engine?: { [reading in keyof G1000Engine]?: G1000Engine[reading] | null };
  /** Frequencies, NAV1 and NAV2: active and standby. null: not known. */
  nav?: { a: number | null; s: number | null }[];
  /** COM1 and COM2. */
  com?: { a: number | null; s: number | null }[];
  /** null: no transponder box. */
  xpdr?: Record<string, unknown> | null;
  /** false: neither softkeys nor page icons, for a host without the keys. */
  softkeys?: boolean;
  /** Failure modes to set/clear; see fail(). */
  fail?: Partial<Record<FailureName, boolean>>;
  [key: string]: unknown;
}

/** A fail-able component (Pilot's Guide App A). */
export type FailureName = "ahrs" | "magnetometer" | "adc" | "oat" |
  "gia1" | "gia2" | "com1" | "com2" | "nav1" | "nav2" | "gs1" | "gs2" |
  "gps1" | "gps2" | "xpdr" | "gea" | "oilP" | "oilT" | "cht" | "egt" |
  "ff" | "rpm" | "man" | "fuelL" | "fuelR" | "vac" | "volts" | "amps" |
  "cht1" | "cht2" | "cht3" | "cht4" | "cht5" | "cht6" |
  "egt1" | "egt2" | "egt3" | "egt4" | "egt5" | "egt6" |
  "afcsPitch" | "afcsRoll" | "pfdDisplay" | "mfdDisplay";

/** An airplane that comes with the trainer. */
export type AircraftId = "172S" | "182T" | "DA40";

/** One engine gauge. app/eis.js draws each kind and explains its options. */
export interface GaugeConfig {
  kind: "arc" | "bar" | "tank" | "columns" | "row" | "numbers" | "title" | "line"
    /** Two engines: on one bar lying down, or on scales side by side. */
    | "pair" | "slide"
    /** As on a Cirrus Perspective strip: a standing scale, and a column for each cylinder. */
    | "upright" | "cylinders";
  label?: string;
  /** The reading it shows: a field of state.engine. */
  value?: string;
  /** tank, numbers, pair, slide and an upright one for two tanks: the two readings, left and right. */
  values?: [string, string];
  /** The two ends of the scale (all but row, numbers, title and line). */
  scale?: [min: number, max: number];
  /** Colored ranges, drawn in order. */
  bands?: [from: number, to: number, color: "white" | "green" | "yellow" | "red"][];
  ticks?: number;
  /** How far apart the marks are (tank, slide, upright, cylinders). */
  every?: number;
  /** bar: its name on the left and its number on the right. */
  aside?: boolean;
  /** Decimals of its number, or the step it is rounded to. */
  digits?: number;
  step?: number;
  [option: string]: unknown;
}

/**
 * Everything that differs between airplanes. Start from a copy of a
 * built-in one, aircraft("172S"), and take the numbers from the
 * airplane's own handbook. app/aircraft.js explains each field.
 */
/** An airplane's own alert: shown once `value` (any of them, if several) is
 *  below, above or from a number on, for `for` seconds. */
export interface Annunciation {
  msg: string;
  /** Red with a WARNING softkey, or yellow with CAUTION. */
  level: "WARNING" | "CAUTION";
  value: string | string[];
  below?: number;
  above?: number;
  from?: number;
  for?: number;
  /** It has a switch of its own: shown also when the gauge has failed. */
  switch?: boolean;
}

export interface AircraftConfig {
  id: string;
  /** Reference speeds, KIAS. */
  speeds: { vr: number; vx: number; vy: number; vglide: number };
  /** Colored ranges of the airspeed tape, KIAS. */
  asi: Record<"red" | "white" | "green" | "yellow", [from: number, to: number]> & { low?: [from: number, to: number] };
  cylinders: number;
  /** Engine levers fitted, left to right. Default: throttle/prop/mixture
   *  if a manifold-pressure gauge is fitted, else throttle/mixture. */
  levers?: ("throttle" | "prop" | "mixture")[];
  /** Selected RPM range of the prop lever; needed with a prop lever. */
  propRpm?: [min: number, max: number];
  /** Prop lever position (0-1) the type starts with. */
  propDefault?: number;
  /** Cowl-flap control fitted. */
  cowlFlaps?: boolean;
  /** Wing flaps: the selector as the panel has it ("cessna" slotted
   *  lever with stops and a scale-and-pointer indicator, "diamond"
   *  3-position switch with position lights), its detents in degrees
   *  with each one's label, Vfe (KIAS, null up) and stall speed
   *  there (KIAS), the transit rate in degrees per second, and the
   *  synthetic drag/lift coefficients (app/aircraft.js explains).
   *  Left out: no flap control, clean-wing model. */
  flaps?: {
    kind: "cessna" | "diamond";
    transit: number;
    drag: number;
    liftFpm: number;
    positions: { deg: number; label: string; vfe: number | null; stall: number }[];
  };
  /** What the Annunciation Window can say, most important first, from the
   *  readings in state.engine. Left out: nothing is annunciated. */
  cas?: Annunciation[];
  /** Usable gallons in both tanks, filled to the tabs and full. */
  fuel: { tabs: number; full: number };
  /** Engine gauges by name. fuel's scale is one tank. */
  gauges: { fuel: GaugeConfig; [name: string]: GaugeConfig };
  /** What each engine page shows, top to bottom: [name, y]. */
  eis: Record<"ENGINE", [name: string, ...y: number[]][]> & Partial<Record<"LEAN" | "SYSTEM", [name: string, ...y: number[]][]>>;
  performance: {
    /** Level flight: [power 0-1, KTAS, RPM, GPH, manifold inHg?], from 0 to 1. */
    power: [power: number, ktas: number, rpm: number, gph: number, man?: number][];
    /** Rate of climb at sea level with full power, ft/min at Vy. */
    climb: number;
    /** Stall speed with the flaps up, KIAS (flaps.positions carries the rest). */
    stall: number;
  };
}

/** Letters of one height. The size nearest to the one asked for is drawn. */
export interface BitmapFace {
  /** Height in pixels: a capital is pix - 2 high, under two empty rows. */
  pix: number;
  /** Rows a letter can have. */
  line: number;
  /**
   * Character -> [advance, ...rows from the top], `advance` bits a row, the
   * leftmost pixel the highest bit. Empty rows at the end can be left out.
   * "0" and "?" (drawn for a missing character) are needed.
   */
  g: Record<string, number[]>;
}

export interface G1000Options {
  /** A built-in airplane, or your own (default "182T"). */
  aircraft?: AircraftId | AircraftConfig;
  /**
   * Screen lettering. Default "inconsolata"; layout is the same with either.
   * Or your own bitmap faces, one for each height; the layout is made for
   * heights 8 to 25 and the advances of app/font-public.js.
   */
  font?: "noto" | "inconsolata" | BitmapFace[];
  /** The g1000-trainer/charts module, if charts are wanted. */
  charts?: unknown;
  /** The g1000-trainer/terrain module, if synthetic vision is wanted. */
  terrain?: unknown;
  flightPlan?: FlightPlanLeg[];
  flightPlanOptions?: { activeLeg?: number; directTo?: string };
  state?: G1000StatePatch;
  /** When setState sets hdg without trk, copy hdg to trk. */
  deriveTrack?: boolean;
}

/** A place in nav data of your own. Only id, lat and lon are required;
 * the rest are read where they are given, as in app/data-faa.js. */
export interface NavPoint extends Waypoint {
  /** "APT" | "VOR" | "NDB" | "FIX" (default "FIX"). */
  kind?: "APT" | "VOR" | "NDB" | "FIX" | (string & {});
  /** Display name; the identifier without its U+2060 marks by default. */
  name?: string;
  /** "CALDWELL NJ": facility searches by city read it. */
  city?: string;
  /** APT: tower/CTAF as a string ("119.8"); VOR/NDB: a number (108.4, 335). */
  freq?: string | number | null;
  /** APT: field elevation, ft. */
  elev?: number;
  /** APT: longest runway, "04/22 4552FT". */
  rwy?: string;
  /** APT: every runway: [id, length ft, width ft, surface, lights, [lat, lon] of one end, [lat, lon] of the other,
   * and where a threshold is displaced, by how many ft from each end]. */
  rwys?: [string, number, number, string, string, [number, number], [number, number], [number, number]?][];
  /** APT: [service, frequency] pairs, e.g. ["Tower", "119.8"]. */
  freqs?: [string, string][];
  towered?: boolean;
  /** VOR: "VOR/DME" and the like; NDB: its class. */
  sub?: string;
  cls?: string;
  /** Magnetic variation at the place, as published: "13W". Display only;
   * the airplane's is setState({ magvar }). */
  var?: string;
  [key: string]: unknown;
}
/** An altitude restriction at a fix: [description, ft] or, between,
 * [description, upper ft, lower ft]. The description is the ARINC 424
 * one: "" at, "+" at or above, "-" at or below, "B" between, and the
 * glideslope-intercept variants. */
export type NavAltRestriction = [string, number] | [string, number, number];
export interface NavHold {
  fix: string;
  /** Inbound course, degrees magnetic. */
  course: number;
  turn: "LEFT" | "RIGHT";
  mode: "TIME" | "DIST";
  /** Minutes in TIME, NM in DIST. */
  len: number;
  /** ARINC 424 path terminator of the hold leg, e.g. "HM". */
  type?: string;
}
/** One approach. legs are point ids (with U+2060 marks where they have
 * them), in order, to the missed approach point. */
export interface NavApproach {
  name: string;
  legs: string[];
  missed?: string[];
  /** Altitude restriction by fix id. */
  alt?: Record<string, NavAltRestriction>;
  /** The final approach fix, and the missed approach point. */
  faf?: string;
  map?: string;
  /** Final course, degrees magnetic. */
  crs?: number;
  /** Climb to [ft] on [course] before the first missed fix. */
  climb?: [number, number];
  missedAlt?: Record<string, NavAltRestriction>;
  /** The runway threshold: [lat, lon, elevation ft]. */
  rw?: [number, number, number];
  /** Transition names ("VECTORS" among them), and the legs of each. */
  trans?: string[];
  transLegs?: Record<string, string[]>;
  /** Altitude restrictions by transition, then by fix. */
  transAlt?: Record<string, Record<string, NavAltRestriction>>;
  /** Runway id as the localizer record spells it: "6", "22R". */
  rwy?: string;
  /** The primary frequency, as a string: "111.75". */
  freq?: string;
  /** CIFP procedure identifier, e.g. "I06-Y", "L31", "R22R": its first
   * letter is what tells an ILS from a localizer-only approach. */
  cifp?: string;
  /** The missed-approach hold, and every published hold on it. */
  hold?: NavHold;
  holds?: NavHold[];
  /** Glidepath: [altitude ft at the threshold crossing, angle degrees]. */
  gp?: [number, number];
  /** Fixes a course reversal is flown at. */
  reversal?: string[];
  /** Best GPS service level: "LPV" | "LP" | "L/VNAV" | "LNAV". */
  level?: string;
  /** Initial approach fix by transition, where it is not the fix the
   * transition is named after. */
  iaf?: Record<string, string>;
  /** SBAS channel and reference path identifier: ["42622", "W04A"]. */
  ch?: [string, string];
  [key: string]: unknown;
}
/** One arrival or departure. legs is the part every runway shares. */
export interface NavArrivalDeparture {
  name: string;
  legs: string[];
  /** Legs of each runway's own part, by "RW24" and the like. */
  rwys?: Record<string, string[]>;
  trans?: string[];
  transLegs?: Record<string, string[]>;
  alt?: Record<string, NavAltRestriction>;
  cifp?: string;
  [key: string]: unknown;
}
/** A localizer where it is, as in FAA_LOCS in app/data-faa.js. Without
 * one, a localizer is worked out from its approach, which fails where
 * the missed approach point is not at the runway. */
export interface NavLocalizer {
  apt: string;
  /** "6", "22R": as the approach's rwy spells it. */
  rwy: string;
  freq: number;
  /** The antenna: beyond the far end of the runway, usually. */
  lat: number;
  lon: number;
  /** The course inbound, degrees true. The needle shows it magnetic,
   * by the airplane's variation. */
  t: number;
  /** The width of the course, degrees: full-scale deflection is half. */
  w: number;
  /** The threshold: [lat, lon, elevation ft], or null. */
  thr?: [number, number, number] | null;
  /** Glide slope: [angle degrees, height ft over the threshold], or
   * null for a localizer alone. Needs thr. */
  gs?: [number, number] | null;
}
/** A ring or a line: lon, lat, lon, lat... */
export type NavRing = number[];
export interface NavMap {
  meta: {
    /** West, south, east, north. */
    bbox: [number, number, number, number];
    [key: string]: unknown;
  };
  geo: {
    land: NavRing[];
    lakes: NavRing[];
    urban: NavRing[];
    rivers: { n: string; r: number; p: NavRing }[];
    states: NavRing[];
    roads: { n: string; c: string; t: number; p: NavRing }[];
    cities: { n: string; pop: number; lat: number; lon: number }[];
  };
  airspace: {
    id: string;
    name: string;
    /** "B" | "C" | "D" and the like. */
    cls: string;
    /** f: floor ft, c: ceiling ft, r: the outline as a ring. */
    areas: { f: number; c: number; r: NavRing }[];
  }[];
  /** Coarser and wider, for the far ranges. */
  wide?: {
    bbox: [number, number, number, number];
    land: NavRing[];
    lakes: NavRing[];
    borders: NavRing[];
    states: NavRing[];
  };
}
/** Shapes as in app/data-faa.js, app/data-map.js and app/data-obstacles.js.
 * What is left out stays as it was; there is no call that puts the
 * bundled data back, short of a new instance. */
export interface NavData {
  /** Every place has an id of its own; those that share an identifier
   * end in one or more U+2060: "AB", "AB\u2060", "AB\u2060\u2060". The
   * marks are never drawn, and airways, procedures and flight plans
   * name the places with them. */
  points?: NavPoint[];
  /** By airport id. The destination's, however far it is: a NavSource
   * has no procedures. */
  procedures?: Record<string, { APR?: NavApproach[]; ARR?: NavArrivalDeparture[]; DEP?: NavArrivalDeparture[] }>;
  /** f: the fixes' ids; p: lon, lat of each, in the same order. A fix
   * that is not among the points is made from its place in p. */
  airways?: { id: string; cls: "L" | "H"; f: string[]; p: number[] }[];
  /** Grid MORA in hundreds of feet, by degree from the south west:
   * lat and lon are that corner, rows run north, each west to east.
   * null where there is none. */
  mora?: { lat: number; lon: number; rows: (number | null)[][] };
  /** Five numbers each: lat * 10000, lon * 10000, ft AGL, ft MSL, lit
   * (0 or 1); the lowest top first. */
  obstacles?: ArrayLike<number>;
  /** In place of the bundled region's localizers. [] is none at all:
   * then a localizer is only what its approach says. Left out, the
   * bundled ones stay, and are received only within 18 NM. */
  localizers?: NavLocalizer[];
  /** Marker beacons: outer, middle or inner, where, ft MSL of the ground
   * there, and the runway as "KSWF 09". */
  markers?: [kind: "O" | "M" | "I", lat: number, lon: number, elev: number, runway: string][];
  map?: NavMap;
  /** Taxiways, aprons and hot spots by airport id, in place of the
   * bundled region's; {} is none. Drawn at close range (SAFETAXI in Map
   * Setup). The runways are the airport's own rwys. */
  airportMaps?: Record<string, NavAirportMap>;
  /** What AUX - System Status calls these points, and their cycle. */
  region?: string;
  cycle?: string;
}
/** Each outline is [name, ring, ...]; a ring is metres [east, north,
 * ...], the first pair from `at`, the others each from the one before.
 * tools/fetch_airport_maps.py writes them from the FAA's open data. */
export interface NavAirportMap {
  at: [lat: number, lon: number];
  twy?: [name: string, ...rings: number[][]][];
  apron?: [name: string, ...rings: number[][]][];
  hot?: [name: string, ...rings: number[][]][];
  /** Buildings: not in the FAA's data, a host may have them. */
  bldg?: [name: string, ...rings: number[][]][];
  /** Taxiways by their centre line: name, width in metres, lines. */
  way?: [name: string, metres: number, ...lines: number[][]][];
  /** Holding lines, each from one side of the taxiway to the other. */
  hold?: number[][];
}
/** Charts of a host's own, one at a time: the list of them all, and image() for the one that is looked at. */
export interface HostCharts {
  /** By airport id. INFO is the airport diagram; name is what the chart's list shows, pdf only what image() is asked with. */
  CHARTS: Record<string, { tab: "INFO" | "DP" | "STAR" | "APR"; name: string; pdf: string }[]>;
  CHART_META?: { cycle?: string; effective?: string };
  /** Asked each time the chart is drawn, so don't fetch twice: null while it is on its way (blank), false when it
   * can't be had (UNABLE TO DISPLAY CHART). */
  image(pdf: string): HTMLImageElement | HTMLCanvasElement | null | false;
}
/** Asked while drawing, for places that aren't in the data: look things
 * up, don't fetch. The points it answers with are kept. */
export interface NavSource {
  /** By id, U+2060 marks and all; null or undefined for none. */
  point(id: string): NavPoint | null | undefined;
  /** Those whose identifier begins that way, marks included. kind is
   * "APT" | "VOR" | "NDB" | "FIX" where the search is by kind. */
  starting?(text: string, kind?: string): NavPoint[];
  /** Those whose facility name, or city, begins that way, in capitals. */
  named?(text: string, by: { city: boolean; airport: boolean }): NavPoint[];
}

/** Elevations on a grid, row by row from the north west corner. */
export interface TerrainGrid {
  /** Its north and west edges, and the side of a cell, in degrees. */
  north: number;
  west: number;
  step: number;
  cols: number;
  rows: number;
  /** Feet above the sea, at the middle of each cell. */
  h: Int16Array;
}
export interface TerrainData extends TerrainGrid {
  /** 255 where a cell is water, else 0. */
  wet: Uint8Array;
  /** The water's outlines for the maps, in tiles of any size: rings of lon, lat, lon, lat... b: west, south, east, north. */
  shores?: { b: [number, number, number, number]; sea: number[][]; lakes: number[][] }[];
  /** Coarser and wider, for the maps' far ranges. */
  wide?: TerrainGrid;
  /** By airport: both ends, and the width in feet. */
  runways?: Record<string, [id: string, lat: number, lon: number, ft: number, id: string, lat: number, lon: number, ft: number, width: number][]>;
  /** What AUX - System Status calls it. */
  region?: string;
}

/** A queued audible annunciation. */
export interface AudioEvent {
  id: string;
  kind: "voice" | "tone";
  /** Spoken phrase for voice events, in the guide's wording. */
  text?: string;
  /** 3 = warning voice (preempt), 2 = caution, 1 = advisory/tone. */
  prio: number;
  /** Sim time it fired. */
  at?: number;
}
export interface AudioChannels {
  casWarning: "continuous" | "chime" | null;
  apDisconnect: "auto" | null;
  marker: "O" | "M" | "I" | null;
  morse: { ident: string; vol: number } | null;
  /** Stall horn level 0..1 (aircraft horn, not a G1000 sound). */
  stall: number;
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
  /**
   * Mount a full GDU with the trainer's real bezel chrome (knobs,
   * AFCS/right keys, 12 softkeys) around the display — the same
   * unit the web trainer builds. Native size 1446x946,
   * transform-origin top left; scale the returned element to fit.
   * The host must load `g1000-trainer/bezel.css`. One unit of each
   * kind per page. `onControl` fires after a bezel interaction
   * settles (for syncing several units); `onControlEvent` reports
   * each interaction semantically as it happens, for hosts driving
   * an external sim from the bezel. Returns the unit element.
   */
  mountUnit(el: HTMLElement, unit: "PFD" | "MFD",
    opts?: {
      onControl?: (unit: "PFD" | "MFD") => void;
      onControlEvent?: (unit: "PFD" | "MFD", event: BezelControlEvent) => void;
    }): HTMLElement;
  /** Draw both mounted displays once. The host owns the clock. */
  render(): void;
  drawPFD(ctx: CanvasRenderingContext2D): void;
  drawMFD(ctx: CanvasRenderingContext2D): void;
  setState(patch: G1000StatePatch): Record<string, any>;
  setFlightPlan(legs: FlightPlanLeg[], opts?: { activeLeg?: number; directTo?: string }): string[];
  /** A copy of a known waypoint, or null. */
  waypoint(id: string): Waypoint | null;
  addWaypoints(list: Waypoint[]): number;
  /**
   * Optional: nav data of your own in place of the bundled region, at any
   * time. The flight plan, what is loaded and user waypoints stay. Throws a
   * TypeError for data of the wrong shape. See docs/embedding.md.
   */
  setNavData(data: NavData): void;
  /** Optional: where to ask for a place that isn't in the data; null for nowhere. */
  setNavSource(source: NavSource | null): void;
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
  /** AFCS keys: FD, AP, YD, HDG, NAV, APR, BC, ALT, VS, FLC, VNV, UP, DN.
   *  "GA" and "AP DISC" (the yoke/throttle switches) also work here. */
  afcs(label: string): void;
  /**
   * GMA 1347 audio panel key by panel label: "COM1 MIC", "COM2 MIC",
   * COM1, COM2, PA (182T only), SPKR, "MKR/MUTE", "HI SENS", DME,
   * NAV1, ADF, NAV2, "MAN SQ", PLAY, PILOT, COPLT, "DISPLAY BACKUP".
   * False for keys not used in Cessna Nav III aircraft (COM3 MIC,
   * COM3, "COM 1/2", TEL, AUX) and PA on other airplanes.
   */
  audio(key: string): boolean;
  /** One-shot audible annunciations queued since the last call
   *  (voice alerts and tones; drained). Play voice alerts with
   *  voiceClip(), tones with renderAudio(). */
  audioEvents(): AudioEvent[];
  /** A voice alert as a pre-rendered MP3 clip (human-like Kokoro-82M
   *  voice, Apache-2.0) for decodeAudioData, or null if the id has no
   *  clip. Gender follows the AUX MALE/FEMALE setup unless overridden. */
  /** Opt in to the voice clips: pass the g1000-trainer/audio module.
   *  Until then voiceClip() returns null (clips stay out of core). */
  registerVoiceClips(audioModule: unknown): number;
  voiceClip(ev: AudioEvent | string, opts?: { gender?: string }):
    { id: string; gender: "female" | "male"; mime: "audio/mpeg"; bytes: Uint8Array } | null;
  /** Continuous sounds that should be sounding now (CAS warning tone,
   *  automatic AP disconnect, marker, NAV Morse ident, stall horn). */
  audioChannels(): AudioChannels;
  /** Synthesize a tone event to mono PCM (22050 Hz unless sampleRate).
   *  Throws on voice events — those are clips, see voiceClip(). */
  renderAudio(ev: AudioEvent, opts?: { sampleRate?: number }): Float32Array;
  /** Synthesize a continuous-channel loop ("cas-warning",
   *  "cas-warning-chime", "ap-disconnect-auto", "marker-O/M/I",
   *  "morse:<ident>", "stall") to mono PCM. */
  renderAudioLoop(kind: string, opts?: { sampleRate?: number }): Float32Array;
  /** GA go-around switch: FD wings-level 7° pitch-up, AP disconnects,
   *  missed approach activates when an approach is loaded. */
  ga(): boolean;
  /** CWS control wheel steering: hold (true) to hand-fly with the AP
   *  engaged, release (false) to re-engage at the new reference. */
  cws(held: boolean): boolean;
  /** AP DISC red yoke switch: disconnect the autopilot; press again
   *  to end the flashing AP, which is yellow for 5 seconds, or red until
   *  then if it disconnected by itself. True if either did something. */
  apDisc(): boolean;
  /** Fail/restore a component; AHRS/ADC/AFCS failures disconnect the AP. */
  fail(name: FailureName, on?: boolean): boolean;
  failures(): Partial<Record<FailureName, boolean>>;
  /** Advance the built-in flight model by dt seconds. */
  step(dt: number): void;
  /** Pass the g1000-trainer/charts module, or charts of your own (HostCharts). Returns chart airport ids. */
  registerCharts(charts: HostCharts | object): string[];
  /** Pass the g1000-trainer/terrain module, for synthetic vision (SYN VIS). */
  registerTerrain(terrainModule: unknown): Promise<boolean>;
  /**
   * Optional: terrain of your own around the airplane in place of the
   * module's, again as it flies on. null: it is on its way, and what
   * there is stays while the airplane is over it. One way: once yours
   * is given, registerTerrain() cannot put the module's back, and
   * null is not a reset; a new instance is. Throws a TypeError if an
   * array's size is wrong. See docs/embedding.md.
   */
  setTerrain(terrain: TerrainData | null): void;
  /**
   * Opt-in live weather fetch. Hosted free tiers are
   * non-commercial/educational — see NOTICE. Default is SAMPLE data.
   * `server` is the host's own address for TFRs, AIREPs, icing and turbulence,
   * which no web page can read from their sources; without it they are N/A.
   * It is asked with ?product=tfr, airep, icing&alt=9000 or turbulence&alt=21000
   * and answers as docs/embedding.md says.
   */
  fetchWeather(options?: { server?: string }): Promise<boolean>;
  /** Optional rAF loop (sim + render). Returns false if unavailable/already running. */
  start(opts?: { sim?: boolean }): boolean;
  stop(): void;
  destroy(): void;
}

export function createG1000(options?: G1000Options): G1000Instance;
export default createG1000;
