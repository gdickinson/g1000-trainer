#!/usr/bin/env python3
"""Fetch FAA public data and generate app/data-faa.js (KCDW-region subset).

Sources (US Government works, public domain; no login):
  CIFP  https://aeronav.faa.gov/Upload_313-d/cifp/CIFP_<YYMMDD>.zip
        ARINC 424-18: airports/runways/terminal+enroute fixes/navaids,
        SID (PD) / STAR (PE) / approach (PF) legs, transitions, missed.
  NASR  https://nfdc.faa.gov/webContent/28DaySub/extra/<DD_Mon_YYYY>_<APT|NAV|FIX|FRQ|ILS>_CSV.zip
        Airport names/elev/towered, runway lengths, tower/CTAF freq,
        navaid freq, ILS localizer freq.
  d-TPP https://nfdc.faa.gov/webContent/dtpp/current.xml
        Terminal procedure chart index: real procedure names + chart PDFs.
        (aeronav mirror: https://aeronav.faa.gov/d-tpp/<YYMM>/d-TPP_Metafile.xml)

Usage: python3 tools/fetch_faa_data.py [--cycle 2026-11-26] [--cache /tmp/faa]
Downloads are cached; generated subset is committed as app/data-faa.js.
Training only, NOT for navigation. Data expires at cycle end.
"""
import argparse, csv, io, json, math, os, re, sys, urllib.request, zipfile
import xml.etree.ElementTree as ET
from collections import defaultdict

CENTRE = (40.87522472, -74.28135027)  # KCDW
APT_NM, PROC_NM, FIX_NM = 100, 80, 150

def dist_nm(lat, lon):
    la1, lo1 = map(math.radians, CENTRE); la2, lo2 = map(math.radians, (lat, lon))
    h = math.sin((la2-la1)/2)**2 + math.cos(la1)*math.cos(la2)*math.sin((lo2-lo1)/2)**2
    return 2*3440*math.asin(math.sqrt(h))

def fetch(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        print("cache", path); return path
    print("fetch", url)
    req = urllib.request.Request(url, headers={"User-Agent": "g1000-trainer-data/1.0"})
    with urllib.request.urlopen(req, timeout=180) as r, open(path, "wb") as f:
        f.write(r.read())
    print(" ", os.path.getsize(path), "bytes"); return path

def latlon(s):
    m = re.match(r"([NS])(\d\d)(\d\d)(\d\d)(\d\d)([EW])(\d\d\d)(\d\d)(\d\d)(\d\d)", s or "")
    if not m: return None
    g = m.groups()
    lat = int(g[1]) + int(g[2])/60 + (int(g[3]) + int(g[4])/100)/3600
    lon = int(g[6]) + int(g[7])/60 + (int(g[8]) + int(g[9])/100)/3600
    return (lat if g[0] == "N" else -lat, -lon if g[5] == "W" else lon)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--cycle", default="2026-11-26")
    ap.add_argument("--cache", default="/tmp/faa"); a = ap.parse_args()
    y, m, d = a.cycle.split("-"); mon = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][int(m)-1]
    os.makedirs(a.cache, exist_ok=True)
    cifp_zip = fetch(f"https://aeronav.faa.gov/Upload_313-d/cifp/CIFP_{y[2:]}{m}{d}.zip",
                     f"{a.cache}/CIFP_{y[2:]}{m}{d}.zip")
    nasr = {}
    for k in ("APT", "NAV", "FIX", "FRQ", "ILS"):
        nasr[k] = fetch(f"https://nfdc.faa.gov/webContent/28DaySub/extra/{d}_{mon}_{y}_{k}_CSV.zip",
                        f"{a.cache}/{d}_{mon}_{y}_{k}_CSV.zip")
    tpp = fetch("https://nfdc.faa.gov/webContent/dtpp/current.xml", f"{a.cache}/dtpp_current.xml")

    def rows(zpath, member):
        with zipfile.ZipFile(zpath) as z:
            with z.open(member) as f:
                yield from csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig", errors="replace"))

    # --- NASR airports / runways / freq ---
    airports = {}
    for r in rows(nasr["APT"], "APT_BASE.csv"):
        if r["SITE_TYPE_CODE"] != "A" or r["ARPT_STATUS"] != "O": continue
        try: lat, lon = float(r["LAT_DECIMAL"]), float(r["LONG_DECIMAL"])
        except ValueError: continue
        if dist_nm(lat, lon) > APT_NM: continue
        aid = r["ICAO_ID"].strip() or r["ARPT_ID"].strip()
        airports[aid] = {"id": aid, "lid": r["ARPT_ID"].strip(), "name": r["ARPT_NAME"].title(),
                         "lat": round(lat, 6), "lon": round(lon, 6), "kind": "APT",
                         "freq": None, "towered": r["TWR_TYPE_CODE"].strip() == "ATCT",
                         "elev": round(float(r["ELEV"] or 0)), "rwy": None, "_site": r["SITE_NO"], "_pu": r["FACILITY_USE_CODE"].strip()=="PU",
                         **({"svc": 1} if r["FUEL_TYPES"].strip() else {}),
                         **({"rstr": 1} if r["FACILITY_USE_CODE"].strip() != "PU" else {})}
    best_rwy = {}
    for r in rows(nasr["APT"], "APT_RWY.csv"):
        aid = next((k for k, v in airports.items() if v["_site"] == r["SITE_NO"]), None)
        if not aid: continue
        ln = int(float(r["RWY_LEN"] or 0))
        if ln > best_rwy.get(aid, (0,))[0]:
            best_rwy[aid] = (ln, r["RWY_ID"].strip(), r["SURFACE_TYPE_CODE"].strip())
    # true alignment of longest runway (for symbol orientation)
    rwy_true = {}
    for r in rows(nasr["APT"], "APT_RWY_END.csv"):
        aid = next((k for k, v in airports.items() if v["_site"] == r["SITE_NO"]), None)
        if not aid or not r["TRUE_ALIGNMENT"].strip(): continue
        if aid in best_rwy and r["RWY_ID"].strip() == best_rwy[aid][1] and aid not in rwy_true:
            rwy_true[aid] = int(float(r["TRUE_ALIGNMENT"]))
    HARD = ("ASPH", "CONC")
    for aid, (ln, rid, surf) in best_rwy.items():
        airports[aid]["rwy"] = f"{rid} {ln}FT"
        if not surf.startswith(HARD): airports[aid]["soft"] = 1
        if aid in rwy_true: airports[aid]["rwyTrue"] = rwy_true[aid]
    for r in rows(nasr["FRQ"], "FRQ.csv"):
        for aid, v in airports.items():
            if r["SERVICED_FACILITY"].strip() == v["lid"] and r["FREQ_USE"].strip() in ("LCL/P", "CTAF") and not v["freq"]:
                v["freq"] = r["FREQ"].strip()
    ils_freq = {}
    for r in rows(nasr["ILS"], "ILS_BASE.csv"):
        aid = "K" + r["ARPT_ID"].strip() if len(r["ARPT_ID"].strip()) == 3 else r["ARPT_ID"].strip()
        if aid in airports and r["LOC_FREQ"]:
            ils_freq[(aid, r["RWY_END_ID"].strip())] = f"{float(r['LOC_FREQ']):.2f}"

    # --- NASR navaids / fixes ---
    points, nav_all = {}, {}
    for r in rows(nasr["NAV"], "NAV_BASE.csv"):
        try: lat, lon = float(r["LAT_DECIMAL"]), float(r["LONG_DECIMAL"])
        except ValueError: continue
        if not r["NAV_STATUS"].strip().startswith("OPERATIONAL"): continue
        typ = r["NAV_TYPE"].strip()
        kind = "NDB" if "NDB" in typ else "VOR" if any(x in typ for x in ("VOR", "TACAN", "DME")) else None
        if not kind or not r["FREQ"]: continue
        nid = r["NAV_ID"].strip()
        sub = ("VORTAC" if "VORTAC" in typ else "VOR/DME" if "VOR/DME" in typ
               else "TACAN" if "TACAN" in typ else "DME" if typ == "DME"
               else "VOR" if "VOR" in typ else None)
        nav_all[nid] = {"id": nid, "name": (r["NAME"].title() + " " + typ.title()).strip(),
                       "lat": round(lat, 6), "lon": round(lon, 6), "kind": kind,
                       "freq": float(r["FREQ"]), "extra": 1,
                       **({"sub": sub} if sub else {})}
        if dist_nm(lat, lon) > FIX_NM: continue
        points[nid] = dict(nav_all[nid])
    fix_names = {}
    for r in rows(nasr["FIX"], "FIX_BASE.csv"):
        try: lat, lon = float(r["LAT_DECIMAL"]), float(r["LONG_DECIMAL"])
        except ValueError: continue
        if dist_nm(lat, lon) > 60: continue
        fid = r["FIX_ID"].strip()
        if len(fid) == 5 and fid.isalpha():
            fix_names[fid] = (round(lat, 6), round(lon, 6))

    # --- CIFP: terminal fixes, procedures ---
    with zipfile.ZipFile(cifp_zip) as z:
        cifp = z.read("FAACIFP18").decode("ascii", "replace").splitlines()
    proc_airports = {k for k, v in airports.items() if dist_nm(v["lat"], v["lon"]) <= PROC_NM}
    term_fix, enr_fix, proc_legs = {}, {}, defaultdict(list)
    for l in cifp:
        if len(l) < 40 or l[0] != "S": continue
        if l[4] == "P" and l[12] == "C":  # terminal waypoint
            apt, fid = l[6:10].strip(), l[13:18].strip()
            ll = latlon(l[32:51].strip())
            if ll and len(fid) == 5:
                term_fix[fid] = (round(ll[0], 6), round(ll[1], 6))
        elif l[4:6] == "EA":
            fid = l[13:18].strip(); ll = latlon(l[32:51].strip())
            if ll and len(fid) == 5:
                enr_fix[fid] = (round(ll[0], 6), round(ll[1], 6))
        elif l[4] == "P" and l[12] in "DEF":
            apt = l[6:10].strip()
            if apt not in proc_airports: continue
            proc_legs[(apt, l[12], l[13:19].strip(), l[19], l[20:25].strip())].append(l)

    # --- d-TPP real names ---
    tpp_names = defaultdict(list)
    root = ET.parse(tpp).getroot()
    for ap_el in root.iter("airport_name"):
        icao = ap_el.attrib.get("icao_ident", "")
        if icao not in proc_airports: continue
        for rec in ap_el.iter("record"):
            d = {c.tag: (c.text or "").strip() for c in rec}
            if d.get("chart_code") in ("IAP", "STR", "DP") and "CONT" not in d.get("chart_name", ""):
                tpp_names[icao].append(d)

    TYPE = {"I": "ILS", "L": "LOC", "R": "RNAV (GPS)", "H": "RNAV (RNP)", "V": "VOR", "N": "NDB",
            "D": "VOR/DME", "B": "LOC BC", "X": "LDA", "Q": "NDB/DME", "P": "GPS", "S": "VOR/DME RNAV"}
    def apr_name(apt, pid):
        # match d-TPP chart by runway + type letter
        m = re.match(r"([A-Z])(\d\d)([A-Z]?)(?:-([A-Z]))?$", pid)
        if not m: return pid
        typ, rwy, suf, var = m.groups(); rwy = rwy.lstrip("0") or "0"
        for d in tpp_names.get(apt, []):
            cn = d["chart_name"]
            if d["chart_code"] != "IAP": continue
            if re.search(rf"RWY 0?{rwy}{suf}\b", cn) and (
                (typ == "R" and "RNAV (GPS)" in cn) or (typ == "H" and "RNP" in cn) or
                (typ == "I" and cn.startswith("ILS")) or (typ == "L" and "LOC" in cn and "ILS" not in cn) or
                (typ == "V" and cn.startswith("VOR")) or (typ == "N" and cn.startswith("NDB"))):
                if var and f" {var} " not in cn and not cn.rstrip().endswith(" " + var): continue
                return cn
        return f"{TYPE.get(typ, typ)} RWY {rwy}{suf}" + (f" {var}" if var else "")

    def leg_fix(l):
        fid = l[29:34].strip(); sec = l[35:37]
        if fid.startswith("RW"): return None  # runway threshold -> airport
        return fid or None

    procdb, referenced = {}, set()
    for apt in sorted(proc_airports):
        entry = {"APR": [], "ARR": [], "DEP": []}
        # approaches: route type R/L/etc = final, A = transition, M = missed (in final seq)
        by_pid = defaultdict(lambda: {"trans": {}, "final": [], "missed": []})
        for (a2, sub, pid, rt, trans), legs in proc_legs.items():
            if a2 != apt or sub != "F": continue
            legs = sorted([x for x in legs if x[38] in '01 '], key=lambda x: x[26:29])  # drop continuation records
            fixes = [leg_fix(x) for x in legs]
            if rt == "A":
                by_pid[pid]["trans"][trans] = [f for i,f in enumerate(fixes) if f and (i==0 or f!=fixes[i-1])]
            else:
                # final + missed: waypoint desc col 40 'M' = missed approach point onward
                seq, missed, in_missed = [], [], False
                for x, f in zip(legs, fixes):
                    raw = x[29:34].strip()
                    if raw.startswith("RW"): in_missed = True; continue  # MAP at threshold
                    if in_missed:
                        if f and (not missed or missed[-1] != f): missed.append(f)
                    elif f and (not seq or seq[-1] != f): seq.append(f)
                by_pid[pid]["final"], by_pid[pid]["missed"] = seq, missed
        for pid, p in sorted(by_pid.items()):
            if not p["final"]: continue
            m = re.match(r"[A-Z](\d\d)([A-Z]?)", pid); rwy = (m.group(1).lstrip("0") + m.group(2)) if m else ""
            legs = p["final"] + [apt]
            trans = sorted(p["trans"].keys())
            # transition legs prepended by app only if trans fix not in legs;
            # store full transition sequence in transLegs for fidelity
            entry["APR"].append({"name": apr_name(apt, pid), "legs": legs,
                "trans": trans + ["VECTORS"], "transLegs": p["trans"], "rwy": rwy,
                "freq": ils_freq.get((apt, rwy)), "missed": p["missed"], "cifp": pid})
            referenced.update(legs); referenced.update(p["missed"])
            for v in p["trans"].values(): referenced.update(v)
        # SID/STAR: route types: 1/4 transition, 2/3/5/6 common/runway
        for sub, kind in (("D", "DEP"), ("E", "ARR")):
            by_pid = defaultdict(lambda: {"trans": {}, "common": []})
            for (a2, s2, pid, rt, trans), legs in proc_legs.items():
                if a2 != apt or s2 != sub: continue
                legs = sorted([x for x in legs if x[38] in '01 '], key=lambda x: x[26:29])
                fixes = [f for f in (leg_fix(x) for x in legs) if f]
                if rt in "14" and trans not in ("ALL", ""):
                    by_pid[pid]["trans"][trans] = fixes
                elif fixes and len(fixes) > len(by_pid[pid]["common"]):
                    by_pid[pid]["common"] = fixes
            for pid, p in sorted(by_pid.items()):
                if not p["common"]: continue
                name = pid
                for d in tpp_names.get(apt, []):
                    if d.get("faanfd18", "").endswith("." + pid) or d.get("faanfd18", "").startswith(pid + "."):
                        name = d["chart_name"]; break
                legs = ([apt] + p["common"]) if kind == "DEP" else (p["common"] + [apt])
                legs = [x for i, x in enumerate(legs) if i == 0 or x != legs[i-1]]
                entry[kind].append({"name": name, "legs": legs,
                    "trans": sorted(p["trans"].keys()), "transLegs": p["trans"],
                    "rwy": "", "cifp": pid})
                referenced.update(legs)
                for v in p["trans"].values(): referenced.update(v)
        if any(entry.values()): procdb[apt] = entry

    # --- assemble points: core first (KCDW area), then rest by distance ---
    for fid in referenced:
        if fid in nav_all and fid not in points and fid not in airports:
            points[fid] = nav_all[fid]
    for fid in referenced | set(fix_names) | {k for k,v in enr_fix.items() if dist_nm(*v) <= 60}:
        if fid in points or fid in airports: continue
        ll = term_fix.get(fid) or enr_fix.get(fid) or fix_names.get(fid)
        if ll:
            points[fid] = {"id": fid, "name": fid + " fix", "lat": ll[0], "lon": ll[1],
                           "kind": "FIX", "freq": None, "extra": 1}
    airports = {k: v for k, v in airports.items() if v.pop("_pu", True) or v["towered"]
                or k in procdb or (v.get("rwy") and int(re.search(r"(\d+)FT", v["rwy"]).group(1)) >= 2500)}
    core = ["KCDW", "KTEB", "KHPN", "KMMU", "KEWR", "KJFK", "KLGA"]
    allpts = list(airports.values()) + list(points.values())
    for v in allpts:
        v.pop("_site", None); v.pop("lid", None)
        if v["id"] not in core: v.setdefault("extra", 1)
        if v["kind"] == "APT" and not v.get("freq"): v["freq"] = "122.8"
        if v["kind"] == "APT" and not v.get("rwy"): v["rwy"] = "01/19 2000FT"
    allpts.sort(key=lambda v: (core.index(v["id"]) if v["id"] in core else 99,
                               dist_nm(v["lat"], v["lon"])))
    # dedupe by id alone, APT > VOR > FIX > NDB
    prio = {"APT": 0, "VOR": 1, "FIX": 2, "NDB": 3}; seen, wpts = {}, []
    for v in sorted(allpts, key=lambda v: prio[v["kind"]]):
        if v["id"] not in seen: seen[v["id"]] = v
    wpts = [seen[v["id"]] for v in allpts if seen[v["id"]] is v]
    # order procdb: KCDW, KTEB first (app defaults), then by distance
    procdb = {k: procdb[k] for k in sorted(procdb, key=lambda k: (
        core.index(k) if k in core else 99, dist_nm(airports[k]["lat"], airports[k]["lon"])))}
    # --- CIFP ER airway records (public domain) ---
    # Fix coords keyed (ident, region): EA enroute wpt, D VOR, DB NDB.
    _coords = {}
    for l in cifp:
        if len(l) < 51 or l[0] != "S": continue
        if l[4:6] == "EA": key = (l[13:18].strip(), l[19:21].strip())
        elif l[4:6] == "D ": key = (l[13:17].strip(), l[19:21].strip())
        elif l[4:6] == "DB": key = (l[13:18].strip(), l[19:21].strip())
        else: continue
        ll = latlon(l[32:51].strip())
        if ll and key[0]: _coords.setdefault(key, ll)
    _routes = {}
    for l in cifp:
        if l[4:6] != "ER": continue
        _routes.setdefault(l[13:18].strip(), []).append(
            (int(l[25:29]), l[29:34].strip(), l[34:36].strip()))
    airways = []
    _bbox = (-80.0, 37.7, -68.6, 44.4)
    for rid, pts in _routes.items():
        seg = [(fid, _coords[(fid, reg)]) for _, fid, reg in sorted(pts)
               if (fid, reg) in _coords]
        run = []
        for fid, (lat, lon) in seg:
            if _bbox[0] <= lon <= _bbox[2] and _bbox[1] <= lat <= _bbox[3]:
                run.append((fid, [round(lon, 4), round(lat, 4)]))
            elif run:
                if (_bbox[0]-3 <= lon <= _bbox[2]+3
                        and _bbox[1]-3 <= lat <= _bbox[3]+3):
                    run.append((fid, [round(lon, 4), round(lat, 4)]))
                if len(run) > 1:
                    airways.append({"id": rid,
                                    "cls": "H" if rid[0] in "JQ" else "L",
                                    "f": [f for f, _ in run],
                                    "p": [c for _, pt in run for c in pt]})
                run = []
        if len(run) > 1:
            airways.append({"id": rid, "cls": "H" if rid[0] in "JQ" else "L",
                            "f": [f for f, _ in run],
                            "p": [c for _, pt in run for c in pt]})

    # validate legs resolve
    ids = {v["id"] for v in wpts}; bad = []
    for apt, e in procdb.items():
        for kind in e.values():
            for p in kind:
                for f in p["legs"] + p.get("missed", []) + [x for v in p["transLegs"].values() for x in v]:
                    if f not in ids: bad.append((apt, p["name"], f))
    meta = {"cycle": a.cycle, "source": "FAA CIFP ARINC424 + NASR + d-TPP (public domain)",
            "centre": "KCDW", "aptNm": APT_NM, "procNm": PROC_NM, "fixNm": FIX_NM,
            "counts": {"points": len(wpts), "airports": sum(v["kind"]=="APT" for v in wpts),
                       "vor": sum(v["kind"]=="VOR" for v in wpts), "ndb": sum(v["kind"]=="NDB" for v in wpts),
                       "fix": sum(v["kind"]=="FIX" for v in wpts), "procAirports": len(procdb),
                       "approaches": sum(len(e["APR"]) for e in procdb.values()),
                       "stars": sum(len(e["ARR"]) for e in procdb.values()),
                       "sids": sum(len(e["DEP"]) for e in procdb.values())},
            "unresolvedLegs": bad[:20]}
    out = os.path.join(os.path.dirname(__file__), "..", "app", "data-faa.js")
    with open(out, "w") as f:
        f.write("// GENERATED by tools/fetch_faa_data.py — FAA CIFP/NASR/d-TPP public-domain data,\n")
        f.write(f"// cycle {a.cycle}, KCDW-region subset. Training only, NOT for navigation.\n")
        f.write("const FAA_META=globalThis.FAA_META=" + json.dumps(meta) + ";\n")
        f.write("const FAA_WPTS=" + json.dumps(wpts, separators=(",", ":")) + ";\n")
        f.write("const FAA_PROCDB=" + json.dumps(procdb, separators=(",", ":")) + ";\n")
        f.write("const FAA_AIRWAYS=" + json.dumps(airways, separators=(",", ":")) + ";\n")
        f.write("""// Replace synthetic DB in place (same const bindings; synthetic = fallback).
if(FAA_WPTS.length>50&&Object.keys(FAA_PROCDB).length>5){
  const _usr=WPTS.filter(w=>w.kind==="USER");
  WPTS.splice(0,WPTS.length,...FAA_WPTS,..._usr);
  for(const k of Object.keys(PROCDB))delete PROCDB[k];
  Object.assign(PROCDB,FAA_PROCDB);
}
""")
    print(json.dumps(meta, indent=1)); print("wrote", out, os.path.getsize(out))

if __name__ == "__main__":
    main()
