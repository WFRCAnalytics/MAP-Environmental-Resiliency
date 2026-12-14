<script lang="ts">
  import { app } from '../lib/app.svelte';
  import { BASEMAPS } from '../lib/constants';
  import Icon from './Icon.svelte';

  let open = $state(false);
  let current = $derived(BASEMAPS.find((b) => b.id === app.basemap)!);
  let pop: HTMLDivElement | undefined = $state();
  // previews are pictures made once from the app itself (Wasatch Front, see web/public/basemaps/), so nothing is rendered when the menu opens
  const preview = (id: string) => `${import.meta.env.BASE_URL}basemaps/${id}.jpg`;

  const pick = (id: string) => { app.basemap = id; open = false; };
  function move(e: KeyboardEvent) {
    const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    const items = [...pop!.querySelectorAll<HTMLButtonElement>('[role=radio]')];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    items[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
  }
  $effect(() => { if (open) pop?.querySelector<HTMLButtonElement>('[aria-checked=true]')?.focus(); });
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (open = false)} />

<div class="bm">
  <button class="bm-btn" aria-haspopup="true" aria-expanded={open} aria-label="Basemap: {current.name}" title="Basemap: {current.name}" onclick={() => (open = !open)}>
    <Icon name="grid" size={18} />
  </button>
  {#if open}
    <div class="scrim" role="presentation" onclick={() => (open = false)}></div>
    <div class="bm-pop" role="radiogroup" aria-label="Basemap" tabindex="-1" bind:this={pop} onkeydown={move}>
      {#each BASEMAPS as b}
        <button role="radio" aria-checked={app.basemap === b.id} tabindex={app.basemap === b.id ? 0 : -1} title={b.note} onclick={() => pick(b.id)}>
          <span class="thumb">
            {#if b.id === 'none'}<i class="none"></i>{:else}<img src={preview(b.id)} alt="" loading="lazy" decoding="async" />{/if}
            <b>{b.name}</b>
            {#if app.basemap === b.id}<em><Icon name="check" size={12} /></em>{/if}
          </span>
        </button>
      {/each}
    </div>
  {/if}
</div>
