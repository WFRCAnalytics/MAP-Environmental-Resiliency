<script lang="ts">
  import { app } from '../lib/app.svelte';
  import type { Category } from '../lib/types';
  import { CAT_COL } from '../lib/constants';
  import Icon from './Icon.svelte';
  import Distance from './Distance.svelte';

  let { c }: { c: Category } = $props();
  const d = app.data!;
  let layers = $derived(d.layersByCat[c.category]);
  let st = $derived(app.cat[c.category]);
  let open = $derived(!!app.openCats[c.category]);
  let used = $derived(layers.filter((l) => app.counts[l]).length);
  let allShown = $derived(layers.every((l) => app.shown[l]));
  let reach = $derived((app.scores?.reach[c.category] ?? 0) * 100);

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
  // a click that follows a press was already handled by the press; one without a press (keyboard) toggles here
  const key = (e: MouseEvent, prop: 'counts' | 'shown', l: string) => { if (performance.now() - lastDown < 700) e.preventDefault(); else app[prop][l] = !app[prop][l]; };
  const setAll = (prop: 'counts' | 'shown', v: boolean) => layers.forEach((l) => (app[prop][l] = v));
</script>

<li class="cat" class:open>
  <div class="cat-top">
    <button class="chev" aria-expanded={open} aria-label="Details for {c.name}" onclick={() => (app.openCats[c.category] = !open)}><Icon name="chev" size={14} /></button>
    <div class="cname"><span class="cico" style="color:{CAT_COL[c.category]}"><Icon name={c.category} size={18} /></span><span>{c.name}</span></div>
    <button class="eye sm" aria-pressed={allShown} data-tip="Show or hide this category's layers on the map" aria-label="Show all {c.name} layers on the map"
            onclick={() => layers.forEach((l) => (app.shown[l] = !allShown))}><Icon name={allShown ? 'eye' : 'eye-off'} size={16} /></button>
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
        <div><span class="lbl">Max out layers <button class="help" aria-label="What is max out?" data-tip="The most layers in this category that can count for one piece. Select for a picture." onclick={() => { app.maxoutCat = c.category; app.maxoutOpen = true; }}>?</button></span>
          <div class="step" role="group" aria-label="Max out layers for {c.name}">
            <button aria-label="One fewer" disabled={st.maxout <= 1} onclick={() => (st.maxout = Math.max(1, st.maxout - 1))}>&minus;</button>
            <input type="number" inputmode="numeric" min="1" max={layers.length} step="1" value={st.maxout} aria-label="Max out layers, 1 to {layers.length}"
                   onfocus={(e) => e.currentTarget.select()}
                   oninput={(e) => { const v = e.currentTarget.valueAsNumber; if (Number.isFinite(v)) st.maxout = Math.min(layers.length, Math.max(1, Math.round(v))); }}
                   onchange={(e) => { e.currentTarget.value = String(st.maxout); }} />
            <button aria-label="One more" disabled={st.maxout >= layers.length} onclick={() => (st.maxout = Math.min(layers.length, st.maxout + 1))}>+</button>
            <span class="of">of {layers.length} {layers.length === 1 ? 'layer' : 'layers'}</span>
          </div></div>
      </div>
      <div class="catdist"><span class="lbl">Search distance for {c.name}</span>
        <Distance compact value={st.buffer} label="Search distance for {c.name}" onchange={(v) => (st.buffer = v)} /></div>
      <div class="lcap">Layers ({used} of {layers.length} count){#if layers.length > 2}<button class="help" aria-label="Switching several layers" data-tip="Checked layers count toward the score; the eye draws a layer on the map. Press on a checkbox or eye and drag down the list to switch several at once.">?</button>{/if}</div>
      {#if layers.length > 1}
        <div class="lbulk">
          <span>Count <button onclick={() => setAll('counts', true)}>all</button><button onclick={() => setAll('counts', false)}>none</button></span>
          <span>On map <button onclick={() => setAll('shown', true)}>all</button><button onclick={() => setAll('shown', false)}>none</button></span>
        </div>
      {/if}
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
  {/if}
</li>
