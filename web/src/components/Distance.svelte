<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { FT_PER_MILE } from '../lib/constants';

  /** Search distance in feet: a number box and a slider on one line, with the common mile fractions as clickable marks under the slider. */
  let { value, onchange, label, compact = false, dim = false, ghost }: { value: number; onchange: (ft: number) => void; label: string; compact?: boolean; dim?: boolean; ghost?: number } = $props();
  const cap = app.data!.config.cap_ft;
  const step = app.data!.config.buffer_step_ft ?? 50;
  const marks: [number, string][] = [[660, '1/8'], [1320, '1/4'], [2640, '1/2'], [FT_PER_MILE, '1 mi']].filter(([v]) => (v as number) <= cap) as [number, string][];
  const set = (v: number) => onchange(Math.min(cap, Math.max(0, Math.round(v))));
</script>

<div class="dist" class:compact class:dim>
  <div class="dline">
    <input class="dnum" type="number" inputmode="numeric" min="0" max={cap} {step} {value} aria-label="{label}, feet"
           onfocus={(e) => e.currentTarget.select()}
           oninput={(e) => { const v = e.currentTarget.valueAsNumber; if (Number.isFinite(v)) set(v); }}
           onchange={(e) => { e.currentTarget.value = String(value); }}
           onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
    <span class="dunit">ft</span>
    <div class="dr">
      <input type="range" class="rng" min="0" max={cap} {step} value={Math.min(value, cap)} style="--p:{(value / cap) * 100}%"
             aria-label="{label}, slider in {step} ft steps" oninput={(e) => set(e.currentTarget.valueAsNumber)} />
      {#if ghost !== undefined}<i class="dghost" style="--g:{Math.min(1, ghost / cap)}" title="All categories: {ghost.toLocaleString()} ft"></i>{/if}
    </div>
  </div>
  <div class="dmarks" aria-label="Distance shortcuts">
    {#each marks as [v, t]}<button style="left:{(v / cap) * 100}%" class:last={v === cap} class:on={value === v} aria-pressed={value === v} onclick={() => set(v)}>{t}</button>{/each}
  </div>
</div>
