<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { BIN_NAMES, RANK_OPTS, FT_PER_MILE } from '../lib/constants';
  import { money } from '../lib/format';
  import Icon from './Icon.svelte';

  const d = app.data!;
  const TICKS: [number, string][] = [[0, '0'], [1320, '1/4 mi'], [2640, '1/2 mi'], [3960, '3/4 mi'], [5280, '1 mi']];
  // the sweep runs when the drawer opens, and again only when something other than the distance changed
  // (waits until the settings have stopped changing for a moment, so dragging a slider is not slowed by the sweep; the old curve stays, dimmed, meanwhile)
  $effect(() => {
    if (!app.insightsOpen || app.sensOk) return;
    const t = setTimeout(() => app.computeSensitivity(), app.sens ? 450 : 0);
    return () => clearTimeout(t);
  });

  const W = 440, H = 190, L = 40, R = 12, T = 14, B = 26;
  let sens = $derived(app.sens);
  let stale = $derived(!app.sensOk);
  let maxMi = $derived(sens ? Math.max(1, ...sens.mi) : 1);
  const X = (ft: number) => L + (ft / d.config.cap_ft) * (W - L - R);
  let Y = $derived((mi: number) => T + (1 - mi / maxMi) * (H - T - B));
  let line = $derived(sens ? sens.ft.map((f, k) => `${X(f).toFixed(1)},${Y(sens!.mi[k]).toFixed(1)}`).join(' ') : '');
  let here = $derived.by(() => {
    if (!sens) return null;
    const k = Math.min(sens.ft.length - 1, Math.round(app.buffer / (d.config.buffer_step_ft ?? 50)));
    return { x: X(sens.ft[k]), y: Y(sens.mi[k]), mi: sens.mi[k], n: sens.projects[k] };
  });

  // cost against counted miles in the chosen classes
  let pts = $derived.by(() => {
    const cum: Record<number, number> = {};
    for (const r of app.ranking.all) cum[r.p] = r.cum / FT_PER_MILE;
    return d.projects.map((p, i) => ({ i, cost: p.cost, mi: cum[i] ?? 0 })).filter((q) => q.cost && q.cost > 0 && (app.mode === 'All' || d.projects[q.i].mode === app.mode)) as { i: number; cost: number; mi: number }[];
  });
  let nCost = $derived(d.projects.filter((p) => p.cost && p.cost > 0).length);
  const SW = 440, SH = 210, SL = 40, SB = 26;
  let cMax = $derived(Math.max(1e7, ...pts.map((q) => q.cost)));
  let mMax = $derived(Math.max(1, ...pts.map((q) => q.mi)));
  const lo = Math.log10(1e4);
  let hi = $derived(Math.log10(cMax));
  const px = (c: number) => SL + ((Math.log10(Math.max(c, 1e4)) - lo) / (hi - lo)) * (SW - SL - 12);
  let py = $derived((m: number) => 12 + (1 - m / mMax) * (SH - 12 - SB));

  let solid = $derived(app.stabOk && app.stab ? Array.from(app.stab.top).filter((t) => t / app.stab!.runs >= 0.9).length : 0);
  let some = $derived(app.stabOk && app.stab ? Array.from(app.stab.top).filter((t) => t / app.stab!.runs > 0.1 && t / app.stab!.runs < 0.9).length : 0);
</script>

<aside class="drawer" class:open={app.insightsOpen} aria-label="Insights" aria-hidden={!app.insightsOpen} inert={!app.insightsOpen}>
  <div class="dr-head"><h2>Insights</h2><button class="btn-ghost icon-btn" aria-label="Close insights" onclick={() => (app.insightsOpen = false)}><Icon name="x" size={18} /></button></div>
  <div class="dr-body">
    <section>
      <h3>What the search distance does</h3>
      <p class="sub">Counted miles that are {RANK_OPTS[app.rankBin].toLowerCase()} on the 2023 cut-offs, with every category at the same distance and the other settings as they are. Where the line climbs fast, a small change of distance moves many projects.{#if app.classView !== 'cutoffs'} This chart stays on the 2023 cut-offs, because the classes of the other views move with the scores.{/if}</p>
      {#if sens && here}
        <svg viewBox="0 0 {W} {H}" role="img" aria-label="Counted miles against search distance" class:stale>
          <line x1={L} y1={H - B} x2={W - R} y2={H - B} class="ax" /><line x1={L} y1={T} x2={L} y2={H - B} class="ax" />
          <polyline points={line} class="ln" />
          <line x1={here.x} y1={T} x2={here.x} y2={H - B} class="now" />
          <circle cx={here.x} cy={here.y} r="4" class="dot" />
          <text x={L - 6} y={T + 4} text-anchor="end">{Math.round(maxMi)}</text><text x={L - 6} y={H - B} text-anchor="end">0</text>
          {#each TICKS as [v, t]}{#if v <= d.config.cap_ft}<text x={X(v)} y={H - 8} text-anchor={v === 0 ? 'start' : v === d.config.cap_ft ? 'end' : 'middle'}>{t}</text>{/if}{/each}
        </svg>
        <p class="read"><b>{here.mi.toFixed(1)} mi</b> in {here.n.toLocaleString()} projects at {app.buffer.toLocaleString()} ft, on the 2023 cut-offs.</p>
      {:else}<p class="note">Measuring every search distance…</p>{/if}
    </section>
    <section>
      <h3>How stable is the ranking?</h3>
      <p class="sub">Re-scores the region 200 times with every weight moved by up to 3 points and the distance halved, kept or doubled.</p>
      <button class="btn-line" disabled={!!app.stabBusy} onclick={() => app.runStability()}><Icon name="table" size={16} /><span>{app.stabBusy ? `Testing ${app.stabBusy} of 200` : app.stabOk ? 'Run it again' : 'Run the test'}</span></button>
      {#if app.stabOk}<p class="read"><b>{solid}</b> projects were in the top 25 in at least 90% of the runs and <b>{some}</b> in some of them. The badge on each ranked project shows its share.</p>{/if}
    </section>
    <section>
      <h3>Exposure and cost</h3>
      <p class="sub">{pts.length.toLocaleString()} of {nCost.toLocaleString()} projects with a stored cost, by counted miles that are {RANK_OPTS[app.rankBin].toLowerCase()}. Select a point to open the project.</p>
      <svg viewBox="0 0 {SW} {SH}" role="img" aria-label="Project cost against counted miles">
        <line x1={SL} y1={SH - SB} x2={SW - 8} y2={SH - SB} class="ax" /><line x1={SL} y1="12" x2={SL} y2={SH - SB} class="ax" />
        {#each pts as q (q.i)}
          <circle cx={px(q.cost)} cy={py(q.mi)} r={app.selected === q.i ? 6 : 3} class="pt" class:on={q.mi > 0} class:sel={app.selected === q.i} role="button" tabindex="-1" aria-label={d.projects[q.i].name}
                  onclick={() => app.select(q.i, true)} onkeydown={(e) => e.key === 'Enter' && app.select(q.i, true)}><title>{d.projects[q.i].name}, {money(q.cost)}, {q.mi.toFixed(2)} mi</title></circle>
        {/each}
        <text x={SL - 6} y="16" text-anchor="end">{mMax.toFixed(1)}</text><text x={SL - 6} y={SH - SB} text-anchor="end">0</text>
        <text x={SL} y={SH - 8}>$10K</text><text x={(SL + SW) / 2} y={SH - 8} text-anchor="middle">cost, log scale</text><text x={SW - 8} y={SH - 8} text-anchor="end">{money(cMax)}</text>
      </svg>
      <p class="note">Cost is shown as stored in the RTP project list.</p>
    </section>
  </div>
</aside>
