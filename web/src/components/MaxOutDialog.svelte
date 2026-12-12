<script lang="ts">
  import { app } from '../lib/app.svelte';
  import Icon from './Icon.svelte';

  let dlg: HTMLDialogElement;
  $effect(() => { if (app.maxoutOpen && !dlg.open) dlg.showModal(); else if (!app.maxoutOpen && dlg.open) dlg.close(); });

  const d = app.data!;
  const key = $derived(app.maxoutCat ?? d.categories[0].category);
  const cat = $derived(d.categories.find((c) => c.category === key)!);
  const st = $derived(app.cat[key]);
  const n = $derived(d.layersByCat[key].filter((l) => app.counts[l]).length);
  const rows = $derived(Array.from({ length: n + 1 }, (_, k) => {
    const div = Math.min(st.maxout, n), on = div ? (Math.min(k, st.maxout) / div) * st.weight : 0;
    const off = n ? (k / n) * st.weight : 0;
    return { k, on, off };
  }));
  const W = 420, H = 150, L = 34, R = 10, T = 10, B = 24;
  const x = $derived((k: number) => L + (n ? k / n : 0) * (W - L - R));
  const y = $derived((v: number) => T + (1 - (st.weight ? v / st.weight : 0)) * (H - T - B));
  const pts = (f: 'on' | 'off') => rows.map((r) => `${x(r.k).toFixed(1)},${y(r[f]).toFixed(1)}`).join(' ');
</script>

<dialog bind:this={dlg} onclose={() => (app.maxoutOpen = false)} aria-labelledby="mo-h">
  <div class="dh2"><h2 id="mo-h">What max out does</h2><button class="btn-ghost" onclick={() => (app.maxoutOpen = false)}><Icon name="x" size={16} /><span>Close</span></button></div>
  <div class="db">
    <p>A category scores by how many of its layers are near a piece. Max out is the number of layers after which more layers add nothing. With a max out of {st.maxout}, a piece near {st.maxout} layers already gets the full {st.weight} points of {cat.name}.</p>
    <svg viewBox="0 0 {W} {H}" role="img" aria-label="Category score against the number of layers near the piece" class="mo">
      <line x1={L} y1={H - B} x2={W - R} y2={H - B} class="ax" /><line x1={L} y1={T} x2={L} y2={H - B} class="ax" />
      <polyline points={pts('off')} class="off" /><polyline points={pts('on')} class="on" />
      {#each rows as r}<text x={x(r.k)} y={H - 8} text-anchor="middle">{r.k}</text>{/each}
      <text x={L - 5} y={T + 4} text-anchor="end">{st.weight}</text><text x={L - 5} y={H - B} text-anchor="end">0</text>
    </svg>
    <p class="key"><i class="on"></i>With max out {st.maxout} <i class="off"></i>Without a max out (every layer counts)</p>
    <p>Layers near the piece, left to right. Why it matters: {cat.name} has {n} layers checked. Without a max out, a piece near several overlapping layers would outrank a piece near the few that matter most.</p>
    <p class="note2">The 2023 map offered this setting too, but its code read the choice wrongly for categories with many layers, so the cap never applied there. 2027 applies the setting you choose, with 4 as the default for every category.</p>
  </div>
</dialog>
