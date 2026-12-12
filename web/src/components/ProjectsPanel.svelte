<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { MODES, MODE_SHORT, RANK_OPTS, FT_PER_MILE, TOPN_LABELS } from '../lib/constants';
  import Icon from './Icon.svelte';
  import ProjectDetail from './ProjectDetail.svelte';
  import Select from './Select.svelte';
  import { fromTo, money } from '../lib/format';

  const d = app.data!;
  const fmt = (x: number, dd = 1) => x.toLocaleString('en-US', { minimumFractionDigits: dd, maximumFractionDigits: dd });
  const count = (m: string) => (m === 'All' ? d.projects.length : d.projects.filter((p) => p.mode === m).length);
  const modeTips: Record<string, string> = { All: 'All project types', Highway: 'Road projects', Transit: 'Transit projects', 'Active Transportation': 'Active transportation projects' };
</script>

<aside class="panel right" aria-label="Projects">
  {#if app.selected !== null}
    <ProjectDetail />
  {:else}
    <div class="pin">
    <div class="pn-head"><h2 class="ttl">Projects <button class="help" aria-label="How projects are ranked" data-tip="Ranked by {app.rankBy === 'length' ? 'the miles' : 'the share of each project\'s length'} in the classes you choose. Select a project to see why it scores as it does.">?</button></h2><span class="chip">{app.ranking.count.toLocaleString()} match</span></div>
    <div class="pj-ctl">
      <div class="seg modes" role="group" aria-label="Project type">
        {#each MODES as m}
          <button aria-pressed={app.mode === m[0]} data-tip={modeTips[m[0]]} onclick={() => (app.mode = m[0])}>
            <Icon name={m[2]} size={19} /><span>{m[1]}</span><small>{count(m[0])}</small>
          </button>
        {/each}
      </div>
      <div class="rk">
        <div class="rkl"><span id="rk-l">Rank by</span>
        <div class="seg sm" role="group" aria-labelledby="rk-l">
          <button aria-pressed={app.rankBy === 'length'} data-tip="Rank by the miles in the chosen classes" onclick={() => (app.rankBy = 'length')}>Miles</button>
          <button aria-pressed={app.rankBy === 'percent'} data-tip="Rank by the share of each project's own length in the chosen classes" onclick={() => (app.rankBy = 'percent')}>Percent</button>
        </div>
        </div>
        <button class="btn-line rep" onclick={() => (app.reportOpen = true)} data-tip="Table of every ranked project with the miles near each category"><Icon name="table" size={16} /><span>Full report</span></button>
      </div>
      <div class="pj-sel">
        <div><label for="rankby" id="rankby-l">{app.rankBy === 'length' ? 'Count miles that are' : 'Share of length that is'}</label>
          <Select id="rankby" options={RANK_OPTS} bind:value={app.rankBin} label="Classes to count" /></div>
        <div><label for="topn" id="topn-l">Show</label>
          <Select id="topn" options={TOPN_LABELS} bind:value={app.topN} label="How many projects to list" /></div>
      </div>
    </div>
    </div>
    <div class="scroll">
    <ol id="rank">
      {#each app.ranking.rows as r, k (r.p)}
        {@const p = d.projects[r.p]}
        <li><button onclick={() => app.select(r.p, true)}>
          <span class="n">{k + 1}</span><span class="t">{p.name}</span>
          <span class="a">{#if p.miles === 0}point{:else if app.rankBy === 'percent'}{fmt(r.pct * 100, 0)}<small>%</small>{:else}{fmt(r.cum / FT_PER_MILE, 2)}<small>mi</small>{/if}</span>
          {#if fromTo(p)}<span class="ft">{fromTo(p)}</span>{/if}
          <span class="m">{p.county || 'County not listed'}, {p.mode}{p.cost ? ', ' + money(p.cost) : ''}{p.miles ? ', ' + (app.rankBy === 'percent' ? fmt(r.cum / FT_PER_MILE, 2) + ' of ' : '') + fmt(r.tot / FT_PER_MILE, 1) + ' mi' + (app.rankBy === 'percent' ? '' : ' total') : ''} {#if app.stabOk && app.stab}{@const pc = Math.round((app.stab.top[r.p] / app.stab.runs) * 100)}
            <span class="stb" class:hi={pc >= 70} class:lo={pc < 30} data-tip="In the top 25 in {pc}% of {app.stab.runs} re-scores{app.stab.best[r.p] < 65535 ? ', best rank ' + app.stab.best[r.p] + ', worst ' + app.stab.worst[r.p] : ', never ranked'}.">{pc}%</span>{/if}</span>
          <span class="sbar">{#each app.palette as c, b}{@const w = (app.projBin[r.p * 6 + b] / r.tot) * 100}{#if w > 0}<span style="flex:{w} 1 0;background:{c}"></span>{/if}{/each}</span>
        </button></li>
      {:else}
        <li class="empty"><b>No projects in these classes</b>Raise a weight, widen the search distance or choose a lower class.</li>
      {/each}
    </ol>
    <div class="stabrow">
      <button class="btn-line" disabled={!!app.stabBusy} onclick={() => app.runStability()} data-tip="Re-scores the whole region 200 times, each time moving every weight by up to 3 points and the search distance between half and double. Projects then show how often they stay in the top 25.">
        <Icon name="table" size={16} /><span>{app.stabBusy ? `Testing ${app.stabBusy} of 200` : app.stabOk ? 'Run the stability test again' : 'Test ranking stability'}</span></button>
      {#if app.stabOk}<span class="note">Badges show how often a project stays in the top 25.</span>{/if}
    </div>
    <p class="src">Source: WFRC 2027 RTP project lists. <button class="src-link" onclick={() => (app.methodsOpen = true)}>About this score</button></p>
    </div>
  {/if}
</aside>
