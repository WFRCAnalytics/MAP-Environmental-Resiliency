<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { MODES, MODE_SHORT, RANK_OPTS, FT_PER_MILE } from '../lib/constants';
  import Icon from './Icon.svelte';
  import ProjectDetail from './ProjectDetail.svelte';

  const d = app.data!;
  const fmt = (x: number, dd = 1) => x.toLocaleString('en-US', { minimumFractionDigits: dd, maximumFractionDigits: dd });
  const count = (m: string) => (m === 'All' ? d.projects.length : d.projects.filter((p) => p.mode === m).length);
  const modeTips: Record<string, string> = { All: 'All project types', Highway: 'Road projects', Transit: 'Transit projects', 'Active Transportation': 'Active transportation projects' };
</script>

<aside class="panel right" aria-label="Projects">
  {#if app.selected !== null}
    <ProjectDetail />
  {:else}
    <div class="pn-head"><h2>Projects</h2><span class="chip">{app.ranking.count.toLocaleString()} match</span></div>
    <p class="pn-sub">Ranked by {app.rankBy === 'length' ? 'the miles' : 'the share of each project\'s length'} in the classes you choose below. Select one to see why it scores as it does.</p>
    <div class="pj-ctl">
      <div class="seg modes" role="group" aria-label="Project type">
        {#each MODES as m}
          <button aria-pressed={app.mode === m[0]} data-tip={modeTips[m[0]]} onclick={() => (app.mode = m[0])}>
            <Icon name={m[2]} size={19} /><span>{m[1]}</span><small>{count(m[0])}</small>
          </button>
        {/each}
      </div>
      <div class="rk">
        <div class="seg sm" role="group" aria-label="Rank projects by">
          <button aria-pressed={app.rankBy === 'length'} data-tip="Rank by the miles in the chosen classes" onclick={() => (app.rankBy = 'length')}>Miles</button>
          <button aria-pressed={app.rankBy === 'percent'} data-tip="Rank by the share of each project's own length in the chosen classes" onclick={() => (app.rankBy = 'percent')}>Percent</button>
        </div>
        <button class="btn-line rep" onclick={() => (app.reportOpen = true)} data-tip="Table of every ranked project with the miles near each category"><Icon name="table" size={16} /><span>Full report</span></button>
      </div>
      <div><label for="rankby">{app.rankBy === 'length' ? 'Count miles that are' : 'Share of length that is'}</label>
        <select class="sel" id="rankby" bind:value={app.rankBin}>{#each RANK_OPTS as o, i}<option value={i}>{o}</option>{/each}</select></div>
    </div>
    <ol id="rank">
      {#each app.ranking.rows as r, k (r.p)}
        {@const p = d.projects[r.p]}
        <li><button onclick={() => app.select(r.p, true)}>
          <span class="n">{k + 1}</span><span class="t">{p.name}</span>
          <span class="a">{#if p.miles === 0}point{:else if app.rankBy === 'percent'}{fmt(r.pct * 100, 0)}<small>%</small>{:else}{fmt(r.cum / FT_PER_MILE, 2)}<small>mi</small>{/if}</span>
          <span class="m">{p.county || 'County not listed'}, {p.mode}{p.miles ? ', ' + (app.rankBy === 'percent' ? fmt(r.cum / FT_PER_MILE, 2) + ' of ' : '') + fmt(r.tot / FT_PER_MILE, 1) + ' mi' + (app.rankBy === 'percent' ? '' : ' total') : ''}</span>
          <span class="sbar">{#each app.palette as c, b}{@const w = (app.projBin[r.p * 6 + b] / r.tot) * 100}{#if w > 0}<span style="flex:{w} 1 0;background:{c}"></span>{/if}{/each}</span>
        </button></li>
      {:else}
        <li class="empty"><b>No projects in these classes</b>Raise a weight, widen the search distance or choose a lower class.</li>
      {/each}
    </ol>
    <p class="src">Source: WFRC 2027 RTP project lists. <button class="src-link" onclick={() => (app.methodsOpen = true)}>About this score</button></p>
  {/if}
</aside>
