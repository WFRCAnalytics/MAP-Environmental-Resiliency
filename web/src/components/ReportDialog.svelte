<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { reportTable, exportReportCsv, copyReport } from '../lib/exporters';
  import { CAT_SHORT, MODE_SHORT, TOPN_LABELS, VIEW_NAMES } from '../lib/constants';
  import Select from './Select.svelte';
  import { money } from '../lib/format';
  import Icon from './Icon.svelte';
  import CatIcon from './CatIcon.svelte';

  let dlg: HTMLDialogElement;
  $effect(() => { if (app.reportOpen && !dlg.open) dlg.showModal(); else if (!app.reportOpen && dlg.open) dlg.close(); });
  // built only while open: a few hundred rows of ten numbers
  let t = $derived(app.reportOpen ? reportTable() : null);
  const cats = app.data!.categories;
  const fmt = (v: unknown) => (typeof v === 'number' ? v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : String(v));
</script>

<dialog class="report wide" bind:this={dlg} onclose={() => (app.reportOpen = false)} aria-labelledby="rep-h">
  <div class="dh2">
    <div><h2 id="rep-h">Projects and the miles near each category</h2>
      <p class="rep-sub">{t?.rows.length.toLocaleString() ?? 0} of {app.ranking.count.toLocaleString()} {app.mode === 'All' ? '' : (MODE_SHORT[app.mode] ?? app.mode).toLowerCase() + ' '}projects, ranked by {app.rankBy === 'length' ? 'miles' : 'percent'} in the classes you chose ({VIEW_NAMES[app.classView]} view). Each number is the counted miles of the project that have a checked layer of that category within its search distance.</p></div>
    <div class="rep-act">
      <div class="rep-n"><label for="repn">Show</label><Select id="repn" options={TOPN_LABELS} bind:value={app.reportN} label="How many projects the report lists" /></div>
      <button class="btn-ghost" onclick={copyReport}><Icon name="copy" size={16} /><span>Copy table</span></button>
      <button class="btn-ghost" onclick={exportReportCsv}><Icon name="download" size={16} /><span>CSV</span></button>
      <button class="btn-ghost" onclick={() => (app.reportOpen = false)} aria-label="Close"><Icon name="x" size={16} /><span>Close</span></button>
    </div>
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="rep-wrap" tabindex="0" role="region" aria-label="Report table, scrolls">
    {#if t}
      <table>
        <thead>
          <tr><th class="r">Rank</th><th>Plan ID</th><th class="stick">Project</th><th>Mode</th><th class="n">Cost</th><th class="n">Counted miles</th>
            {#each cats as c}<th class="cat" title={c.name}><CatIcon code={c.category} size={24} /><span>{CAT_SHORT[c.category] ?? c.name}</span></th>{/each}</tr>
          <tr class="set"><td colspan="5"></td><td class="n">Weight</td>{#each cats as c}<td class="c">{app.cat[c.category].weight}</td>{/each}</tr>
          <tr class="set"><td colspan="5"></td><td class="n">Distance (ft)</td>{#each cats as c}<td class="c">{app.cat[c.category].buffer}</td>{/each}</tr>
          <tr class="set"><td colspan="5"></td><td class="n">Max out</td>{#each cats as c}<td class="c">{app.cat[c.category].maxout}</td>{/each}</tr>
        </thead>
        <tbody>
          {#each t.rows as r}
            <tr><td class="r">{r[0]}</td><td>{r[1]}</td><td class="nm stick">{r[2]}{#if r[3] && r[4]}<small class="ftl">from {r[3]} to {r[4]}</small>{/if}</td><td>{r[5]}</td><td class="n">{typeof r[7] === 'number' ? money(r[7]) : '–'}</td><td class="n">{typeof r[8] === 'number' ? fmt(r[8]) : r[8]}</td>
              {#each cats as _, c}<td class="c" class:z={r[9 + c] === ''}>{r[9 + c] === '' ? '–' : fmt(r[9 + c])}</td>{/each}</tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </div>
</dialog>
