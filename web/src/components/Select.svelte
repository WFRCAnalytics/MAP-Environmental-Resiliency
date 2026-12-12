<script lang="ts">
  import Icon from './Icon.svelte';

  /** A drop-down list in the app's own style (the browser's own list cannot be styled). Follows the listbox pattern: arrows, Home/End, Enter, Escape. */
  let { id, options, value = $bindable(0), label }: { id: string; options: string[]; value: number; label: string } = $props();

  let open = $state(false);
  let active = $state(0);
  let btn: HTMLButtonElement | undefined = $state();
  let box = $state({ left: 0, top: 0, width: 0, up: false });

  function show() {
    const r = btn!.getBoundingClientRect();
    const room = innerHeight - r.bottom, need = options.length * 38 + 12;
    box = { left: r.left, width: r.width, up: room < need && r.top > room, top: room < need && r.top > room ? r.top : r.bottom };
    active = value; open = true;
  }
  const close = (focus = true) => { open = false; if (focus) btn?.focus(); };
  function choose(i: number) { value = i; close(); }
  function key(e: KeyboardEvent) {
    if (!open) { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); show(); } return; }
    if (e.key === 'ArrowDown') active = Math.min(options.length - 1, active + 1);
    else if (e.key === 'ArrowUp') active = Math.max(0, active - 1);
    else if (e.key === 'Home') active = 0;
    else if (e.key === 'End') active = options.length - 1;
    else if (e.key === 'Enter' || e.key === ' ') { choose(active); }
    else if (e.key === 'Escape') close();
    else if (e.key === 'Tab') close(false);
    else return;
    e.preventDefault();
  }
</script>

<!-- the qualifier "or higher" is shown dimmer than the class name -->
{#snippet text(t: string)}{@const k = t.indexOf(' or higher')}{#if k > 0}{t.slice(0, k)}<span class="dim">{t.slice(k)}</span>{:else}{t}{/if}{/snippet}

<svelte:window onresize={() => (open = false)} />

<div class="selx">
  <button bind:this={btn} {id} class="selx-btn" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls="{id}-list" aria-label={label}
          aria-activedescendant={open ? `${id}-o${active}` : undefined} onclick={() => (open ? close() : show())} onkeydown={key}>
    <span>{@render text(options[value])}</span><Icon name="down" size={16} />
  </button>
  {#if open}
    <div class="scrim" role="presentation" onclick={() => close(false)}></div>
    <ul id="{id}-list" class="selx-list" role="listbox" aria-label={label}
        style="left:{box.left}px;width:{box.width}px;{box.up ? `bottom:${innerHeight - box.top + 4}px` : `top:${box.top + 4}px`}">
      {#each options as o, i}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <li id="{id}-o{i}" role="option" aria-selected={i === value} class:act={i === active} onmouseenter={() => (active = i)} onclick={() => choose(i)}>
          <span>{@render text(o)}</span>{#if i === value}<Icon name="check" size={15} />{/if}
        </li>
      {/each}
    </ul>
  {/if}
</div>
