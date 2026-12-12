<script lang="ts">
  import { app } from '../lib/app.svelte';
  import Icon from './Icon.svelte';
  import CategoryRow from './CategoryRow.svelte';

  const d = app.data!;
  let nShown = $derived(d.layers.filter((l) => app.shown[l.layer]).length);
</script>

<aside class="panel" aria-label="Score settings">
  <div class="pin">
  <div class="pn-head">
    <h2 class="ttl">Score settings <button class="help" aria-label="How the settings work" data-tip="Set each category's weight from 0 (ignore) to 10. A layer counts for a piece when it is closer than the search distance.">?</button></h2>
    <button class="btn-line" disabled={!app.changes} data-tip="Back to the 2023 defaults: weight 10, max out 4 and 100 ft." onclick={() => app.resetScore()}>
      <Icon name="reset" size={16} />Reset{#if app.changes}<span class="badge">{app.changes}</span>{/if}
    </button>
  </div>
  <div class="blk">
    <div class="lab">Search distance, in feet <button class="help" data-tip="Applies to every category. Open a category to set its own.">?</button></div>
    <div class="seg" role="group" aria-label="Search distance in feet">
      {#each d.config.buffer_options_ft as b}<button aria-pressed={app.buffer === b} onclick={() => app.setBuffer(b)}>{b}</button>{/each}
    </div>
  </div>
  </div>
  <div class="scroll">
  <div class="tools">
    <span>Layers on the map</span>
    <div class="seg sm" role="group" aria-label="Layers on the map">
      <button aria-pressed={nShown === d.layers.length} onclick={() => app.setAllShown(true)}>Show all</button>
      <button aria-pressed={nShown === 0} onclick={() => app.setAllShown(false)}>Hide all</button>
    </div>
  </div>
  <ul class="cats">{#each d.categories as c (c.category)}<CategoryRow {c} />{/each}</ul>
  <p class="src">Distances were measured once, up to {d.config.cap_ft.toLocaleString()} ft, to {d.layers.length} layers.
    <button class="src-link" onclick={() => (app.methodsOpen = true)}>About this score</button></p>
  </div>
</aside>
