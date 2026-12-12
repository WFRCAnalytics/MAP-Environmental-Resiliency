<script lang="ts">
  // The layer features found under a click: one row per feature (layer name and a one-line summary); a row opens to its fields.
  import { CAT_COL } from '../lib/constants';
  import type { Probe } from '../lib/types';
  import Icon from './Icon.svelte';

  let { probe }: { probe: Probe } = $props();
  let open = $state<Record<number, boolean>>({});
  const single = $derived(probe.items.length === 1);
</script>

<ul class="pl">
  {#each probe.items as it, n}
    {@const expand = it.fields.length > 1}
    {@const isOpen = open[n] ?? (single && expand)}
    <li>
      {#if expand}
        <button class="plr" aria-expanded={isOpen} onclick={() => (open[n] = !isOpen)}>
          <i style="background:{CAT_COL[it.cat]}"></i><span class="pn">{it.name}</span><span class="ps">{it.summary}</span>
          <span class="pc" class:turn={isOpen}><Icon name="down" size={14} /></span>
        </button>
        {#if isOpen}
          <dl class="pd">{#each it.fields as [k, v]}<dt>{k}</dt><dd>{v}</dd>{/each}</dl>
        {/if}
      {:else}
        <div class="plr static"><i style="background:{CAT_COL[it.cat]}"></i><span class="pn">{it.name}</span><span class="ps">{it.summary}</span></div>
      {/if}
    </li>
  {/each}
</ul>
{#if probe.more > 0}<p class="pmore">and {probe.more} more under this point. Zoom in to separate them.</p>{/if}
