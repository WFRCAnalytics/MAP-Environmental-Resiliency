<script lang="ts">
  import { app } from '../lib/app.svelte';
  import type { Category } from '../lib/types';
  import { CAT_COL } from '../lib/constants';
  import Icon from './Icon.svelte';

  let { c }: { c: Category } = $props();
  const d = app.data!;
  let layers = $derived(d.layersByCat[c.category]);
  let st = $derived(app.cat[c.category]);
  let open = $derived(!!app.openCats[c.category]);
  let used = $derived(layers.filter((l) => app.counts[l]).length);
  let allShown = $derived(layers.every((l) => app.shown[l]));
  let reach = $derived((app.scores?.reach[c.category] ?? 0) * 100);
  const buffers = d.config.buffer_options_ft;
</script>

<li class="cat" class:open>
  <div class="cat-top">
    <button class="chev" aria-expanded={open} aria-label="Details for {c.name}" onclick={() => (app.openCats[c.category] = !open)}><Icon name="chev" size={14} /></button>
    <div class="cname"><i class="cdot" style="background:{CAT_COL[c.category]}" aria-hidden="true"></i><span>{c.name}</span></div>
    <button class="eye sm" aria-pressed={allShown} data-tip="Show or hide this category's layers on the map" aria-label="Show all {c.name} layers on the map"
            onclick={() => layers.forEach((l) => (app.shown[l] = !allShown))}><Icon name="eye" size={16} /></button>
  </div>
  <div class="cat-ctl">
    <span></span>
    <input type="range" class="rng" min="0" max="10" step="1" value={st.weight} style="--p:{st.weight * 10}%" aria-label="Weight of {c.name}, slider"
           oninput={(e) => (st.weight = +e.currentTarget.value)} />
    <input class="wval" type="number" inputmode="numeric" min="0" max="10" step="1" value={st.weight} aria-label="Weight of {c.name}, 0 to 10"
           onfocus={(e) => e.currentTarget.select()}
           oninput={(e) => { const v = e.currentTarget.valueAsNumber; if (Number.isFinite(v)) st.weight = Math.min(10, Math.max(0, Math.round(v))); }}
           onchange={(e) => { e.currentTarget.value = String(st.weight); }}
           onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
  </div>
  {#if open}
    <div class="cat-body" style="display:block">
      <p class="reachline"><b>{reach.toFixed(0)}%</b> of project pieces have a counted layer within the distance
        <span class="track"><span class="fill" style="width:{reach}%"></span></span></p>
      <div class="row2">
        <div><span data-tip="The most layers that can count in this category for one piece.">Max out layers</span>
          <div class="seg sm">{#each layers as _, i}<button aria-pressed={st.maxout === i + 1} onclick={() => (st.maxout = i + 1)}>{i + 1}</button>{/each}</div></div>
        <div>Search distance, ft
          <div class="seg sm">{#each buffers as b}<button aria-pressed={st.buffer === b} onclick={() => (st.buffer = b)}>{b}</button>{/each}</div></div>
      </div>
      <div class="lcap">Layers: checked ones count ({used} of {layers.length}), the eye draws them on the map</div>
      <ul class="lnames">
        {#each layers as l}
          <li><div class="lrow" class:off={!app.counts[l]}>
            <label><input type="checkbox" bind:checked={app.counts[l]} /><span title={d.layerName[l]}>{d.layerName[l]}</span></label>
            <button class="eye sm" aria-pressed={app.shown[l]} aria-label="Show {d.layerName[l]} on the map" onclick={() => (app.shown[l] = !app.shown[l])}><Icon name="eye" size={16} /></button>
            {#if app.shown[l]}
              <div class="opa">Opacity
                <div class="seg sm">{#each [0.3, 0.6, 1] as o}<button aria-pressed={app.opacity[l] === o} onclick={() => (app.opacity[l] = o)}>{Math.round(o * 100)}%</button>{/each}</div>
              </div>
            {/if}
          </div></li>
        {/each}
      </ul>
    </div>
  {/if}
</li>
