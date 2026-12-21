#!/usr/bin/env python3
"""Fetch real geography + airspace vectors, generate app/data-map.js.

Sources (public domain, no login):
  Geography  Natural Earth 10m (nvkelso/natural-earth-vector GeoJSON):
             land, lakes, rivers_lake_centerlines, urban_areas, roads,
             admin_1_states_provinces_lines, populated_places.
  Airspace   FAA CIFP (same zip as tools/fetch_faa_data.py), ARINC 424-18
             UC controlled airspace (Class B/C/D shelves, boundary arcs)
             and UR restrictive airspace (MOA/Restricted/Prohibited/
             Warning/Alert/other incl. NY SFRA).

Subset: KCDW-centred bbox ~200 NM. Polygons/lines clipped to the bbox and
Douglas-Peucker simplified; coordinates rounded to 4 dp (~11 m) and stored
as flat [lon,lat,...] arrays. Training only, NOT for navigation; airspace
expires at CIFP cycle end.

Usage: python3 tools/fetch_map_data.py [--cycle 2026-11-26] [--cache /tmp/mapdata]
"""
import argparse, json, math, os, re, urllib.request, zipfile
from collections import defaultdict

CENTRE = (40.87522472, -74.28135027)  # KCDW
BBOX = (-80.0, 37.7, -68.6, 44.4)      # lon0, lat0, lon1, lat1 (~200 NM)
NE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/%s.geojson"

def fetch(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        print("cache", path); return path
    print("fetch", url)
    req = urllib.request.Request(url, headers={"User-Agent": "g1000-trainer-data/1.0"})
    with urllib.request.urlopen(req, timeout=300) as r, open(path, "wb") as f:
        f.write(r.read())
    print(" ", os.path.getsize(path), "bytes"); return path

# ---- geometry helpers -------------------------------------------------
def in_bbox(x, y, pad=0.0):
    return BBOX[0]-pad <= x <= BBOX[2]+pad and BBOX[1]-pad <= y <= BBOX[3]+pad

def clip_ring(pts):
    """Sutherland-Hodgman clip of a ring [(x,y)...] to BBOX."""
    def clip(pts, inside, intersect):
        out = []
        for i, p in enumerate(pts):
            q = pts[i-1]
            if inside(p):
                if not inside(q): out.append(intersect(q, p))
                out.append(p)
            elif inside(q):
                out.append(intersect(q, p))
        return out
    x0, y0, x1, y1 = BBOX
    for inside, inter in [
        (lambda p: p[0] >= x0, lambda a, b: (x0, a[1] + (b[1]-a[1])*(x0-a[0])/(b[0]-a[0] or 1e-9))),
        (lambda p: p[0] <= x1, lambda a, b: (x1, a[1] + (b[1]-a[1])*(x1-a[0])/(b[0]-a[0] or 1e-9))),
        (lambda p: p[1] >= y0, lambda a, b: (a[0] + (b[0]-a[0])*(y0-a[1])/(b[1]-a[1] or 1e-9), y0)),
        (lambda p: p[1] <= y1, lambda a, b: (a[0] + (b[0]-a[0])*(y1-a[1])/(b[1]-a[1] or 1e-9), y1)),
    ]:
        pts = clip(pts, inside, inter)
        if not pts: break
    return pts

def dp(pts, tol):
    """Douglas-Peucker on [(x,y)...]; tol in degrees (x scaled by cos lat)."""
    if len(pts) < 3: return pts
    kx = math.cos(math.radians(41.0))
    def dist(p, a, b):
        ax, ay, bx, by, px, py = a[0]*kx, a[1], b[0]*kx, b[1], p[0]*kx, p[1]
        dx, dy = bx-ax, by-ay
        if dx == dy == 0: return math.hypot(px-ax, py-ay)
        t = max(0, min(1, ((px-ax)*dx + (py-ay)*dy) / (dx*dx + dy*dy)))
        return math.hypot(px-(ax+t*dx), py-(ay+t*dy))
    keep = [False]*len(pts); keep[0] = keep[-1] = True
    stack = [(0, len(pts)-1)]
    while stack:
        i, j = stack.pop()
        if j <= i+1: continue
        dmax, kmax = 0, -1
        for k in range(i+1, j):
            d = dist(pts[k], pts[i], pts[j])
            if d > dmax: dmax, kmax = d, k
        if dmax > tol:
            keep[kmax] = True; stack += [(i, kmax), (kmax, j)]
    return [p for p, k in zip(pts, keep) if k]

def flat(pts):
    out = []
    for x, y in pts:
        rx, ry = round(x, 4), round(y, 4)
        if out and out[-2] == rx and out[-1] == ry: continue
        out += [rx, ry]
    return out

def ring_area(pts):
    return abs(sum(pts[i][0]*pts[i-1][1] - pts[i-1][0]*pts[i][1]
                   for i in range(len(pts)))) / 2

def polys(geom):
    if geom["type"] == "Polygon": return [geom["coordinates"]]
    if geom["type"] == "MultiPolygon": return geom["coordinates"]
    return []

def lines(geom):
    if geom["type"] == "LineString": return [geom["coordinates"]]
    if geom["type"] == "MultiLineString": return geom["coordinates"]
    return []

def load_ne(cache, name):
    path = fetch(NE % name, os.path.join(cache, name + ".geojson"))
    with open(path) as f: return json.load(f)["features"]

def poly_layer(cache, name, tol, min_area, keep=None):
    out = []
    for f in load_ne(cache, name):
        if keep and not keep(f["properties"]): continue
        for poly in polys(f["geometry"]):
            for ring in poly[:1]:  # outer ring only (holes are water-in-land detail)
                pts = [(x, y) for x, y in ring]
                if not any(in_bbox(x, y, 1) for x, y in pts): continue
                pts = clip_ring(pts)
                if len(pts) < 4 or ring_area(pts) < min_area: continue
                pts = dp(pts, tol)
                if len(pts) >= 4: out.append(flat(pts))
    return out

def line_layer(cache, name, tol, keep=None, min_len=0.05):
    out = []
    for f in load_ne(cache, name):
        if keep and not keep(f["properties"]): continue
        for line in lines(f["geometry"]):
            pts = [(x, y) for x, y in line if in_bbox(x, y, 0.3)]
            if len(pts) < 2: continue
            # split on bbox exits so clipped lines don't streak across
            seg = [pts[0]]
            for p in pts[1:]:
                if abs(p[0]-seg[-1][0]) > 1.5 or abs(p[1]-seg[-1][1]) > 1.5:
                    if len(seg) > 1: out.append(seg)
                    seg = [p]
                else: seg.append(p)
            if len(seg) > 1: out.append(seg)
    res = []
    for seg in out:
        seg = dp(seg, tol)
        length = sum(math.hypot(seg[i][0]-seg[i-1][0], seg[i][1]-seg[i-1][1])
                     for i in range(1, len(seg)))
        if len(seg) >= 2 and length >= min_len: res.append(flat(seg))
    return res

# ---- CIFP airspace ----------------------------------------------------
def cifp_ll(s):
    m = re.match(r"([NS])(\d\d)(\d\d)(\d\d)(\d\d)([EW])(\d\d\d)(\d\d)(\d\d)(\d\d)", s.strip())
    if not m: return None
    g = m.groups()
    lat = int(g[1]) + int(g[2])/60 + (int(g[3]) + int(g[4])/100)/3600
    lon = int(g[6]) + int(g[7])/60 + (int(g[8]) + int(g[9])/100)/3600
    return (lat if g[0] == "N" else -lat, -lon if g[5] == "W" else lon)

def alt_ft(s):
    s = s.strip()
    if not s: return None
    if s == "GND": return 0
    if s.startswith("FL"): return int(s[2:]) * 100
    if s == "UNLTD": return 99999
    return int(s) if s.isdigit() else None

def arc_points(p_from, p_to, centre, radius_nm, via):
    """Sample an arc boundary segment. via R = clockwise (right) arc,
    L = counter-clockwise, in lat/lon space about centre."""
    def ang(p):
        return math.atan2(p[0]-centre[0], (p[1]-centre[1]) * math.cos(math.radians(centre[0])))
    a0, a1 = ang(p_from), ang(p_to)  # bearing-like: atan2(dlat, dlon*cos)
    # convert to standard math angle in (x=lon*cos, y=lat) plane
    def m(p): return math.atan2(p[0]-centre[0], (p[1]-centre[1]) * math.cos(math.radians(centre[0])))
    a0, a1 = m(p_from), m(p_to)
    if via == "R":  # clockwise north-up (bearing increasing, math angle decreasing)
        while a1 > a0: a1 -= 2*math.pi
        if a1 == a0: a1 -= 2*math.pi
    else:           # L counter-clockwise
        while a1 < a0: a1 += 2*math.pi
        if a1 == a0: a1 += 2*math.pi
    steps = max(2, int(abs(a1-a0) / math.radians(4)))
    r_lat = radius_nm / 60.0
    r_lon = r_lat / math.cos(math.radians(centre[0]))
    return [(centre[0] + r_lat*math.sin(a0 + (a1-a0)*i/steps),
             centre[1] + r_lon*math.cos(a0 + (a1-a0)*i/steps))
            for i in range(1, steps+1)]

def parse_airspace(text):
    """Group UC/UR records into areas. Each record: boundary via at [30:32]
    (G/R/L/C + E=end), point [32:51], arc centre [51:70], radius [70:74]
    (tenths NM), lower [81:86] + ref [86], upper [87:92] + ref [92], name [93:123]."""
    groups = {}
    for line in text.splitlines():
        if not (line.startswith("SUSAUC") or line.startswith("SUSAUR")): continue
        uc = line[5] == "C"
        if uc:
            key = ("UC", line[9:13].strip(), line[16])     # icao, class
            area_id = line[19]
        else:
            key = ("UR", line[8], line[9:19].strip())      # type, ident
            area_id = line[19]
        g = groups.setdefault(key, {"areas": defaultdict(list), "name": ""})
        name = line[93:123].strip()
        if name and not g["name"]: g["name"] = name
        g["areas"][area_id].append(line)
    out = []
    for (kind, a, b), g in groups.items():
        areas = []
        for area_id, recs in sorted(g["areas"].items()):
            recs.sort(key=lambda l: l[20:25])
            floor = ceil = None
            ring = []
            # Boundary via on record i describes the segment from point i
            # to point i+1 (wrap): G great-circle, R clockwise arc,
            # L counter-clockwise arc about the record's centre/radius,
            # C full circle. Verified on KCDW D (major arc about KCDW cut
            # by KMMU arc) and KISP C shelves.
            pts = [cifp_ll(l[32:51]) for l in recs]
            for i, l in enumerate(recs):
                via = l[30:32].strip()
                if floor is None:
                    lo, hi = alt_ft(l[81:86]), alt_ft(l[87:92])
                    if lo is not None or hi is not None: floor, ceil = lo, hi
                ctr = cifp_ll(l[51:70])
                rad = l[70:74].strip()
                rad = int(rad)/10.0 if rad.isdigit() else None
                if via.startswith("C") and ctr and rad:      # full circle
                    ring = [(ctr[0] + rad/60*math.sin(t),
                             ctr[1] + rad/60/math.cos(math.radians(ctr[0]))*math.cos(t))
                            for t in [k*math.pi/24 for k in range(48)]]
                    break
                pt, nxt = pts[i], pts[(i+1) % len(recs)]
                if pt is None: continue
                if not ring: ring.append(pt)
                if nxt is None: continue
                if via[:1] in ("R", "L") and ctr and rad:
                    ring += arc_points(pt, nxt, ctr, rad, via[0])
                elif nxt != pt:
                    ring.append(nxt)
            if len(ring) < 3: continue
            if not any(in_bbox(p[1], p[0], 0.5) for p in ring): continue
            ring = dp([(p[1], p[0]) for p in ring], 0.0025)
            if len(ring) < 3: continue
            areas.append({"f": floor, "c": ceil, "r": flat(ring)})
        if not areas: continue
        if kind == "UC":
            out.append({"id": a, "name": g["name"].title(), "cls": b, "areas": areas})
        else:
            out.append({"id": b, "name": g["name"].title(), "cls": a, "areas": areas})
    order = {"B": 0, "C": 1, "D": 2, "M": 3, "R": 4, "P": 5, "W": 6, "A": 7}
    out.sort(key=lambda x: (order.get(x["cls"], 9), x["id"]))
    return out

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--cycle", default="2026-11-26")
    ap.add_argument("--cache", default="/tmp/mapdata"); a = ap.parse_args()
    os.makedirs(a.cache, exist_ok=True)
    cy, cm, cd = a.cycle.split("-")

    geo = {}
    geo["land"] = poly_layer(a.cache, "ne_10m_land", 0.004, 0.002)
    geo["lakes"] = poly_layer(a.cache, "ne_10m_lakes", 0.0025, 0.00008,
                              keep=lambda p: (p.get("scalerank") or 99) <= 10)
    geo["urban"] = poly_layer(a.cache, "ne_10m_urban_areas", 0.004, 0.004)
    geo["rivers"] = []
    for f in load_ne(a.cache, "ne_10m_rivers_lake_centerlines"):
        if (f["properties"].get("scalerank") or 99) > 9: continue
        for line in lines(f["geometry"]):
            pts = [(x, y) for x, y in line if in_bbox(x, y, 0.3)]
            if len(pts) < 2: continue
            pts = dp(pts, 0.003)
            if len(pts) >= 2:
                geo["rivers"].append({"n": f["properties"].get("name") or "",
                                      "r": f["properties"].get("scalerank"),
                                      "p": flat(pts)})
    geo["states"] = line_layer(a.cache, "ne_10m_admin_1_states_provinces_lines",
                               0.004, keep=lambda p: p.get("ADM0_A3") in ("USA", "CAN"))
    geo["roads"] = []
    for f in load_ne(a.cache, "ne_10m_roads"):
        p = f["properties"]
        if p.get("type") not in ("Major Highway", "Secondary Highway"): continue
        if (p.get("scalerank") or 99) > 6: continue
        for line in lines(f["geometry"]):
            pts = [(x, y) for x, y in line if in_bbox(x, y, 0.3)]
            if len(pts) < 2: continue
            pts = dp(pts, 0.004)
            if len(pts) >= 2:
                geo["roads"].append({"n": p.get("name") or "",
                                     "t": 1 if p["type"] == "Major Highway" else 2,
                                     "p": flat(pts)})
    geo["cities"] = []
    for f in load_ne(a.cache, "ne_10m_populated_places"):
        p = f["properties"]; x, y = f["geometry"]["coordinates"]
        pop = p.get("POP_MAX") or 0
        if in_bbox(x, y) and pop >= 20000:
            geo["cities"].append({"n": p.get("NAME") or "", "pop": int(pop),
                                  "lat": round(y, 4), "lon": round(x, 4)})
    geo["cities"].sort(key=lambda c: -c["pop"])

    cifp_zip = fetch(f"https://aeronav.faa.gov/Upload_313-d/cifp/CIFP_{cy[2:]}{cm}{cd}.zip",
                     os.path.join(a.cache, f"CIFP_{cy[2:]}{cm}{cd}.zip"))
    with zipfile.ZipFile(cifp_zip) as z:
        text = z.read("FAACIFP18").decode("ascii", "replace")
    airspace = parse_airspace(text)

    meta = {"cycle": a.cycle, "bbox": BBOX,
            "sources": "Natural Earth 10m (public domain); FAA CIFP UC/UR airspace (public domain)",
            "counts": {k: len(v) for k, v in geo.items()}}
    meta["counts"]["airspace"] = len(airspace)
    meta["counts"]["airspaceAreas"] = sum(len(x["areas"]) for x in airspace)
    data = {"meta": meta, "geo": geo, "airspace": airspace}
    out = os.path.join(os.path.dirname(__file__), "..", "app", "data-map.js")
    with open(out, "w") as f:
        f.write("// Generated by tools/fetch_map_data.py — do not edit.\n")
        f.write("// Geography: Natural Earth 10m (public domain). Airspace: FAA\n")
        f.write(f"// CIFP cycle {a.cycle} UC/UR records (public domain). Training\n")
        f.write("// only, NOT for navigation. Flat [lon,lat,...] rings/lines.\n")
        f.write("const MAP_DATA=" + json.dumps(data, separators=(",", ":")) + ";\n")
    print(meta["counts"], "bytes", os.path.getsize(out))
    for x in airspace:
        if x["id"] in ("KJFK", "KCDW", "KISP", "NY SFRA") or x["cls"] in "BCD" and x["id"] in ("KEWR", "KLGA", "KTEB", "KHPN"):
            print(x["cls"], x["id"], x["name"],
                  [(ar["f"], ar["c"], len(ar["r"])//2) for ar in x["areas"]])

if __name__ == "__main__":
    main()
