#!/usr/bin/env python3
"""Tile builder checks on made-up data: python3 tools/test_tiles.py"""
import gzip, hashlib, json, os, struct, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_tiles as bt

M = "\u2060"  # word joiner, the duplicate-id mark
nav = {
    "points": [
        {"id": "KAAA", "lat": 39.5, "lon": -104.8, "kind": "APT", "name": "A", "city": "TOWN CO", "freq": "118.3", "elev": 5000, "var": "8E"},
        {"id": "AB", "lat": 39.6, "lon": -104.7, "kind": "NDB", "freq": 350},
        {"id": "AB" + M, "lat": 30.0, "lon": -90.0, "kind": "NDB", "freq": 350},
        {"id": "FIXAA", "lat": 39.7, "lon": -104.8, "kind": "FIX", "freq": None},
        {"id": "ALEUT", "lat": 52.0, "lon": 179.5, "kind": "FIX"},  # wraps to -180.5
    ],
    "procedures": {"KAAA": {"APR": [{"name": "RNAV RWY 18", "legs": ["FIXAA", "KAAA"], "missed": [], "cifp": "R18"}],
                            "ARR": [], "DEP": []}},
    "airways": [{"id": "V1", "cls": "L", "f": ["FIXAA", "AB"], "p": [-104.8, 39.7, -90.0, 30.0]}],
    "mora": {"lat": 38, "lon": -106, "rows": [[100, 110], [120, None]]},
    "localizers": [{"apt": "KAAA", "rwy": "18", "freq": 110.3, "lat": 39.49, "lon": -104.8, "t": 180, "w": 5, "thr": [39.51, -104.8, 5000], "gs": [3, 50]}],
}
map_data = {"geo": {"land": [[-105, 39, -104, 39, -104, 40, -105, 40, -105, 39]],
                    "cities": [{"n": "Town", "pop": 50000, "lat": 39.6, "lon": -104.9}]},
            "airspace": [{"id": "KAAA", "name": "A", "cls": "D",
                          "areas": [{"f": 0, "c": 8000, "r": [-105, 39.4, -104.6, 39.4, -104.6, 39.6, -105, 39.6]}]}]}
obstacles = [395100, -1048000, 300, 5300, 1, 396000, -1047000, 200, 5200, 0]

def read_gz(path):
    return json.loads(gzip.decompress(open(path, "rb").read()))

with tempfile.TemporaryDirectory() as td:
    tdir = os.path.join(td, "terrain"); os.makedirs(tdir)
    meta = {"north": 40, "west": -106, "step": 0.0025, "cols": 4, "rows": 3,
            "runways": {"KAAA": [["18", 39.51, -104.8, 5000, "36", 39.49, -104.8, 5000, 100]]},
            "region": "UNITED STATES"}
    json.dump(meta, open(os.path.join(tdir, "-106_38.json"), "w"))
    open(os.path.join(tdir, "-106_38.bin"), "wb").write(
        struct.pack("<12h", *range(5000, 5012)) + bytes([0, 255] * 6))
    out = os.path.join(td, "out")
    manifest = bt.build(nav, map_data, obstacles, tdir, None, out, "2026-12-24")
    assert manifest["cycle"] == "2026-12-24" and manifest["counts"]["points"] == 5
    # every manifest hash is the file's
    for rel, info in manifest["files"].items():
        data = open(os.path.join(out, rel), "rb").read()
        assert hashlib.sha256(data).hexdigest() == info["sha256"], rel
        assert len(data) == info["bytes"], rel
    tile = read_gz(os.path.join(out, "nav/-106_38.json.gz"))
    assert [p["id"] for p in tile["points"]] == ["KAAA", "AB", "FIXAA"], tile["points"]
    assert tile["localizers"][0]["apt"] == "KAAA"
    assert tile["obstacles"][3] == 5200, "lowest top first"
    assert tile["mora"] == {"lat": 38, "lon": -106, "rows": [[100, 110], [120, None]]}
    assert tile["map"]["geo"]["cities"][0]["n"] == "Town"
    assert tile["map"]["airspace"][0]["id"] == "KAAA"
    assert tile["airways"][0]["id"] == "V1"
    far = read_gz(os.path.join(out, "nav/-90_30.json.gz"))
    assert far["points"][0]["id"] == "AB" + M and far["airways"], "duplicate id + airway reach"
    aleut = read_gz(os.path.join(out, "nav/178_52.json.gz"))
    assert aleut["points"][0]["id"] == "ALEUT", "antimeridian wrap tile"
    proc = read_gz(os.path.join(out, "proc/KAAA.json.gz"))
    assert proc["procedures"]["APR"][0]["legs"] == ["FIXAA", "KAAA"]
    index = read_gz(os.path.join(out, "index.json.gz"))
    assert index["procedures"] == ["KAAA"] and len(index["points"]) == 5
    assert index["points"][0]["var"] == "8E"
    raw = gzip.decompress(open(os.path.join(out, "terrain/-106_38.bin.gz"), "rb").read())
    head, body = raw.split(b"\n", 1)
    assert json.loads(head)["cols"] == 4 and len(body) == 36
    assert struct.unpack("<12h", body[:24])[0] == 5000 and body[25] == 255
    # deterministic rebuild
    out2 = os.path.join(td, "out2")
    m2 = bt.build(nav, map_data, obstacles, tdir, None, out2, "2026-12-24")
    assert m2["files"] == manifest["files"], "byte-identical rebuild"
    # duplicate ids refused
    bad = dict(nav, points=nav["points"] + [dict(nav["points"][1])])
    try:
        bt.build(bad, None, None, None, None, os.path.join(td, "bad"), "x")
        raise SystemExit("duplicate ids not refused")
    except SystemExit as e:
        assert "duplicate" in str(e)
# Clipping: a continent-sized ring and a diagonal airway must not be
# duplicated whole into every tile in their bbox (first live build:
# 3988 nav tiles, 660 MB before terrain).
nav2 = {"points": [{"id": "P1", "lat": 39.5, "lon": -104.8, "kind": "FIX"},
                   {"id": "P2", "lat": 41.5, "lon": -102.8, "kind": "FIX"}],
        "procedures": {},
        "airways": [{"id": "V9", "p": [-104.8, 39.5, -102.8, 41.5]}]}
map2 = {"geo": {"land": [[-120, 30, -90, 30, -90, 50, -120, 50]],
                "rivers": [{"n": "R", "r": 1,
                            "p": [-120, 39.5, -90, 39.5]}]},
        "airspace": []}
with tempfile.TemporaryDirectory() as td:
    out = os.path.join(td, "out")
    m = bt.build(nav2, map2, None, None, None, out, "2026-12-24")
    # airway crosses only the diagonal tiles, not the bbox corners
    assert m["counts"]["navTiles"] == 2, m["counts"]
    tile = read_gz(os.path.join(out, "nav/-106_38.json.gz"))
    ring = tile["map"]["geo"]["land"][0]
    xs, ys = ring[0::2], ring[1::2]
    assert min(xs) >= -106.06 and max(xs) <= -103.94, (min(xs), max(xs))
    assert min(ys) >= 37.94 and max(ys) <= 40.06, (min(ys), max(ys))
    river = tile["map"]["geo"]["rivers"][0]["p"]
    assert min(river[0::2]) >= -106.06 and max(river[0::2]) <= -103.94
print("ALL PASS (tiles)")
