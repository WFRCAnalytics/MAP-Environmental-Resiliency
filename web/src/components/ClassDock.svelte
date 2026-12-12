<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { BIN_NAMES, BIN_RANGES, MODES, FT_PER_MILE } from '../lib/constants';

  const fmt = (x: number, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  let t = $derived(app.classFeet);
  let top3 = $derived((t.ft[0] + t.ft[1] + t.ft[2]) / FT_PER_MILE);
  let scope = $derived(app.mode === 'All' ? 'project' : MODES.find((m) => m[0] === app.mode)![1].toLowerCase() + ' project');
</script>

<section class="dock" aria-label="Impact classes">
  <p class="lede" aria-live="polite"><b>{fmt(top3, 1)} of {fmt(t.total / FT_PER_MILE, 0)}</b> miles of {scope} lines score medium-high or higher. Select a class to hide it on the map.</p>
  <div class="classes" role="group" aria-label="Impact classes. Select a class to show or hide it on the map.">
    {#each BIN_NAMES as n, b}
      <button class="cls" aria-pressed={!app.hiddenBins[b]} data-tip="{n}: {BIN_RANGES[b]}. Select to {app.hiddenBins[b] ? 'show' : 'hide'} this class on the map."
              onclick={() => (app.hiddenBins[b] = !app.hiddenBins[b])}>
        <i class="key" style="background:{app.palette[b]}"></i>
        <span class="nm">{n}</span>
        <span class="mi">{fmt(t.ft[b] / FT_PER_MILE, b < 2 ? 1 : 0)}<small>mi</small></span>
        <span class="sh">{t.total ? fmt((t.ft[b] / t.total) * 100, 0) : 0}%</span>
      </button>
    {/each}
  </div>
</section>
