<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { exportPiecesGeoJson, exportPiecesCsv, exportProjectsCsv, exportReportCsv } from '../lib/exporters';
  import Icon from './Icon.svelte';

  let { svg, png }: { svg: () => void | Promise<void>; png: () => void | Promise<void> } = $props();
  function run(f: () => void | Promise<void>) { app.exportOpen = false; f(); }
</script>

<div class="scrim" role="presentation" onclick={() => (app.exportOpen = false)}></div>
<div class="menu" role="menu" aria-label="Export" tabindex="-1" onkeydown={(e) => e.key === 'Escape' && (app.exportOpen = false)}>
  <h4>Export what you see</h4>
  <button role="menuitem" onclick={() => run(svg)}><Icon name="image" size={19} /><b>Map as SVG</b><span>Vector image of the current view with the same background, counties, layers and legend.</span></button>
  <button role="menuitem" onclick={() => run(png)}><Icon name="image" size={19} /><b>Map as PNG</b><span>The same view as a picture at twice the screen size, ready for slides and documents.</span></button>
  <h4>Export the results</h4>
  <button role="menuitem" onclick={() => run(exportPiecesGeoJson)}><Icon name="pin" size={19} /><b>Scored pieces for GIS (GeoJSON)</b><span>Every piece with its geometry, score, class and score in each category, for ArcGIS Pro or QGIS.</span></button>
  <button role="menuitem" onclick={() => run(exportPiecesCsv)}><Icon name="file" size={19} /><b>Scored pieces (CSV)</b><span>Every piece with its score, class and the layers within each category's distance.</span></button>
  <button role="menuitem" onclick={() => run(exportReportCsv)}><Icon name="table" size={19} /><b>Category report (CSV)</b><span>Ranked projects with the miles near each of the ten categories, as in the 2023 report.</span></button>
  <button role="menuitem" onclick={() => run(exportProjectsCsv)}><Icon name="chart" size={19} /><b>Project summary (CSV)</b><span>One row per project with the miles in each class.</span></button>
</div>
