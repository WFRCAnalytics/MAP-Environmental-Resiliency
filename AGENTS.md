# AGENTS.md

Working notes for anyone (person or coding agent) changing this repository. Read this first. **Keep it current**: see
[Maintaining this file](#maintaining-this-file). The overview and pipeline diagram are in [`README.md`](README.md).

## What this is

WFRC's Environmental Impact and Resiliency analysis and map for the **2027 RTP**. For every road, transit and active-transportation
project it measures how close the project comes to environmental and social features (10 categories, about 34 layers) and ranks
projects by a user-weighted score. This replaces the 2023 version (git tag `legacy-2023`, local only until pushed).

Branch: all work is on **`dev`**; `main` still holds the 2023 version. The web app deploys from `dev` to GitHub Pages.

## Commands

Web map for local work: double-click `start-dev.bat` (first free port from 5173, opens the browser) and `stop-dev.bat` (finds and stops it, even if it was started by hand).

```bash
uv sync                              # environment from uv.lock (Python 3.12, DuckDB 2.x)
uv run quarto render                 # all notebooks, in order, output in _docs/
uv run quarto render 1_prepare.qmd   # one notebook
```

Secrets are in `.env` (never commit, never print): `ARCGIS_USERNAME`, `ARCGIS_PASSWORD`, `ARCGIS_URL`/`ARCGIS_PORTAL_URL`, `CENSUS_API_KEY`.
`.env.example` is the template. On this Windows machine use Git Bash or PowerShell; paths with spaces need quoting.

## Layout and data flow

| Path | Role |
|---|---|
| `sources.yml` | **What to download and where it came from.** Layers, Census tables, offline `raw:` inputs, `unresolved:` items. No analysis rules. |
| `SOURCES.md` | Human table of the needed layers: 2023 item, current source, status. Update with `sources.yml`. |
| `0_fetch.qmd` | Downloads inputs whole into `data/remote/`, checks them, builds `data/raw/` inputs. |
| `1_prepare.qmd` | Community Focus Areas rebuild, layer filters (`LAYER_FILTERS`), 34 prepared layers in `data/temp/layers/`, RTP projects and 0.125-mile scoring features (`data/temp/rtp_projects.parquet`, `rtp_segments.parquet`). |
| `2_distance.qmd` | Shortest distance (feet, kept up to 5,280 = one mile) from every scoring feature to every prepared layer: `data/temp/distances.parquet`, long form (`seg_id`, `layer`, `distance_ft`). |
| `3_export.qmd` | Files for the web map in `web/public/data/` (tracked, because the private inputs mean CI cannot rebuild them): `categories.json`, `layers.json`, `config.json`, `projects.parquet`, `segments.parquet` (one distance column per layer, NULL beyond the cap), `layers/<key>.pmtiles` (one tile file per prepared layer, geometry only, clipped to the map area), `counties.geojson` (7 county outlines in WGS84 at full detail, 1.3 MB, used for the fill), `county_lines.geojson` (the county edges merged so shared borders are drawn once; drawn as a dashed white line on a dark casing), `pieces.geojson` (the same pieces in WGS84, fetched only for the GIS export), `segments.pmtiles` (vector tiles for MapLibre, zoom 6 to 14, 4.9 MB; the 21 line pieces of 1 ft or less are too small to be in the tiles but still score). |
| `_src/arcgis_utils.py`, `_src/layer_cache.py` | The only helper code: ArcGIS REST download (`ensure_layers`, `describe_cache`). |
| `data/raw/` (tracked), `data/remote/`, `data/temp/` (ignored) | Offline inputs; untouched copies; intermediates. All rebuildable except `raw/`. |
| `web/` | Svelte 5 + Vite + TypeScript map. `src/lib/` holds data loading (`data.ts`), the scoring rule (`scoring.ts`), all state (`app.svelte.ts`) and the exports (`exporters.ts`); `src/components/` one file per piece of the screen; `src/app.css` all styles (tokens from the WFRC Community Profiles app). `npm run dev` / `build` / `check` in `web/`. Deployed by `.github/workflows/pages.yml`. |

## Rules

### Coding style (important)

The authors are analysts, not programmers. Notebooks must read top to bottom, one visible step per cell.

- **All cleaning and processing is DuckDB SQL**, spatial and non-spatial. Python only runs SQL, shows results, draws plots and asserts checks.
- **No Python helper functions, lambdas or abstractions in notebooks.** The one exception is ArcGIS downloading (`_src/`). A plain `for` loop over `sources.yml` entries is fine. DuckDB macros are fine if really useful.
- Build intermediate tables step by step (`CREATE OR REPLACE TABLE ... AS`), each followed by a preview query. Use CTEs with numbered comments (`-- 1. ...`) and name each table's unique key in a comment.
- Follow the Housing ATO notebooks (`WFRCAnalytics/MAP-Housing-ATO-Calculator-Updated`, `2-process-layers.qmd`): author/date header, Environment Setup > Libraries > Project Configuration (paths, CRS constants) > Initialize Database, `SET geometry_always_xy = true`, outputs written to a `.tmp` name then renamed, short SQL check queries after each output (row count, duplicates, nulls, invalid geometry, CRS).
- Explain the why in prose between cells; mention decisions and caveats where they apply.

### Data

- **Download whole layers; filter locally.** The only server-side filter is `where:` for nationwide services (Census block groups, FEMA flood zones). Analysis rules (which features to keep, thresholds) live in the notebooks, never in `sources.yml`.
- **Store geometry in EPSG:26912**, requested from the service with `outSR`, never reprojected locally. Exception: offline files in `data/raw/` are reprojected once when imported.
- **Reproducible.** Every input is in `sources.yml`. Every cached Parquet records source URL, `where`, CRS, fetch time, feature count, service last-edit, `geometry_precision` and `skipped_oids`. The check in `0_fetch.qmd` flags layers fetched by an older downloader.
- **Prefer original sources.** Prefer UGRC when it publishes a layer (document other source URLs as commented lines); otherwise the owning agency (for example Utah DEQ). Keep backup URLs as commented lines in `sources.yml`.
- When a layer's `url` changes, delete its old cache (a cache is skipped if the file exists) or fetch with `force=[key]`.
- Publishing the private 2027 RTP project data is approved.

### Fixed choices to preserve from 2023

Segments of 0.125 miles (660 ft from the start of each line part, the remainder kept as a shorter last piece, nothing merged: this reproduces the 2023 piece count for 1,020 of 1,101 lines); category score = (layers hit, capped at the category max-out) / min(max-out, layers checked) x category weight; segment score expressed as a percent of the maximum segment score; five bins (old cut-offs 95, 85, 60, 30, 1 percent, plus "No Impact"; bins can be reset later); wetlands simplified at 100 ft.

## Decisions log

| Date | Decision |
|---|---|
| 2026-12 | Full rewrite of `dev`: Python + uv + DuckDB 2.x, Quarto notebooks, GeoParquet, Svelte 5 + DuckDB-WASM + MapLibre, look and feel of the WFRC Community Profiles app. UI design deferred until the data prep works. |
| 2026-12 | Community Focus Areas are rebuilt from ACS 2020-2024 (not downloaded): poverty share > 20 percent or minority share > 40 percent, and density >= 500 people per sq mi applied to the whole block group (no land-use data to trim). 7 counties incl. Morgan and Tooele. 2023 check on the 2020 vintage: 385 flagged by the rules, 372 published, 370 after the density cutoff. 2027 result: 427 areas. |
| 2026-12 | Agricultural land from DNR Water Resources `WaterRelatedLandUse_2025` (UGRC mirror kept as a comment). Wetlands and riparian from the UGS `...Test27June23` services (USFWS as comments; UGS to confirm "Test" is current). Floodplains from FEMA NFHL (zones AE/AH/AO/VE kept in `1_prepare`). Land ownership from SITLA (UGRC lists it as the statewide dataset). Hazardous and solid waste facilities from Utah DEQ DWMRC. Steep slopes stay the WFRC layer on purpose. |
| 2026-12 | Coordinates are requested rounded to 0.1 mm (`GEOMETRY_PRECISION = 4`): one UGS wetland polygon with 1,031,546 vertices fails at full floating-point precision. Pages are 1,000 features, six fetched in parallel. |
| 2026-12 | The analysis uses **34 layers**, the same as the shipped 2023 app (`lyrs.json`). The 2023 geodatabase held 16 more (PRNG, TURK, HARE, ... LLWD, EWAS, UTRI, PSTF) that never appear in any 2023 result, so they are not part of 2027. |
| 2026-12 | `1_prepare.qmd` writes every analysis layer once to `data/temp/layers/<key>.parquet` (geometry only; filter applied, invalid polygons repaired, empties dropped). Wetlands are simplified at 100 ft with `ST_SimplifyPreserveTopology` (73 million to 2 million vertices, 718 MB to 21 MB); riparian is not simplified, as in 2023. The 2023 Community Focus Areas layer is replaced by the 2027 rebuild. |
| 2026-12 | RTP projects: `plan_id` is the project key (unique across all six layers; `unique_id` is not usable). One project, `A-S-376`, is drawn as two points: one row in the projects table, two scoring features. Scoring features (28,681 line pieces + 262 points) are in one table so `2_distance` is a single join. Short last pieces are kept, as in 2023 (345 of 28,681 are under 100 ft). |
| 2026-12 | Distances (`2_distance.qmd`): cap 1,000 ft (the 2023 app's largest buffer was 600 ft); rows only for pairs within the cap; whole feet. Polygons are cut with `ST_Subdivide(geom, 256)` before `ST_DWithin` (floodplains 295 s to 16 s, same answer). 31 of 34 layers have rows; `bisn`, `cabs`, `cstg` never come near a project (also true in 2023). Checked against the 2023 ArcGIS join output (`*_joined` in `process.gdb.zip`): same order of magnitude per layer. The shipped `within_buffers/*.json` are not a like-for-like reference. |
| 2026-12 | Export (`3_export.qmd`): scoring defaults are the 2023 ones (category weight 10, max out min(4, layers in category), buffer 100 ft, a layer counts when the distance is strictly below the buffer, six bins at 95/85/60/30/1 percent of the highest feature score). The web map counts every line piece as 0.125 mile (660 ft, `PIECE_FT` in `web/src/lib/constants.ts`) in miles and percents, as 2023 did (decided 2026-12-12; the real length stays in the data as `geo` for the tooltip, the piece detail and the CSV). Layer names are the 2023 ones, except Equity Focus Areas, now Community Focus Areas. The map geometry is exported as PMTiles (GDAL reprojects to Web Mercator while cutting tiles; this is the only place data leaves EPSG:26912); scores and distances stay in plain Parquet, which has no geometry, so the browser loads nothing it does not query. Default-score preview: 0.8 of 3,478 miles in the top bin, 54.8 + 2.6 in the next two, 10 percent "no impact". |
| 2026-12 | Layer tiles: one PMTiles file per prepared layer (`web/public/data/layers/`), so the app can toggle and set the opacity of each layer separately and loads only what is switched on. Tiles are clipped to the six counties with projects (Box Elder, Davis, Morgan, Salt Lake, Tooele, Weber; UGRC county boundaries, `counties` in `sources.yml`, all 29 counties cached) plus a 1,000 ft margin (the distance cap); the clip affects drawing only. Scoring still uses all seven counties and the complete layers, so Utah County features count for projects at the south end of Salt Lake County. Result: 34 layer files, 22 MB in total (wetlands 6.8 MB, agriculture 6.5 MB, steep slopes 3.1 MB); everything in `web/public/data/` is 28.5 MB. Unclipped it was 71 MB (wetlands 32 MB). Files must stay under GitHub's 100 MB limit. |
| 2026-12 | Public Access Properties (`PAPR`) is **deferred**: the 2023 AGOL item is permission-denied. A 2023 copy (`PAPR_orig_fltr`, 277 polygons) is imported to `data/raw/papr_2023.parquet` as a temporary stand-in. Owner is checking who publishes it. |

| 2026-12-12 | Gap review against `main` (the 2023 app). Closed: projects can be ranked by miles or by the percent of their own length in the chosen classes, and a **Full report** (dialog, copy and CSV, also in the Export menu) lists every ranked project with the counted miles that have a checked layer of each of the ten categories within that category's search distance (the 2023 Report widget / RTP appendix table). Line pieces count as 0.125 mile again. The project detail has a **Segment table** (the 2023 Location Score table: every piece with its length, percent of the highest score, score and score in each category; a row selects the piece on the map; copy and CSV). Dialogs blur the page behind them. The side panels pin their controls (`.pin`: title, search distance; mode tabs and ranking controls; project name and class bar) and scroll the rest (`.scroll`); the pinned part is capped at 46vh and nothing is pinned on the phone layout. Panel intro texts are "?" tooltips. Still open: GIS outputs (2023 wrote four shapefiles to `results/`), identify-on-click for layer attributes (tiles carry geometry only), the unused 2023 `TDM-Constraints` shapefile. |
| 2026-12 | Web app (`web/`): scoring runs in plain JavaScript over typed arrays, not DuckDB-WASM as first planned. The Parquet files are read once with `hyparquet` (+ `hyparquet-compressors` for zstd) into one `Int16Array` per layer; the same rule as `3_export.qmd` then rescores 28,943 pieces in a few milliseconds while a slider moves, which an async SQL call per frame would not do, and the app stays about 0.5 MB of script instead of 10+ MB of WASM. The JS rule reproduces the SQL preview exactly (6 / 21 / 453 / 6,112 / 19,320 / 3,031 pieces per class). Layout: weights and layer settings on the left in one panel, map in the middle with the class strip docked at its bottom (click a class to hide it), the project ranking on the right, which shows the selected project's detail in place. Exports: current map view as SVG or PNG (a designed page: WFRC header, the map, a footer with the class bar, miles, settings and basemap credit; redrawn from the rendered features, basemap read from the canvas at up to 3x pixel ratio; the PNG is the SVG drawn at 2x), scored pieces and project summary as CSV. Basemaps: OpenFreeMap Positron, Dark and Liberty (no key), UGRC Lite and UGRC Dark (the three UGRC vector services stacked, as in `ar-puuk/ugrc-styles`; `web/src/lib/basemaps.ts`), Esri World Topographic Map (replaced the plain satellite basemap on 2026-12-12), UGRC Topo (hillshade + UGRC Outdoors base + labels) and UGRC Hybrid (Esri imagery under the UGRC Vector_Overlay; UGRC's own aerial tiles need a key) and none. Layers go under the project layers; Positron/Dark and UGRC Lite/Dark switch with the theme only when the theme is toggled. The picker shows pictures (`web/public/basemaps/*.jpg`, made once from the app at the Wasatch Front; regenerate if a style changes), not live maps. The map cannot zoom out past zoom 7 or beyond the 7 counties plus about 64 km, and the basemap fades outside the counties through sixteen stacked veils (`fade.geojson`, written by `3_export.qmd`, rings from 8 to 92 km, tinted to the basemap, none inside the first 8 km). The SVG export embeds the basemap as an image read from the map canvas, so it matches the screen. The map follows the Community Profiles map: basemap roads and water under the data, place names above it, a dark scrim over the Dark basemap, a surface-colored halo under project lines, controls as bordered groups, scale bar at the bottom left and attribution at the bottom right just above the class panel. Icons are Lucide (`@lucide/svelte`, wrapped in `Icon.svelte`). The logo and favicons are copied from the Community Profiles app. |
| 2026-12-12 | **2027 enhancements, one commit each** (tag `v0.9.0-parity-2023` marks the app before them). Distances now kept up to **one mile** (`CAP_FT = 5280`; `2_distance` about 8 minutes, `segments.parquet` 0.2 to 0.8 MB); the search distance is a number box plus slider in **50 ft steps** (marks at 1/8, 1/4, 1/2, 1 mile), per category too (`Distance.svelte`; `config.json` has `buffer_step_ft`, no preset list). Measured before deciding: top-25 overlap with the default ranking falls from 20 (50 ft) to 9 (1 mile) as the distance grows, and weights alone keep only 4 projects in the top 25 in 90 percent of runs, hence the stability badges. Each layer row shows the share of pieces within the distance (amber above 90 or below 1 percent: the layer cannot tell projects apart). Project rows, detail and report show `from X to Y` (`begin_place`/`end_place`, now carried through `1_prepare` and `3_export`) and the project cost (stored as in the RTP list; units and dollar year not confirmed). Top N (10/25/100/1,000/All) in the list and the report. Project detail has "Why this score" (share of pieces with a counted layer per category, nearest feature per layer). Class dock can switch to a **hotspot** view (top 1, next 4, 10, 25 percent of scored pieces); the 2023 cut-offs stay the default. **Insights drawer** (header button, closed by default): counted miles against distance, the stability test (200 re-scores, weights moved up to 3 points, distance halved or doubled; badge on each ranked project), cost against counted miles. Max-out explainer dialog. GIS export: scored pieces as GeoJSON. **Open:** the 2023 app never applied the max-out cap in HW and HM (it read the dropdown text as one number); 2027 keeps the cap (default 4 for every category) until the owners decide. Layer attributes on click are not built (tiles hold geometry only). Project lines are also drawn thicker the higher the class (`WIDTH_BY_CLASS`, 1.9x for Highest down to 0.8x for No impact; the top three classes are drawn twice so they stay on top; the SVG export uses the same factors), and the selected project is thicker still. Class colors are heat ramps (`RAMP` in `web/src/lib/constants.ts`): purple to crimson to orange to gold on light, the reverse on dark. The old blue-green ramp clashed with basemap water and parks; the warm one sits close to the orange roads of Positron, Liberty and UGRC Hybrid (accepted); a violet-pink ramp was tried and rejected on looks. Each category has a Lucide icon in its category color instead of a dot (`Icon.svelte`, keyed by category code: wheat, landmark, users, waves, activity, biohazard, droplets, bird, trees, mountain). |

## Pitfalls

- **DuckDB 2.0:** relations have no `.fetchone()`; use `con.sql(...).fetchall()[0]`. Use `con.sql()` for statements. An unfetched `con.execute()` result blocks the next query (`ResourceInUseException`).
- **CRS labels:** GDAL reads GeoJSON as WGS84, so the downloader relabels with `ST_SetCRS(geom, 'EPSG:26912')` (coordinates already UTM). `ST_Transform` with explicit CRS strings also returns an unlabeled geometry: wrap it in `ST_SetCRS`.
- **ArcGIS servers** advertise page sizes they cannot serve (UGS: 50,000). The downloader pages by 1,000, splits a failing page in half, and records any single feature it cannot get in `skipped_oids`.
- **Census API:** `group(TABLE)` already returns `NAME`; negative values such as -666666666 mean "not available".
- **`github-pages` environment** only allows the default branch by default: add `dev` under Settings > Environments before the first deploy.
- **Slow distance joins:** `ST_DWithin` against big polygons (80,000 vertices) is very slow; subdivide the polygons first (`ST_Subdivide`).
- `ST_Dump` returns a struct list: `unnest(ST_Dump(geom)) AS d` gives `d.geom` and `d.path[1]` (part number). `ST_MakeValid` can return a collection: use `ST_CollectionExtract(..., 3)` for polygons. `ST_LineSubstring` needs single LINESTRINGs.
- **MapLibre 6 in Vite:** it has no default export (`import * as maplibregl`), and it starts its worker from `maplibre-gl-worker.mjs` (which imports `maplibre-gl-shared.mjs`) next to its own module. `vite.config.ts` excludes it from dependency pre-bundling (dev) and copies both files into `assets/` (build); without that the map is blank with "Worker failed to load".
- **Overpass sits 0.1em high in its line box** (ascent 88%, descent 38%), so text in buttons, chips and inputs looks off-center. `app.css` declares the same font file as "Overpass Centered" with ascent 98% and descent 28% (first in `--f`), which centers capitals exactly; do not fix single controls with padding nudges.
- **`@import` lines in `web/src/app.css` must stay first.** A browser ignores an `@import` that follows any other rule; the MapLibre stylesheet then silently drops and the scale bar and attribution fall out of the map's corner. Put new rules below the imports.
- **Test the web app in a real browser:** headless Edge with software GL draws no map. `web/` exposes `window.__map` in dev only; a small Chrome DevTools script can read feature states, click buttons and capture exports.
- `uv sync` + `uv run`; Quarto runs notebooks through the project's Jupyter kernel (`jupyter: python3`).

## Status and next steps

Done: environment, `0_fetch.qmd` (6 RTP layers, 33 environmental layers, Census tables, FEMA floodplains, Public Access Properties stand-in, counties), `1_prepare.qmd`, `2_distance.qmd` (31 of 34 layers with hits), `3_export.qmd` (web files, PMTiles, county outlines, default-score preview), and the first working version of the web app in `web/` (scoring, map, layer toggles with opacity, class filter, project ranking and detail, search, three exports, light and dark theme). The workflow in `.github/workflows/pages.yml` is written but has not run yet.

Next, in order:

1. Push `dev` and switch Pages on (Settings > Pages > Source = GitHub Actions; add `dev` to the `github-pages` environment). Check the deployed site.
2. Check the basemaps with the project owners (OpenFreeMap and Esri World Imagery have usage and attribution terms; attribution is shown in the map's corner).
3. Review the app with the project owners: wording, the six class names, the default-score view, mobile layout, keyboard use and screen-reader labels, plus the empty and error states.
4. Open source questions below.

Open source questions (see `SOURCES.md`): Public Access Properties; whether UGS `Test27June23` is current; staleness of some habitat layers and the December 2024 DEQ waste layers; whether WFRC publishes an official 2027 Community Focus Areas update.

## Maintaining this file

Update `AGENTS.md` in the same change whenever you: finish or start a pipeline stage, change a source or a rule, add a decision, hit a pitfall worth warning about, or change the layout. Add decisions to the log with a date; move finished items out of "Next". Keep `README.md` (overview and diagram) and `index.qmd` consistent with it, and update the diagram's solid/dashed boxes when a stage is built.
