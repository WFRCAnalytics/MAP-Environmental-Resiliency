<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { BIN_NAMES, MODE_SHORT } from '../lib/constants';
  import Icon from './Icon.svelte';
  import ProbeList from './ProbeList.svelte';
  import { fromTo, money } from '../lib/format';

  const d = app.data!;
  const fmt = (x: number, dd = 1) => x.toLocaleString('en-US', { minimumFractionDigits: dd, maximumFractionDigits: dd });
  let p = $derived(app.selected!);
  let pr = $derived(d.projects[p]);
  let bins = $derived(Array.from({ length: 6 }, (_, b) => app.projBin[p * 6 + b]));
  let tot = $derived(bins.reduce((a, b) => a + b, 0));
  let top3 = $derived(bins[0] + bins[1] + bins[2]);

  /** the whole project: per category the share of its pieces with a counted layer in reach, and the nearest feature of each layer */
  let why = $derived.by(() => {
    const sc = app.scores;
    if (!sc) return null;
    let n = 0;
    const hits: Record<string, number> = {}, near: Record<string, number> = {};
    for (const c of d.categories) hits[c.category] = 0;
    for (const l of d.layers) near[l.layer] = -1;
    for (let i = 0; i < d.seg.n; i++) {
      if (d.seg.plan[i] !== p) continue;
      n++;
      for (const c of d.categories) if (sc.hit[c.category][i]) hits[c.category]++;
      for (const l of d.layers) { const v = d.seg.d[l.layer][i]; if (v >= 0 && (near[l.layer] < 0 || v < near[l.layer])) near[l.layer] = v; }
    }
    const cats = d.categories.map((c) => ({ name: c.name, key: c.category, share: n ? hits[c.category] / n : 0, w: app.cat[c.category].weight }));
    const layers = d.layers.filter((l) => near[l.layer] >= 0).map((l) => ({ name: l.name, ft: near[l.layer], ok: app.counts[l.layer] && near[l.layer] < app.cat[l.category].buffer }))
      .sort((a, b) => a.ft - b.ft).slice(0, 8);
    return { cats, layers };
  });

  /** the selected piece: per category, how many layers count and which are nearest */
  let piece = $derived.by(() => {
    const i = app.piece, sc = app.scores;
    if (i === null || !sc) return null;
    const rows = d.categories.map((c) => {
      const st = app.cat[c.category], L = d.layersByCat[c.category], used = L.filter((l) => app.counts[l]);
      const hits = used.filter((l) => { const v = d.seg.d[l][i]; return v >= 0 && v < st.buffer; }).length;
      const counted = Math.min(hits, st.maxout), div = Math.min(st.maxout, used.length);
      const near = L.filter((l) => d.seg.d[l][i] >= 0).sort((a, b) => d.seg.d[a][i] - d.seg.d[b][i]).slice(0, 3)
        .map((l) => ({ name: d.layerName[l], ft: d.seg.d[l][i], ok: d.seg.d[l][i] < st.buffer && app.counts[l] }));
      return { name: c.name, weight: st.weight, got: div ? (counted / div) * st.weight : 0, pct: div ? (counted / div) * 100 : 0, near };
    });
    return { i, rows, share: sc.share[i], bin: sc.bin[i] };
  });
</script>

<div class="pdetail">
  <div class="pin">
  <div class="ptop">
    <button class="btn-line" onclick={() => app.clearSelection()}><Icon name="back" size={16} />All projects</button>
    <div class="pacts">
      <button class="btn-line" aria-label="Zoom to project" data-tip="Zoom the map to this project" onclick={() => app.zoomTo(p)}><Icon name="focus" size={16} />Zoom</button>
      <button class="btn-line" data-tip="Segment table: every piece of this project with its score in each category" onclick={() => (app.segTableOpen = true)}><Icon name="table" size={16} />Segments</button>
    </div>
  </div>
  <div class="dh"><h3>{pr.name}</h3>{#if fromTo(pr)}<p class="ftl">{fromTo(pr)}</p>{/if}</div>
  <div class="dsec">
    <div class="thead"><span>Length by class</span><b>{tot ? fmt((top3 / tot) * 100, 0) : 0}% in the top three</b></div>
    <div class="sbar">{#each app.palette as c, b}{@const w = tot ? (bins[b] / tot) * 100 : 0}{#if w > 0}<span style="flex:{w} 1 0;background:{c}"></span>{/if}{/each}</div>
    <div class="snames"><span>Highest</span><span>No impact</span></div>
  </div>
  </div>
  <div class="scroll">
  <div class="chips">
    <span class="chip">{MODE_SHORT[pr.mode] ?? pr.mode}</span>
    {#if pr.county}<span class="chip">{pr.county}</span>{/if}
    {#if pr.phase}<span class="chip">Phase {pr.phase}</span>{/if}
    {#if pr.cost}<span class="chip" data-tip="Project cost from the RTP project list">{money(pr.cost)}</span>{/if}
    {#if pr.improvement}<span class="chip">{pr.improvement}</span>{/if}
  </div>
  <div class="hero"><b>{pr.miles ? fmt(pr.miles, 1) : '1'}</b><small>{pr.miles ? 'miles of line' : 'point project'}</small></div>
  {#if piece}
    <div class="dsec">
      <div class="thead"><span>Selected piece, {d.seg.kind[piece.i] ? 'point project' : fmt(d.seg.geo[piece.i], 0) + ' ft'}</span><b>{fmt(piece.share * 100, 0)}% of highest</b></div>
      <span class="cls-pill"><i style="background:{app.palette[piece.bin]};box-shadow:0 0 0 1px var(--border)"></i>{BIN_NAMES[piece.bin]}</span>
      <div style="height:6px"></div>
      {#each piece.rows as r}
        <div class="crow" class:zero={!r.pct}>
          <div class="l"><b>{r.name}</b><span>{fmt(r.got, 1)} of {r.weight}</span></div>
          <span class="tr"><span class="fl" style="width:{r.pct}%"></span></span>
          {#if r.near.length}<p class="near">{#each r.near as n, k}{#if !n.ok}<s>{n.name} {n.ft === 0 ? 'touches' : n.ft.toLocaleString() + ' ft'}</s>{:else}{n.name} {n.ft === 0 ? 'touches' : n.ft.toLocaleString() + ' ft'}{/if}{k < r.near.length - 1 ? ', ' : ''}{/each}</p>{/if}
        </div>
      {/each}
      {#if app.probe?.hit && app.probe.items.length}
        <details class="lh"><summary>Layers at the clicked point ({app.probe.items.length})</summary><ProbeList probe={app.probe} /></details>
      {/if}
    </div>
  {:else if why}
    <div class="dsec">
      <div class="thead"><span>Why this score <button class="help" aria-label="What the bars show" data-tip="Each bar is the share of this project's pieces that have a counted layer of the category within its search distance. Select a piece on the map to see exactly which layers drive its score.">?</button></span></div>
      {#each why.cats as r}
        <div class="crow" class:zero={!r.share}>
          <div class="l"><b>{r.name}</b><span>{Math.round(r.share * 100)}%{r.w === 0 ? ', weight 0' : ''}</span></div>
          <span class="tr"><span class="fl" style="width:{r.share * 100}%"></span></span>
        </div>
      {/each}
    </div>
    <div class="dsec">
      <div class="thead"><span>Nearest features</span></div>
      <ul class="nearl">{#each why.layers as l}<li class:no={!l.ok}><span>{l.name}</span><b>{l.ft === 0 ? 'touches' : l.ft.toLocaleString() + ' ft'}</b></li>{/each}</ul>
      <p class="dnote2">Shortest distance from any piece of the project. Struck-through layers are outside the search distance or switched off.</p>
    </div>
  {/if}
  </div>
</div>
