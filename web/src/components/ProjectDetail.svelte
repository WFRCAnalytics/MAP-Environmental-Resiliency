<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { BIN_NAMES, MODE_SHORT } from '../lib/constants';
  import Icon from './Icon.svelte';

  const d = app.data!;
  const fmt = (x: number, dd = 1) => x.toLocaleString('en-US', { minimumFractionDigits: dd, maximumFractionDigits: dd });
  let p = $derived(app.selected!);
  let pr = $derived(d.projects[p]);
  let bins = $derived(Array.from({ length: 6 }, (_, b) => app.projBin[p * 6 + b]));
  let tot = $derived(bins.reduce((a, b) => a + b, 0));
  let top3 = $derived(bins[0] + bins[1] + bins[2]);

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
  <button class="btn-line back" onclick={() => app.clearSelection()}><Icon name="back" size={16} />All projects</button>
  <div class="dh"><h3>{pr.name}</h3></div>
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
    </div>
  {:else}
    <div class="dnote"><Icon name="cursor" /><span>Select a piece of the project on the map to see which layers drive its score.</span></div>
  {/if}
  <div class="dfoot"><button class="btn-line" onclick={() => app.zoomTo(p)}><Icon name="pin" size={16} />Zoom to project</button>
    <button class="btn-line" onclick={() => (app.segTableOpen = true)} data-tip="Every piece of this project with its score in each category"><Icon name="table" size={16} />Segment table</button></div>
  </div>
</div>
