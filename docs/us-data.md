# US-wide data tiles

The library fetches nothing. A hosted shell (the flying-club site)
downloads data tiles around the airplane and hands them to the
instance with `setNavData` / `setNavSource` / `setTerrain`
(`docs/embedding.md`). The bundled Northeast data stays in the page
as the fallback: if the tile origin is unreachable, nothing is
called and the trainer behaves exactly as the bundled build.

Training only, NOT for navigation.

## Tile tree

Published immutable per AIRAC cycle, pointer flipped last:

```
https://g1000.flyingclub.org/data/manifest-latest.json
                                       short cache; the current cycle
.../data/<cycle>/manifest.json         counts + sha256/bytes of every file
.../data/<cycle>/index.json.gz         every point (Direct-To anywhere),
                                       procedure/chart airport ids, tile lists
.../data/<cycle>/nav/<west>_<south>.json.gz
                                       2° tile: points, localizers, airways
                                       crossing it, Grid MORA slice, obstacles,
                                       map geo + airspace touching it
.../data/<cycle>/proc/<APT>.json.gz    one airport's procedures
.../data/<cycle>/terrain/<west>_<south>.bin.gz
                                       header JSON line, then Int16LE heights
                                       (ft MSL) + Uint8 wet, 9 arc-second cells
.../data/<cycle>/charts/<APT>.json.gz  plates for one airport (when built)
```

Same origin as the page, under `/data`: no data subdomain, no CORS.
Behind the path, a Vercel rewrite in the deploy repo proxies
`/data/:path*` to this repo's `data-tiles` branch as served by GitHub
Pages (`gdickinson.github.io/g1000-trainer/data/:path*`). The branch
is a single root commit force-pushed per cycle holding the new cycle,
the previous one (clients mid-session keep working) and
`manifest-latest.json`; history never accumulates tile blobs.
Alternatives considered: tiles as static files in the Vercel
deployment (rejected: deployment size/file-count ceilings, every
deploy re-uploads the country, cycle updates become deploys), and an
R2 bucket behind a `data.` subdomain (rejected for now: bucket, DNS,
CORS and Actions secrets to save Vercel bandwidth — see Costs; the
rewrite destination is one line if that trade ever flips).

Tiles are named by south-west corner: `nav/-76_40` is lon [-76,-74),
lat [40,42). Longitude wraps: the Aleutians straddle ±180, so the
`178` tile and the `-180` tile are neighbours and a client wraps its
3×3 block across the seam. Guam/Marianas (east longitude) are out of
scope and reported by the builder, not silently dropped.

Duplicate identifiers keep the U+2060 scheme from `docs/embedding.md`:
the first point of a name is plain, the rest marked, and procedure /
airway references are rewritten to the nearest point of that name.
The index carries the marked ids, so a source built from it resolves
the same points the procedures name.

Source cycles differ and the manifest says so by construction: nav /
procedures / airspace are the AIRAC cycle in the path, obstacles are
the FAA DOF (56-day) current at build time, terrain is USGS 3DEP
(effectively static, cached across cycles), map geography is Natural
Earth. The shell labels the AIRAC cycle in the UI and in AUX System
Status (region `UNITED STATES`).

## Pipeline

`.github/workflows/data-update.yml`, job `tiles`, after the bundled
update (or manually with the `tiles` dispatch input):

1. `fetch_faa_data.py --us` — whole-US NASR/CIFP/d-TPP dataset JSON.
   Same airport inclusion rule as the bundled subset (public, or
   towered, or has procedures, or a 2,500 ft runway); every navaid;
   every coordinate of every referenced/enroute/NASR fix name.
2. `fetch_map_data.py --us`, `fetch_obstacles.py --us` — US map
   geo/airspace and DOF obstacles ≥200 ft AGL.
3. `build_tiles.py` — tile tree + manifest (deterministic: sorted
   keys, gzip mtime 0; a rebuild is byte-identical).
4. `fetch_terrain.py --tiles` — USGS 3DEP for every nav tile and its
   neighbours, cached across cycles; existing tiles are kept.
5. `tools/publish_tiles.sh` — force-push the tree as a single root
   commit to the `data-tiles` branch (new + previous cycle,
   `manifest-latest.json` flipped in the same atomic push; a cycle
   whose manifest differs from the published one is refused). Uses
   the workflow `GITHUB_TOKEN`; no secrets.

Charts: the seam exists — the demo's `CHARTS`/`CHART_IMGS` globals
(and the package's `registerCharts`) accept per-airport merges, and
`fetch_charts.py --out-dir` emits per-airport JSON. Rendering every
US plate is hours and gigabytes, so the workflow currently publishes
only the chart airport index; per-airport plate generation is a
separate, deliberate job. Until then the shell keeps the bundled
plates and fetches a `charts/<APT>.json.gz` only if the manifest
lists it.

## Maintainer setup (one-time)

- Enable GitHub Pages on this repo, source branch `data-tiles`,
  folder `/` (after the first publish creates the branch). Until
  then the rewrite target 404s and the shell keeps its bundled data.
- The shell fetches same-origin `/data/...`; there is no
  query-parameter override. `US_DATA_ORIGIN` at build time can still
  point a staging shell elsewhere.

## Costs and caching

- GitHub Pages: free; published site ≤1 GB (two cycles of tiles must
  fit — watch the `du` in the publish step), ~100 GB/month soft
  bandwidth. The branch itself is ordinary git objects, no LFS.
- Vercel: the rewrite proxies bytes, so tile traffic counts as Fast
  Data Transfer (100 GB/month included on Hobby, 1 TB on Pro) even
  when CDN-cached. First load is ~1–2 MB and the shell then caches
  in IndexedDB (256 MB LRU), so repeat visits fetch ~nothing:
  100 GB ≈ 50k first loads/month. Direct-to-R2 would dodge this
  meter at the price of the setup above.
- Cache headers are set in the deploy repo's `vercel.json`:
  `/data/<cycle>/...` immutable for a year (content is
  sha256-pinned by the manifest anyway), `manifest-latest.json`
  5 minutes. Verify the headers survive the rewrite after first
  deploy; if Vercel passes Pages' ~10-minute cache through instead,
  correctness is unaffected (IndexedDB + manifest hashes), only
  repeat-download savings shrink.

## Known limits

- Alaska: map rings crossing the antimeridian clip the long way in
  `fetch_map_data.py --us`; nav/terrain tiles wrap correctly. Coast
  drawing near the seam may show a stray line until the clip is
  taught to split rings.
- Terrain tiles carry no shore rings; the map tiles draw the coast.
- Magnetic variation in the shell comes from the nearest airport /
  VOR in the loaded block, not a variation grid.
- First live runs (2026-12-29): bundled-data gates passed for cycle
  2026-12-24, but the bot push to protected main was rejected and
  Actions could not open a PR (both fixed; docs/data-updates.md);
  the tile tree came to 660 MB before terrain because whole map
  rings/airways were duplicated into every tile in their bbox
  (3988 nav tiles) — geometry is now clipped per tile and airways
  go to segment-crossed tiles only; USGS 502/504s on antimeridian/
  ocean terrain boxes, so terrain fetch wraps longitude, retries,
  runs 6-wide, and skips (with a warning and a >10% refusal) tiles
  USGS will not serve.
