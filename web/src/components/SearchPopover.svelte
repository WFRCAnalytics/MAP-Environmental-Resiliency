<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { MODES, MODE_SHORT } from '../lib/constants';
  import Icon from './Icon.svelte';

  const d = app.data!;
  let q = $state(''), kind = $state('All'), hi = $state(0);
  let input: HTMLInputElement;
  // the popup sits directly under the search box in the navbar: same left edge, same width
  let box = $state({ left: 0, top: 0, width: 560 });
  function place() {
    const r = document.querySelector('.field-btn')?.getBoundingClientRect();
    if (r) box = { left: r.left, top: r.bottom + 6, width: Math.max(r.width, 360) };
  }
  $effect(() => { place(); });
  let hits = $derived.by(() => {
    const t = q.trim().toLowerCase(), out: number[] = [];
    for (let p = 0; p < d.projects.length && out.length < 60; p++) {
      const x = d.projects[p];
      if (kind !== 'All' && x.mode !== kind) continue;
      if (!t || (x.name + ' ' + x.county + ' ' + x.id).toLowerCase().includes(t)) out.push(p);
    }
    return out;
  });
  $effect(() => { q; kind; hi = 0; });
  $effect(() => { input?.focus(); });

  function choose(p: number) { app.searchOpen = false; app.select(p, true); }
  function key(e: KeyboardEvent) {
    if (e.key === 'Escape') app.searchOpen = false;
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hi = Math.min(hits.length - 1, Math.max(0, hi + (e.key === 'ArrowDown' ? 1 : -1))); document.querySelector('.results [aria-selected=true]')?.scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter' && hits[hi] !== undefined) choose(hits[hi]);
  }
</script>

<div class="scrim" role="presentation" onclick={() => (app.searchOpen = false)}></div>
<svelte:window onresize={place} />
<div class="pop" role="dialog" aria-label="Find a project" tabindex="-1" onkeydown={key}
     style="left:{box.left}px;top:{box.top}px;width:min({box.width}px,calc(100vw - 16px))">
  <div class="head">
    <label class="q"><Icon name="search" /><input bind:this={input} bind:value={q} type="search" placeholder="Search by project name, county or ID" autocomplete="off" aria-label="Search projects" /></label>
    <div class="kinds" role="group" aria-label="Project type">
      {#each MODES as m}<button aria-pressed={kind === m[0]} onclick={() => (kind = m[0])}>{m[0] === 'Highway' ? 'Roads' : m[0] === 'Active Transportation' ? 'Active transportation' : m[1]}</button>{/each}
    </div>
  </div>
  <ul class="results" role="listbox">
    {#each hits as p, k}
      <li role="option" aria-selected={k === hi} onclick={() => choose(p)} onkeydown={() => {}}>
        <span class="name">{d.projects[p].name}</span>
        <span class="kind">{MODE_SHORT[d.projects[p].mode] ?? d.projects[p].mode}{d.projects[p].county ? ', ' + d.projects[p].county : ''}</span>
        <span class="act">Show</span>
      </li>
    {:else}
      <li class="none">No project matches. Try a street, a trail or a county.</li>
    {/each}
  </ul>
  <div class="foot2"><span>{hits.length >= 60 ? 'Showing the first 60 matches' : hits.length + (hits.length === 1 ? ' match' : ' matches')}</span><span>Enter to show, Esc to close</span></div>
</div>
