<script lang="ts">
  // Detail card for one category, floating beside the left panel: weight, search distance (dimmed while it follows the
  // all-categories distance, blue once it is the category's own), max out and the layers (counts in the score, shown on the map).
  import { app } from '../lib/app.svelte';
  import { CAT_COL } from '../lib/constants';
  import Icon from './Icon.svelte';
  import CatIcon from './CatIcon.svelte';
  import Distance from './Distance.svelte';

  const d = app.data!;
  const code = $derived(app.detailCat);
  const c = $derived(code ? d.categories.find((x) => x.category === code) ?? null : null);
  const layers = $derived(code ? d.layersByCat[code] ?? [] : []);
  const st = $derived(code ? app.cat[code] : null);
  const reach = $derived(code ? (app.scores?.reach[code] ?? 0) * 100 : 0);
  const used = $derived(layers.filter((l) => app.counts[l]).length);

  // Press on a checkbox or eye and drag down the list: every row it passes gets the same new state as the first one
  // (like painting cells). A plain click is the one-row case. Keyboard use (click with no pointer) toggles as usual.
  let list: HTMLUListElement | undefined = $state();
  let painting = $state(false);
  let paint: { prop: 'counts' | 'shown'; value: boolean } | null = null;
  let lastDown = 0;
  function down(e: PointerEvent, prop: 'counts' | 'shown', l: string) {
    if (e.button !== 0) return;
    lastDown = performance.now();
    e.preventDefault();
    paint = { prop, value: !app[prop][l] };
    app[prop][l] = paint.value; painting = true;
    addEventListener('pointermove', move);
    addEventListener('pointerup', up, { once: true });
    addEventListener('pointercancel', up, { once: true });
  }
  function move(e: PointerEvent) {
    if (!paint) return;
    const row = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-l]');
    if (row && list?.contains(row)) app[paint.prop][row.dataset.l!] = paint.value;
  }
  function up() { paint = null; painting = false; removeEventListener('pointermove', move); }
  const key = (e: MouseEvent, prop: 'counts' | 'shown', l: string) => { if (performance.now() - lastDown < 700) e.preventDefault(); else app[prop][l] = !app[prop][l]; };
  const setAll = (prop: 'counts' | 'shown', v: boolean) => layers.forEach((l) => (app[prop][l] = v));
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && app.detailCat && !app.methodsOpen && !app.maxoutOpen && !app.reportOpen && !app.segTableOpen) app.detailCat = null; }} />

{#if c && st && code}
  <section class="cdet" aria-label="{c.name} settings" style="--cc:{CAT_COL[code]}">
    <header class="cd-h"><CatIcon {code} size={32} /><h3>{c.name}</h3>
      <button class="icon-btn" aria-label="Close" onclick={() => (app.detailCat = null)}><Icon name="x" size={16} /></button></header>
    <div class="cd-b">
      <div class="cd-sec">
        <div class="cd-l">Weight</div>
        <div class="cd-wt">
          <input type="range" class="rng" min="0" max="10" step="1" value={st.weight} style="--p:{st.weight * 10}%" aria-label="Weight of {c.name}, slider"
                 oninput={(e) => (st.weight = +e.currentTarget.value)} />
          <input class="wval" type="number" inputmode="numeric" min="0" max="10" step="1" value={st.weight} aria-label="Weight of {c.name}, 0 to 10"
                 onfocus={(e) => e.currentTarget.select()}
                 oninput={(e) => { const v = e.currentTarget.valueAsNumber; if (Number.isFinite(v)) st.weight = Math.min(10, Math.max(0, Math.round(v))); }}
                 onchange={(e) => { e.currentTarget.value = String(st.weight); }}
                 onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        </div>
      </div>
      <div class="cd-sec">
        <div class="cd-l">Search distance
          {#if st.own}<span class="cd-s own">Own distance</span>{:else}<span class="cd-s">Same as all categories</span>{/if}</div>
        <Distance compact dim={!st.own} ghost={st.own ? app.buffer : undefined} value={st.buffer} label="Search distance for {c.name}" onchange={(v) => app.setCatBuffer(code, v)} />
        <div class="cd-n">
          {#if st.own}
            <span>The grey tick is the all-categories value, {app.buffer.toLocaleString()} ft.</span>
            <button class="cd-btn" onclick={() => app.followBuffer(code)}>Use {app.buffer.toLocaleString()} ft</button>
          {:else}
            <span>Drag the slider or type a value to give this category its own.</span>
          {/if}
        </div>
      </div>
      <div class="cd-sec cd-row">
        <div class="cd-l">Max out <span class="cd-of">of {layers.length} {layers.length === 1 ? 'layer' : 'layers'}</span>
          <button class="help" aria-label="What is max out?" data-tip="The most layers in this category that can count for one piece. Select for a picture." onclick={() => { app.maxoutCat = code; app.maxoutOpen = true; }}>?</button></div>
        <div class="step" role="group" aria-label="Max out layers for {c.name}">
          <button aria-label="One fewer" disabled={st.maxout <= 1} onclick={() => (st.maxout = Math.max(1, st.maxout - 1))}>&minus;</button>
          <input type="number" inputmode="numeric" min="1" max={layers.length} step="1" value={st.maxout} aria-label="Max out layers, 1 to {layers.length}"
                 onfocus={(e) => e.currentTarget.select()}
                 oninput={(e) => { const v = e.currentTarget.valueAsNumber; if (Number.isFinite(v)) st.maxout = Math.min(layers.length, Math.max(1, Math.round(v))); }}
                 onchange={(e) => { e.currentTarget.value = String(st.maxout); }} />
          <button aria-label="One more" disabled={st.maxout >= layers.length} onclick={() => (st.maxout = Math.min(layers.length, st.maxout + 1))}>+</button>
        </div>
      </div>
      <div class="cd-sec cd-lay">
        <div class="cd-lh"><span>Layers ({used} of {layers.length} count)</span>
          {#if layers.length > 1}<span class="cd-bulk">Count <button onclick={() => setAll('counts', true)}>all</button><button onclick={() => setAll('counts', false)}>none</button>
            &nbsp; Map <button onclick={() => setAll('shown', true)}>all</button><button onclick={() => setAll('shown', false)}>none</button></span>{/if}</div>
        <ul class="lnames" class:painting bind:this={list}>
          {#each layers as l}
            {@const sh = app.layerShare[l] ?? 0}
            {@const flat = sh > 0.9 || sh < 0.01}
            <li><div class="lrow" class:off={!app.counts[l]} data-l={l}>
              <label onpointerdown={(e) => down(e, 'counts', l)}><input type="checkbox" checked={app.counts[l]} onclick={(e) => key(e, 'counts', l)} /><span title={d.layerName[l]}>{d.layerName[l]}</span></label>
              <span class="lm" class:flat data-tip={flat ? (sh > 0.9 ? 'At this distance the layer is near almost every project, so it cannot tell them apart.' : 'At this distance the layer is near almost no project, so it hardly changes any ranking.') : 'Share of line pieces with this layer within the search distance.'}><i style="width:{sh * 100}%"></i><b>{sh < 0.005 ? '<1' : Math.round(sh * 100)}%</b></span>
              <button class="eye sm" aria-pressed={app.shown[l]} aria-label="Show {d.layerName[l]} on the map" onpointerdown={(e) => down(e, 'shown', l)} onclick={(e) => key(e, 'shown', l)}><Icon name={app.shown[l] ? 'eye' : 'eye-off'} size={16} /></button>
              {#if app.shown[l]}
                <div class="opa"><span>Opacity</span>
                  <input type="range" class="rng" min="10" max="100" step="5" value={Math.round(app.opacity[l] * 100)} style="--p:{((Math.round(app.opacity[l] * 100) - 10) / 90) * 100}%"
                         aria-label="Opacity of {d.layerName[l]}" oninput={(e) => (app.opacity[l] = e.currentTarget.valueAsNumber / 100)} />
                  <output>{Math.round(app.opacity[l] * 100)}%</output></div>
              {/if}
            </div></li>
          {/each}
        </ul>
      </div>
      <p class="cd-reach"><b>{reach.toFixed(0)}%</b> of project pieces have a counted layer within the distance.</p>
    </div>
  </section>
{/if}
