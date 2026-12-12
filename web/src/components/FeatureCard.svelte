<script lang="ts">
  // A small card at the clicked point listing the switched-on layer features under it. Closes with Esc, the x, or the next click.
  import { app } from '../lib/app.svelte';
  import ProbeList from './ProbeList.svelte';
  import Icon from './Icon.svelte';

  let { x, y, w, h }: { x: number; y: number; w: number; h: number } = $props();
  const probe = $derived(app.probe);
  // the card sits below and right of the point; near an edge it flips to the other side
  const CW = 300, CH = 280;
  const left = $derived(Math.max(8, x + 14 + CW > w ? x - 14 - CW : x + 14));
  const top = $derived(Math.max(8, Math.min(y - 8, h - CH - 150)));
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && app.probe) app.probe = null; }} />

{#if probe && !probe.hit}
  <div class="fcard" role="dialog" aria-label="Layers at this point" style="left:{left}px;top:{top}px">
    <div class="fh"><b>{probe.items.length ? 'Layers here' : 'Nothing here'}</b>
      <button class="icon-btn" aria-label="Close" onclick={() => (app.probe = null)}><Icon name="x" size={16} /></button></div>
    {#if probe.items.length}
      <ProbeList {probe} />
    {:else}
      <p class="pmore">No switched-on layer has a feature under this point.</p>
    {/if}
  </div>
{/if}
