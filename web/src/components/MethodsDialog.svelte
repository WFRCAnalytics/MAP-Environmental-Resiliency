<script lang="ts">
  import { app } from '../lib/app.svelte';
  let dlg: HTMLDialogElement;
  $effect(() => { if (app.methodsOpen && !dlg.open) dlg.showModal(); else if (!app.methodsOpen && dlg.open) dlg.close(); });
</script>

<dialog bind:this={dlg} onclose={() => (app.methodsOpen = false)}>
  <div class="dh2"><h2>How the score works</h2><button class="btn-ghost" onclick={() => (app.methodsOpen = false)}>Close</button></div>
  <div class="db">
    <h3>Pieces</h3>
    <p>Every line project is cut into pieces of 0.125 mile (660 ft); the last piece of each line is whatever remains. A point project is one piece. Each piece is scored on its own. As in the 2023 map, every line piece counts as 0.125 mile in the miles and percents, even a shorter last piece.</p>
    <h3>Distances</h3>
    <p>For every piece and every layer, the shortest distance in feet was measured once and kept up to one mile (5,280 ft). The search distance can be set anywhere from 0 to one mile in 50 ft steps. A layer counts for a piece when that distance is less than the search distance.</p>
    <h3>Score</h3>
    <ul>
      <li>Category score: layers that count (at most the category's max out) divided by the smaller of the max out and the layers checked, times the category weight.</li>
      <li>Piece score: the sum of the category scores, shown as a percent of the highest piece score.</li>
      <li>Classes: chosen below the map. No impact is always a score of zero (under 1% in the 2023 view).</li>
      <li>Hotspots (the default): by rank among the pieces that score above zero. Highest is the top 1%, High the next 4%, Medium-high the next 10%, Medium the next 25%, Low the rest.</li>
      <li>Natural breaks: the breaks that make the scores within each class most alike (Jenks).</li>
      <li>Equal interval: 80, 60, 40 and 20% of the highest piece score.</li>
      <li>Equal count: about a fifth of the scored line pieces in each class; pieces with the same score stay together.</li>
      <li>2023 cut-offs: Highest 95% or more, High 85%, Medium-high 60%, Medium 30%, Low 1%.</li>
    </ul>
    <h3>Ranking and report</h3>
    <p>Projects are ranked by the miles of line in the classes you choose, or by the share of their own length in those classes. The full report lists every ranked project with the miles that have a checked layer of each category within that category's search distance.</p>
    <h3>Layers</h3>
    <p>Thirty-four layers in ten categories. Community Focus Areas are rebuilt from the 2020 to 2024 ACS, and Public Access Properties still use the 2023 copy. Layers drawn on the map are clipped to the six counties with projects plus one mile; scoring uses the complete layers, including Utah County.</p>
  </div>
</dialog>
