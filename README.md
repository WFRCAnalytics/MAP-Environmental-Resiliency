# MAP-Environmental-Resiliency

WFRC's Environmental Impact and Resiliency analysis and map for the **2027 RTP**: how close each road, transit and
active transportation project comes to environmental and social features, with user-chosen buffers, weights and layers.

The 2023 version (ArcGIS Web AppBuilder + ArcPy notebooks) is kept under the git tag `legacy-2023`.

## How it works

```mermaid
flowchart TB
    subgraph IN["Inputs"]
        A1["ArcGIS REST services<br/>6 RTP project layers,<br/>33 environmental layers,<br/>block groups, counties"]
        A2["Census API<br/>ACS poverty and race tables"]
        A3["data/raw/<br/>offline files (tracked)"]
    end

    subgraph NB["Notebooks"]
        N0["<b>0_fetch</b><br/>download whole layers<br/>EPSG:26912 GeoParquet"]
        N1["<b>1_prepare</b><br/>Community Focus Areas,<br/>34 analysis layers,<br/>0.125-mile project pieces"]
        N2["<b>2_distance</b><br/>distance from every piece<br/>to every layer, up to 1 mile"]
        N3["<b>3_export</b><br/>files for the web map"]
    end

    C1[("data/remote/<br/>untouched copies")]
    C2[("data/temp/<br/>layers, pieces,<br/>distances")]
    D[("web/public/data/ (tracked)<br/>Parquet: projects, pieces<br/>PMTiles: pieces, layers<br/>JSON, GeoJSON")]

    subgraph WEB["Web map"]
        W1["Scoring in the browser<br/>weights, search distances,<br/>max out, layers"]
        W2["MapLibre map<br/>basemaps, layers,<br/>attributes on click"]
        W3["Ranking, project detail,<br/>report, insights"]
        W4["Exports<br/>SVG, PNG, CSV, GeoJSON"]
    end
    GH["GitHub Pages<br/>built by GitHub Actions from dev"]

    A1 --> N0
    A2 --> N0
    A3 --> N1
    N0 --> C1 --> N1 --> C2
    C2 --> N2 --> C2
    C2 --> N3 --> D
    D --> W1
    D --> W2
    W1 --> W2
    W1 --> W3
    W2 --> W4
    W3 --> W4
    WEB --> GH

    classDef box fill:#dbeafe,stroke:#1e5b8a,color:#10313f
    class A1,A2,A3,N0,N1,N2,N3,C1,C2,D,W1,W2,W3,W4,GH box
    style IN fill:#f5f7f8,stroke:#9aa8b0,color:#10313f
    style NB fill:#f5f7f8,stroke:#9aa8b0,color:#10313f
    style WEB fill:#f5f7f8,stroke:#9aa8b0,color:#10313f
```

1. **Fetch** every input whole from its original service and keep an untouched copy.
2. **Prepare** the layers: rebuild the Community Focus Areas from the latest Census data, apply the analysis filters, cut projects into 0.125-mile pieces.
3. **Measure** the distance from every piece to every layer, once, offline.
4. **Export** the projects, distances and map tiles. These files are committed, because the project layers are private and CI cannot rebuild them.
5. **Score in the browser**: the web map reads the distances into typed arrays and rescores every piece in plain JavaScript, so it needs no server.

## The web map

Published from the `dev` branch: https://wfrcanalytics.github.io/MAP-Environmental-Resiliency/

- **Score settings (left):** drag a category's bar to set its weight. Set one search distance for all categories (up to one mile) or give a category its own, and choose its max out and layers.
- **Map (middle):** project pieces colored by class (hotspots, natural breaks, equal interval, equal count or the 2023 cut-offs), any of the 34 layers with its own opacity, and attributes on click. The buttons at the top right zoom, show all projects and pick the basemap (OpenFreeMap, UGRC, Esri Topo or none).
- **Projects (right):** ranked by miles or percent of length in the chosen classes, with a project detail, a segment table and the full category report.
- **Header:** project search, Insights (distance, stability and cost charts), Methods, export (map as SVG or PNG; results as CSV or GeoJSON), light or dark theme.

To run it locally, double-click `start-dev.bat` (first free port from 5173) and `stop-dev.bat` when done.

## Run it

```bash
uv sync                      # create the environment from uv.lock
cp .env.example .env         # ARCGIS_USERNAME / ARCGIS_PASSWORD (private RTP layers) and CENSUS_API_KEY
uv run quarto render         # run the notebooks in order; output goes to _docs/
```

Needs [uv](https://docs.astral.sh/uv/) and [Quarto](https://quarto.org/). Start reading at [`index.qmd`](index.qmd).

## Where things are

| Path | What | In git? |
|---|---|---|
| `0_fetch.qmd`, `1_prepare.qmd`, ... | The analysis, one notebook per step, run in order | yes |
| `sources.yml` | The record of every input: URL, cache path, category, why | yes |
| `SOURCES.md` | Static table of the layers needed, with the 2023 item and the status of each source | yes |
| `data/raw/` | Offline inputs that cannot be fetched from a service | yes |
| `data/remote/` | Untouched copies of fetched layers and tables | no, rebuilt by `0_fetch.qmd` |
| `data/temp/` | Prepared layers and intermediate results | no, rebuilt by the notebooks |
| `_src/` | The ArcGIS download code (`arcgis_utils.py`, `layer_cache.py`) | yes |
| `web/` | The Svelte web map (`npm run dev`, `npm run build`) | yes |
| `AGENTS.md` | Conventions, decisions and status, for people and coding agents | yes |

## Ground rules

- **Reproducible.** Every input is listed in `sources.yml`; every cached file records where and when it was fetched.
- **Whole layers, filtered locally.** Downloads are never filtered (except nationwide services). Which features the analysis keeps is decided in the notebooks.
- **One coordinate system.** All geometry is stored in EPSG:26912 (NAD83 / UTM 12N, meters), requested from the source service directly.
- **Plain, step-by-step notebooks.** All cleaning and processing is DuckDB SQL, one visible step per cell, no helper functions (except the ArcGIS download).
