# MAP-Environmental-Resiliency

WFRC's Environmental Impact and Resiliency analysis and map for the **2027 RTP**: how close each road, transit and
active transportation project comes to environmental and social features, with user-chosen buffers, weights and layers.

The 2023 version (ArcGIS Web AppBuilder + ArcPy notebooks) is kept under the git tag `legacy-2023`.

## How it works

```mermaid
flowchart LR
    subgraph IN["Inputs, recorded in sources.yml"]
        A1["ArcGIS REST layers<br/>40 layers: RTP projects +<br/>environmental features"]
        A2["Census API<br/>ACS poverty and race tables"]
        A3["data/raw/<br/>offline files (tracked)"]
    end

    subgraph NB["Quarto notebooks: Python + DuckDB"]
        N0["<b>0_fetch</b><br/>download whole layers<br/>EPSG:26912 GeoParquet"]
        N1["<b>1_prepare</b><br/>Community Focus Areas<br/>layer filters, project segments"]
        N2["<b>2_distance</b><br/>distance from every segment<br/>to every layer"]
        N3["<b>3_export</b><br/>compact Parquet<br/>for the web map"]
    end

    C1[("data/remote/<br/>untouched copies")]
    C2[("data/temp/<br/>prepared layers")]

    subgraph WEB["Web map: Svelte 5"]
        W1["Scoring in the browser<br/>Parquet read into typed arrays:<br/>buffers, weights, layers"]
        W2["MapLibre map<br/>ranked projects"]
    end
    GH["GitHub Pages<br/>deployed from dev"]

    A1 --> N0
    A2 --> N0
    N0 --> C1 --> N1
    A3 --> N1
    N1 --> C2 --> N2 --> N3 --> W1 --> W2 --> GH

    classDef done fill:#dbeafe,stroke:#1e5b8a,color:#10313f
    classDef todo fill:#f4f4f4,stroke:#888,stroke-dasharray:5 5,color:#555
    class A1,A2,A3,N0,N1,N2,N3,C1,C2,W1,W2 done
    class GH todo
```

Solid blue boxes exist today; dashed grey boxes are still to be built.

1. **Fetch** every input whole from its original service and keep an untouched copy.
2. **Prepare** the layers: rebuild the Community Focus Areas from the latest Census data, apply the analysis filters, cut projects into 0.125-mile segments.
3. **Measure** the distance from every segment to every layer, once, offline.
4. **Score in the browser**: the web map reads the distance table into typed arrays and rescores every piece in plain JavaScript, so any buffer, weight or layer choice updates in milliseconds and needs no server. Basemaps: OpenFreeMap, UGRC Lite and Dark, and Esri imagery.

To run the map locally, double-click `start-dev.bat` (first free port from 5173) and `stop-dev.bat` when done. The site is published from the `dev` branch by GitHub Pages: https://wfrcanalytics.github.io/MAP-Environmental-Resiliency/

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
