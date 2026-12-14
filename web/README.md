# Web map

Svelte 5 + Vite + TypeScript. Reads the files that `3_export.qmd` writes to `public/data/`.

```bash
npm install        # once
npm run dev        # http://localhost:5173
npm run check      # svelte-check (types and a11y warnings)
npm run build      # dist/, deployed by .github/workflows/pages.yml
```

- `src/lib/data.ts` loads the Parquet and JSON files; `scoring.ts` is the scoring rule; `app.svelte.ts` holds all state (settings, derived scores, ranking); `basemaps.ts` builds the basemap styles; `exporters.ts` writes the SVG, PNG, CSV and GeoJSON files.
- `src/components/` has one file per piece of the screen. Styles are global, in `src/app.css`.
- The screen: `ScorePanel` (left), `MapView` with `BasemapPicker`, `ClassDock` and `FeatureCard` (middle), `ProjectsPanel` (right), `Nav` (header). `BasemapPicker` is mounted by `MapView` as a MapLibre control.
- Layer tiles (`public/data/layers/*.pmtiles`) load only when a layer is switched on.
