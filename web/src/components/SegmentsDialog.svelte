<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { segmentTable, exportSegmentsCsv, copySegments } from '../lib/exporters';
  import { BIN_NAMES, CAT_SHORT } from '../lib/constants';
  import Icon from './Icon.svelte';
  import CatIcon from './CatIcon.svelte';

  let dlg: HTMLDialogElement;
  $effect(() => { if (app.segTableOpen && !dlg.open) dlg.showModal(); else if (!app.segTableOpen && dlg.open) dlg.close(); });
  const d = app.data!, cats = d.categories;
  let p = $derived(app.selected);
  let t = $derived(app.segTableOpen && p !== null ? segmentTable(p) : null);
  const num = (v: unknown, dd = 2) => (typeof v === 'number' ? v.toLocaleString('en-US', { maximumFractionDigits: dd }) : String(v));
  /** dark text on the light class colors, light text on the dark ones */
  const ink = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150 ? '#0b1f29' : '#ffffff'; };
  function pick(i: number) { app.selectPiece(i); app.segTableOpen = false; }
</script>

<dialog class="report wide" bind:this={dlg} onclose={() => (app.segTableOpen = false)} aria-labelledby="seg-h">
  <div class="dh2">
    <div><h2 id="seg-h">{p !== null ? d.projects[p].name : ''}: segments</h2>
      <p class="rep-sub">{p !== null ? d.projects[p].id : ''}, {t?.rows.length ?? 0} {t?.rows.length === 1 ? 'piece' : 'pieces'}. Each score is out of the category's weight. Choose a row to show that piece on the map.</p></div>
    <div class="rep-act">
      <button class="btn-ghost" onclick={() => p !== null && copySegments(p)}><Icon name="copy" size={16} /><span>Copy table</span></button>
      <button class="btn-ghost" onclick={() => p !== null && exportSegmentsCsv(p)}><Icon name="download" size={16} /><span>CSV</span></button>
      <button class="btn-ghost" onclick={() => (app.segTableOpen = false)} aria-label="Close"><Icon name="x" size={16} /><span>Close</span></button>
    </div>
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="rep-wrap" tabindex="0" role="region" aria-label="Segment table, scrolls">
    {#if t}
      <table>
        <thead>
          <tr><th class="n stick">Segment</th><th class="n">Length (ft)</th><th class="n">% of highest</th><th class="n">Score</th>
            {#each cats as c}<th class="cat" title={c.name}><CatIcon code={c.category} size={24} /><span>{CAT_SHORT[c.category] ?? c.name}</span></th>{/each}</tr>
          <tr class="set"><td colspan="3"></td><td class="n">Weight</td>{#each cats as c}<td class="c">{app.cat[c.category].weight}</td>{/each}</tr>
          <tr class="set"><td colspan="3"></td><td class="n">Distance (ft)</td>{#each cats as c}<td class="c">{app.cat[c.category].buffer}</td>{/each}</tr>
          <tr class="set"><td colspan="3"></td><td class="n">Max out</td>{#each cats as c}<td class="c">{app.cat[c.category].maxout}</td>{/each}</tr>
        </thead>
        <tbody>
          {#each t.rows as r}
            {@const b = app.scores!.bin[r.i]}
            <tr class="pick" class:sel={app.piece === r.i} onclick={() => pick(r.i)}>
              <td class="n stick"><button class="rowbtn" aria-label="Show segment {r.cells[0]} on the map">{r.cells[0]}</button></td>
              <td class="n">{num(r.cells[1], 0)}</td>
              <td class="n"><span class="cls" style="background:{app.palette[b]};color:{ink(app.palette[b])}" title={BIN_NAMES[b]}>{num(r.cells[2], 1)}%</span></td>
              <td class="n">{num(r.cells[3])}</td>
              {#each cats as _, c}<td class="c" class:z={r.cells[4 + c] === ''}>{r.cells[4 + c] === '' ? '–' : num(r.cells[4 + c])}</td>{/each}</tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </div>
</dialog>
