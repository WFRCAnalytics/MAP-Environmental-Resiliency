<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { CAT_COL, catInk } from '../lib/constants';
  import Icon from './Icon.svelte';
  import CategoryRow from './CategoryRow.svelte';
  import Distance from './Distance.svelte';

  const d = app.data!;
  let nShown = $derived(d.layers.filter((l) => app.shown[l.layer]).length);
  let total = $derived(d.categories.reduce((n, c) => n + app.cat[c.category].weight, 0));
</script>

<aside class="panel" aria-label="Score settings">
  <div class="pin">
  <div class="pn-head">
    <h2 class="ttl">Score settings <button class="help" aria-label="How the settings work" data-tip="Drag a category's bar to set its weight from 0 (ignore) to 10. A layer counts for a piece when it is closer than the search distance. Use a category's arrow to set its own distance, max out and layers.">?</button></h2>
    <button class="btn-line" disabled={!app.changes} data-tip="Back to the 2023 defaults: weight 10, max out 4 and 100 ft." onclick={() => app.resetScore()}>
      <Icon name="reset" size={16} />Reset{#if app.changes}<span class="badge">{app.changes}</span>{/if}
    </button>
  </div>
  <div class="blk">
    <div class="lab">Search distance, all categories <button class="help" data-tip="Applies to every category that does not have its own. A layer counts for a piece when it is closer than this, up to one mile in 50 ft steps.">?</button></div>
    <Distance value={app.buffer} label="Search distance, all categories" onchange={(v) => app.setBuffer(v)} />
  </div>
  <div class="wmix">
    <div class="wmix-h"><b>Weight mix</b><span>share of the total weight</span></div>
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div class="wmix-bar" role="img" aria-label="Share of the total weight by category" onpointerleave={() => (app.hoverCat = null)}>
      {#each d.categories as c (c.category)}{@const w = app.cat[c.category].weight}
        {#if w > 0}
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <i class:dim={app.hoverCat && app.hoverCat !== c.category} style="flex:{w};background:{CAT_COL[c.category]};color:{catInk(CAT_COL[c.category])}"
             data-tip="{c.name}: weight {w} of {total}, {Math.round((w / total) * 100)}% of the total" onpointerenter={() => (app.hoverCat = c.category)}>
            {#if w / total >= 0.08}<Icon name={c.category} size={18} />{/if}
          </i>
        {/if}
      {/each}
    </div>
  </div>
  </div>
  <div class="scroll">
  <div class="wcols">
    <span>Drag a bar to set its weight. Use the arrow for details.</span>
    <span class="wc-d">Distance</span>
    <button class="wc-m" aria-pressed={nShown === d.layers.length} data-tip={nShown === d.layers.length ? 'Hide every layer' : 'Show every layer'} onclick={() => app.setAllShown(nShown !== d.layers.length)}>Map</button>
  </div>
  <ul class="wlist">{#each d.categories as c (c.category)}<CategoryRow {c} />{/each}</ul>
  <p class="src">Distances were measured once, up to {d.config.cap_ft.toLocaleString()} ft, to {d.layers.length} layers.
    <button class="src-link" onclick={() => (app.methodsOpen = true)}>About this score</button></p>
  </div>
</aside>
