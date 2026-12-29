#!/usr/bin/env python3
"""Fetch USGS elevations and FAA runway ends, and generate app/data-terrain.js.

Sources (US Government works, public domain; no login):
  USGS 3D Elevation Program, ImageServer exportImage:
  https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer
  FAA CIFP (ARINC 424 runway records), as fetched by tools/fetch_faa_data.py.

Nine arc-second cells, as the G1000's own terrain database [Pilot's Guide
190-00498-08 sec. 8.1], 100 NM around KCDW like the other data. Elevations are
kept to 5 ft. Water is where the elevation model is flat: the sea, and the
lakes and rivers USGS levels, so small ones are missing. Training only, NOT
for navigation.

The data is one deflate stream, base64: a signed byte a cell, the difference
from left + above - above left (rows from the north), then a bit a cell for
water. Runways: [id, lat, lon, ft, id, lat, lon, ft, width ft], both ends.

Usage: python3 tools/fetch_terrain.py --cifp FAACIFP18 [--cache /tmp/faa]
Downloads are cached; the generated subset is committed.
"""
import argparse, array, base64, json, math, os, re, struct, time, urllib.error, urllib.request, zlib
from concurrent.futures import ThreadPoolExecutor

CENTRE, RADIUS_NM = (40.87522472, -74.28135027), 100  # KCDW
NORTH, WEST, STEP, COLS, ROWS, UNIT = 42.55, -76.5, 0.0025, 1780, 1340, 5
WIDE = (44.4, -80, 0.02, 570, 336)  # and all the map data's ground (data-map.js), coarse, for the far ranges
FINE, TILE = 3, 600  # the shores: cells of 3 arc-seconds, tiles of a quarter of a degree
PART = (890, 670)  # the server's answers stay small in four parts
URL = ("https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage"
       "?bbox={}&bboxSR=4326&imageSR=4326&size={},{}&format=tiff&pixelType=F32"
       "&interpolation=RSP_BilinearInterpolation&f=image")


def fetch(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        print("cache", path)
        return path
    # USGS answers 502/504 for some boxes (antimeridian edge, ocean)
    # and is slow for others: retry with backoff, write atomically so
    # a partial download never poisons the cache.
    last = None
    for attempt in range(4):
        try:
            print("fetch", url)
            req = urllib.request.Request(
                url, headers={"User-Agent": "g1000-trainer-data/1.0"})
            with urllib.request.urlopen(req, timeout=180) as r:
                data = r.read()
            tmp = f"{path}.tmp{os.getpid()}-{attempt}"
            with open(tmp, "wb") as f:
                f.write(data)
            os.replace(tmp, path)
            return path
        except (urllib.error.URLError, TimeoutError, OSError) as e:
            last = e
            print(f"fetch failed ({e}), attempt {attempt + 1}/4: {url}")
            if attempt < 3:
                time.sleep(5 * (attempt + 1))
    raise last


def tiff(path):
    """Width, height and values of a tiled, uncompressed 32-bit float TIFF."""
    b = open(path, "rb").read()
    at, = struct.unpack("<I", b[4:8])
    tags = {}
    for i in range(struct.unpack("<H", b[at:at + 2])[0]):
        tag, kind, n, v = struct.unpack("<HHII", b[at + 2 + 12 * i:at + 14 + 12 * i])
        tags[tag] = (n, v & 0xFFFF if kind == 3 and n == 1 else v)
    if tags[259][1] != 1 or tags[258][1] != 32:
        raise SystemExit(f"{path}: not the TIFF asked for")
    w, h, t = tags[256][1], tags[257][1], tags[322][1]
    longs = lambda tag: struct.unpack(f"<{tags[tag][0]}I", b[tags[tag][1]:tags[tag][1] + 4 * tags[tag][0]])
    out, across = array.array("f", bytes(4 * w * h)), (w + t - 1) // t
    for i, (start, size) in enumerate(zip(longs(324), longs(325))):
        if not size:
            continue  # nothing but sea
        x, y = i % across * t, i // across * t
        tile, n = array.array("f", b[start:start + t * t * 4]), min(t, w - x)
        for r in range(min(t, h - y)):
            out[(y + r) * w + x:(y + r) * w + x + n] = tile[r * t:r * t + n]
    return w, h, out


def elevations(cache):
    grid = array.array("f", bytes(4 * COLS * ROWS))
    for r in range(ROWS // PART[1]):
        for c in range(COLS // PART[0]):
            w, n = WEST + c * PART[0] * STEP, NORTH - r * PART[1] * STEP
            box = f"{w:.4f},{n - PART[1] * STEP:.4f},{w + PART[0] * STEP:.4f},{n:.4f}"
            cols, rows, part = tiff(fetch(URL.format(box, *PART), os.path.join(cache, f"3dep-{r}{c}.tif")))
            for y in range(rows):
                to = (r * PART[1] + y) * COLS + c * PART[0]
                grid[to:to + cols] = array.array("f", (0 if v < -400 else v for v in part[y * cols:(y + 1) * cols]))
    return grid


def water(g):
    """Cells at sea level, and level ones: at least five of the eight around within
    3 cm. In groups of four or more, with the level cells at their edge."""
    around = (-1, 1, -COLS, COLS, -COLS - 1, -COLS + 1, COLS - 1, COLS + 1)
    flat = bytearray(COLS * ROWS)
    for y in range(1, ROWS - 1):
        for i in range(y * COLS + 1, (y + 1) * COLS - 1):
            v = g[i]
            flat[i] = v <= 0.15 or sum(abs(g[i + k] - v) < 0.03 for k in around) >= 5
    grown = bytearray(flat)
    for i, on in enumerate(flat):
        if on:
            for k in around:
                if abs(g[i + k] - g[i]) < 0.03:
                    grown[i + k] = 1
    seen = bytearray(COLS * ROWS)
    for i, on in enumerate(grown):
        if not on or seen[i]:
            continue
        group, todo = [], [i]
        seen[i] = 1
        while todo:
            j = todo.pop()
            group.append(j)
            for k in around[:4]:
                if 0 <= j + k < len(grown) and grown[j + k] and not seen[j + k]:
                    seen[j + k] = 1
                    todo.append(j + k)
        if len(group) < 4:
            for j in group:
                grown[j] = 0
    for x in range(COLS):  # the border, from its neighbor
        grown[x], grown[(ROWS - 1) * COLS + x] = grown[COLS + x], grown[(ROWS - 2) * COLS + x]
    for y in range(ROWS):
        grown[y * COLS], grown[(y + 1) * COLS - 1] = grown[y * COLS + 1], grown[(y + 1) * COLS - 2]
    return grown


def wide(cache):
    """The same source over WIDE; no water in it, the map's own shores do."""
    north, west, step, cols, rows = WIDE
    box = f"{west},{north - rows * step:.4f},{west + cols * step:.4f},{north}"
    _, _, g = tiff(fetch(URL.format(box, cols, rows), os.path.join(cache, f"3dep-wide-{cols}.tif")))
    g = [0 if v < -400 or v != v else v for v in g]
    return {"north": north, "west": west, "step": step, "cols": cols, "rows": rows, "unit": 20, "data": pack(g, [], cols, rows, 20)}


def shores(cache):
    """The outlines of the water, from cells a third as wide: sharp on the map, where the
    ground's colors are in blocks. In tiles, each with rings of sea and of lakes and rivers,
    to be filled even-odd. Two units a cell, from the north west; varints, deflated."""
    cols, rows, step = COLS * FINE, ROWS * FINE, STEP / FINE
    g = array.array("f", bytes(4 * cols * rows))
    for r in range(rows // PART[1]):
        for c in range(cols // PART[0]):
            w, n = WEST + c * PART[0] * step, NORTH - r * PART[1] * step
            box = f"{w:.6f},{n - PART[1] * step:.6f},{w + PART[0] * step:.6f},{n:.6f}"
            wide_, high, part = tiff(fetch(URL.format(box, *PART), os.path.join(cache, f"3dep3-{r}{c}.tif")))
            for y in range(high):
                to = (r * PART[1] + y) * cols + c * PART[0]
                g[to:to + wide_] = part[y * wide_:(y + 1) * wide_]
    # level cells, as in water()
    wet = bytearray(cols * rows)
    for y in range(1, rows - 1):
        a, b, c = (g[(y + k) * cols:(y + k + 1) * cols].tolist() for k in (-1, 0, 1))
        for i, (v, p, q, r, s, t, u, w, x) in enumerate(zip(b[1:], a, a[1:], a[2:], b, b[2:], c, c[1:], c[2:]), y * cols + 1):
            wet[i] = v <= 0.15 or (abs(q - v) < .03) + (abs(s - v) < .03) + (abs(t - v) < .03) + (abs(w - v) < .03) \
                + (abs(p - v) < .03) + (abs(r - v) < .03) + (abs(u - v) < .03) + (abs(x - v) < .03) >= 5
    # two surveys can level one bay at two tides: no land a cell or two wide where they meet
    was = bytes(wet)
    for i in range(2 * cols, cols * (rows - 2)):
        if not was[i] and g[i] <= 0.5 and any((was[i - k] or was[i - 2 * k]) and (was[i + k] or was[i + 2 * k]) for k in (1, cols)):
            wet[i] = 1
    # no water under 40 cells (0.08 square NM), and no island under 6
    for on, least in ((1, 40), (0, 6)):
        seen = bytearray(cols * rows)
        for i in range(cols + 1, cols * (rows - 1) - 1):
            if wet[i] != on or seen[i] or wet[i - 1] == on or wet[i - cols] == on:
                continue
            group, todo = [i], [i]
            seen[i] = 1
            while todo and len(group) < least:
                j = todo.pop()
                for k in (j - 1, j + 1, j - cols, j + cols):
                    if 0 <= k < len(wet) and wet[k] == on and not seen[k]:
                        seen[k] = 1
                        group.append(k)
                        todo.append(k)
            if len(group) < least:
                for j in group:
                    wet[j] = 1 - on
            else:  # all of it is large enough: mark the rest
                while todo:
                    j = todo.pop()
                    for k in (j - 1, j + 1, j - cols, j + cols):
                        if 0 <= k < len(wet) and wet[k] == on and not seen[k]:
                            seen[k] = 1
                            todo.append(k)
    for x in range(cols):  # dry at the edge, so that every ring closes
        wet[x] = wet[(rows - 1) * cols + x] = 0
    for y in range(rows):
        wet[y * cols] = wet[(y + 1) * cols - 1] = 0
    # Marching squares between cell centers, water on the left. Sides: 0 top, 1 right, 2 bottom, 3 left
    at = ((1, 0), (2, 1), (1, 2), (0, 1))
    turns = {1: ((3, 0),), 2: ((0, 1),), 3: ((3, 1),), 4: ((1, 2),), 6: ((0, 2),), 7: ((3, 2),), 8: ((2, 3),),
             9: ((2, 0),), 11: ((2, 1),), 12: ((1, 3),), 13: ((1, 0),), 14: ((0, 3),), 5: ((3, 0), (1, 2)), 10: ((0, 1), (2, 3))}
    after = {}
    for y in range(rows - 1):
        a, b = wet[y * cols:(y + 1) * cols], wet[(y + 1) * cols:(y + 2) * cols]
        if a == b and not any(a):
            continue
        for x, (p, q, r, s) in enumerate(zip(a, a[1:], b[1:], b)):
            if p + q + r + s in (1, 2, 3):
                for f, t in turns[p | q << 1 | r << 2 | s << 3]:
                    after[2 * x + 1 + at[f][0], 2 * y + 1 + at[f][1]] = (2 * x + 1 + at[t][0], 2 * y + 1 + at[t][1])
    tiles, points = {}, 0
    while after:
        first, nxt = after.popitem()
        ring = [first]
        while nxt != first:
            ring.append(nxt)
            nxt = after.pop(nxt)
        far = max(range(len(ring)), key=lambda i: abs(ring[i][0] - first[0]) + abs(ring[i][1] - first[1]))
        near_ = [min(max(int(v // 2) + k, 0), m - 1) for v, k, m in ((first[0], 0, cols), (first[1], 0, rows))]
        level = min((g[min(max(near_[1] + dy, 0), rows - 1) * cols + near_[0] + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1)
                     if 0 <= near_[0] + dx < cols), default=0)
        ring = simple(ring[:far + 1])[:-1] + simple(ring[far:] + [first])[:-1]
        if len(ring) < 3:
            continue
        xs, ys = [p[0] for p in ring], [p[1] for p in ring]
        for ty in range(min(ys) // TILE, max(ys) // TILE + 1):
            for tx in range(min(xs) // TILE, max(xs) // TILE + 1):
                cut = clip(ring, tx * TILE - 3, ty * TILE - 3, (tx + 1) * TILE + 3, (ty + 1) * TILE + 3)  # a little over, against seams
                if len(cut) > 2:
                    tiles.setdefault((ty, tx), ([], []))[level > 1.5].append(cut)
                    points += len(cut)
    out = bytearray()

    def put(n):
        while n > 127:
            out.append(n & 127 | 128)
            n >>= 7
        out.append(n)
    put(len(tiles))
    for (ty, tx), kinds in sorted(tiles.items()):
        put(ty)
        put(tx)
        for rings in kinds:
            put(len(rings))
            for ring in rings:
                put(len(ring))
                x0, y0 = tx * TILE, ty * TILE
                for x, y in ring:
                    for d in (x - x0, y - y0):
                        put(2 * d if d >= 0 else -2 * d - 1)
                    x0, y0 = x, y
    print("shores:", points, "points in", len(tiles), "tiles")
    return {"unit": step / 2, "tile": TILE, "data": base64.b64encode(zlib.compress(bytes(out), 9)).decode()}


def simple(p):
    """Douglas-Peucker, to 0.7 of a fine cell (200 ft)."""
    keep, todo = bytearray(len(p)), [(0, len(p) - 1)]
    keep[0] = keep[-1] = 1
    while todo:
        a, b = todo.pop()
        if b - a < 2:
            continue
        (x, y), (u, v) = p[a], p[b]
        dx, dy = u - x, v - y
        long = math.hypot(dx, dy)
        off, i = max((abs((q[0] - x) * dy - (q[1] - y) * dx) / long if long else math.hypot(q[0] - x, q[1] - y), k)
                     for k, q in enumerate(p[a + 1:b], a + 1))
        if off > 1.4:
            keep[i] = 1
            todo += [(a, i), (i, b)]
    return [q for q, k in zip(p, keep) if k]


def clip(ring, x0, y0, x1, y1):
    """Sutherland-Hodgman, to a box of whole units."""
    for axis, side, low in ((0, x0, 1), (0, x1, 0), (1, y0, 1), (1, y1, 0)):
        out = []
        for i, b in enumerate(ring):
            a = ring[i - 1]
            ina, inb = (a[axis] >= side, b[axis] >= side) if low else (a[axis] <= side, b[axis] <= side)
            if ina != inb:
                o = round(a[1 - axis] + (b[1 - axis] - a[1 - axis]) * (side - a[axis]) / (b[axis] - a[axis]))
                out.append((side, o) if axis == 0 else (o, side))
            if inb:
                out.append(b)
        ring = out
        if not ring:
            break
    return ring


def pack(g, wet, COLS=COLS, ROWS=ROWS, UNIT=UNIT):
    z, out, most = [round(v * 3.28084 / UNIT) for v in g], array.array("b"), 0
    for y in range(ROWS):
        for x in range(COLS):
            i = y * COLS + x
            left, up = z[i - 1] if x else 0, z[i - COLS] if y else 0
            guess = left + up - z[i - COLS - 1] if x and y else left or up
            d = max(-127, min(127, z[i] - guess))  # a few cliffs are steeper: rounded off
            most = max(most, abs(z[i] - guess - d))
            z[i] = guess + d
            out.append(d)
    print("steepest cliffs rounded by", most * UNIT, "ft at most")
    bits = bytearray((COLS * ROWS + 7) // 8)
    for i, on in enumerate(wet):
        if on:
            bits[i >> 3] |= 1 << (i & 7)
    return base64.b64encode(zlib.compress(out.tobytes() + bytes(bits), 9)).decode()


def latlon(s):
    m = re.match(r"([NS])(\d\d)(\d\d)(\d{4})([EW])(\d{3})(\d\d)(\d{4})", s)
    at = lambda d, mi, sec: int(d) + int(mi) / 60 + int(sec) / 360000
    return (at(*m.groups()[1:4]) * (1 if m[1] == "N" else -1), at(*m.groups()[5:]) * (1 if m[5] == "E" else -1)) if m else None


def near(lat, lon):
    la1, lo1, la2, lo2 = map(math.radians, (*CENTRE, lat, lon))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * 3440 * math.asin(math.sqrt(h)) <= RADIUS_NM


def elevations_box(cache, north, west, step, cols, rows):
    """elevations() for an arbitrary box (US tiles), 400-cell parts."""
    grid = array.array("f", bytes(4 * cols * rows))
    part = 400
    for r0 in range(0, rows, part):
        for c0 in range(0, cols, part):
            w, n = west + c0 * step, north - r0 * step
            cw, ch = min(part, cols - c0), min(part, rows - r0)
            box = f"{w:.4f},{n - ch * step:.4f},{w + cw * step:.4f},{n:.4f}"
            name = f"3dep-t-{north:g}-{west:g}-{r0}-{c0}.tif"
            got_w, got_h, vals = tiff(fetch(URL.format(box, cw, ch),
                                            os.path.join(cache, name)))
            for y in range(min(ch, got_h)):
                to = (r0 + y) * cols + c0
                grid[to:to + min(cw, got_w)] = array.array(
                    "f", (0 if v < -400 or v != v else v
                          for v in vals[y * got_w:(y + 1) * got_w][:cw]))
    return grid


def terrain_tile(cache, cifp, west, south, out_dir):
    """One 2-degree tile: <west>_<south>.bin (Int16LE ft + wet bytes)
    and .json meta, the setTerrain shape (docs/us-data.md). No shores:
    the map tiles draw the coast; SVT/topo use h+wet."""
    global COLS, ROWS
    step, cols, rows = STEP, int(2 / STEP), int(2 / STEP)
    north = south + 2
    g = elevations_box(cache, north, west, step, cols, rows)
    COLS, ROWS = cols, rows  # water() reads the module grid size
    wet = water(g)
    rwy = {}
    if cifp:
        for apt, ends in runways(cifp, box=(west, south, west + 2, north)).items():
            rwy[apt] = ends
    h = array.array("h", (max(-32768, min(32767, round(v * 3.28084))) for v in g))
    if struct.pack("<h", 1) != struct.pack("=h", 1):
        h.byteswap()
    os.makedirs(out_dir, exist_ok=True)
    stem = os.path.join(out_dir, f"{west}_{south}")
    with open(stem + ".bin", "wb") as f:
        f.write(h.tobytes())
        f.write(bytes(255 if w else 0 for w in wet))
    meta = {"north": north, "south": south, "west": west, "step": step, "cols": cols,
            "rows": rows, "runways": rwy, "region": "UNITED STATES",
            "source": "USGS 3DEP, FAA CIFP (public domain)"}
    with open(stem + ".json", "w") as f:
        json.dump(meta, f, separators=(",", ":"))
    print(stem, "wet", sum(wet), "runways", sum(map(len, rwy.values())))


_RUNWAY_ENDS = {}
def runway_ends(path):
    if path not in _RUNWAY_ENDS:
        _RUNWAY_ENDS[path] = _parse_runway_ends(path)
    return _RUNWAY_ENDS[path]

def _parse_runway_ends(path):
    ends = {}
    for x in open(path, encoding="latin-1"):
        if x[:6] == "SUSAP " and x[12] == "G" and x[21] in "01" and x[15:17].isdigit() and latlon(x[32:51]):
            at = latlon(x[32:51])
            ends.setdefault(x[6:10].strip(), {})[x[15:18].strip()] = (*at, int(x[66:71]), int(x[77:80]))
    return ends

def runways(path, box=None):
    """Both ends of each runway [ARINC 424-18 4.1.10], paired by their numbers."""
    out = {}
    for apt, r in sorted(runway_ends(path).items()):
        for a in sorted(r):
            n = int(a[:2])
            b = f"{(n + 17) % 36 + 1:02}" + {"L": "R", "R": "L"}.get(a[2:], a[2:])
            if n <= 18 and b in r:
                p, q = r[a], r[b]
                if box and not (box[0] <= p[1] < box[2] and box[1] <= p[0] < box[3]):
                    continue
                if not box and not near(p[0], p[1]):
                    continue
                out.setdefault(apt, []).append([a, round(p[0], 6), round(p[1], 6), p[2], b, round(q[0], 6), round(q[1], 6), q[2], p[3]])
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--cifp")
    ap.add_argument("--cache", default="/tmp/faa")
    ap.add_argument("--tiles", help="file of 'west south' lines: US terrain tiles")
    ap.add_argument("--out-dir", help="tile output dir (with --tiles)")
    a = ap.parse_args()
    os.makedirs(a.cache, exist_ok=True)
    if a.tiles:
        if not a.out_dir: raise SystemExit("--tiles needs --out-dir")
        todo = []
        for line in open(a.tiles):
            if not line.strip(): continue
            west, south = (int(v) for v in line.split())
            west = (west + 180) % 360 - 180  # neighbour of -180 is 178
            if (west, south) not in todo:
                todo.append((west, south))
        todo = [t for t in todo if not os.path.exists(
            os.path.join(a.out_dir, f"{t[0]}_{t[1]}.bin"))]
        print(f"terrain tiles to fetch: {len(todo)}")
        # water() reads the module grid size; every tile is 800x800.
        COLS = ROWS = int(2 / STEP)
        skipped = []
        def one(t):
            try:
                terrain_tile(a.cache, a.cifp, t[0], t[1], a.out_dir)
            except Exception as e:  # USGS edge/ocean boxes 502/504
                print(f"::warning::terrain tile {t[0]}_{t[1]} skipped: {e}")
                skipped.append(t)
        with ThreadPoolExecutor(max_workers=6) as pool:
            list(pool.map(one, todo))
        print(f"terrain tiles skipped: {len(skipped)}/{len(todo)} {skipped[:20]}")
        if todo and len(skipped) > max(20, len(todo) // 10):
            raise SystemExit(
                f"too many terrain tiles skipped ({len(skipped)}/{len(todo)}); "
                "refusing to publish a terrain tree with holes that big")
        raise SystemExit(0)
    if not a.cifp: raise SystemExit("--cifp required for the bundled grid")
    g = elevations(a.cache)
    wet, rwy = water(g), runways(a.cifp)
    d = {"source": "USGS 3DEP, FAA CIFP (public domain)", "north": NORTH, "west": WEST, "step": STEP,
         "cols": COLS, "rows": ROWS, "unit": UNIT, "runways": rwy, "data": pack(g, wet), "wide": wide(a.cache), "shores": shores(a.cache)}
    out = os.path.join(os.path.dirname(__file__), "..", "app", "data-terrain.js")
    with open(out, "w") as f:
        f.write("// Generated by tools/fetch_terrain.py. USGS 3DEP elevations, 9 arc-second cells, and FAA runway ends,\n"
                "// 100 NM around KCDW; 1.2 NM cells over the rest of the map. Public domain. Training only, NOT for navigation.\n"
                "const TERRAIN=" + json.dumps(d, separators=(",", ":")) + ";\n")
    print(os.path.getsize(out), "bytes,", sum(wet), "water cells,", sum(map(len, rwy.values())), "runways at", len(rwy), "airports")
