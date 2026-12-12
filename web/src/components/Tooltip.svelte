<script lang="ts">
  import { tip, showTip, hideTip } from '../lib/ui.svelte';

  let el: HTMLDivElement;
  let left = $state(0), top = $state(0), nx = $state(19), above = $state(false);

  // place the tip next to the pointer, keeping it inside the window
  $effect(() => {
    if (!tip.show || !el) return;
    tip.html;
    const r = el.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    let l = tip.x + 14, t = tip.y + 16, up = false;
    if (l + r.width > W - 8) l = Math.max(8, W - 8 - r.width);
    if (t + r.height > H - 8) { t = tip.y - r.height - 14; up = true; }
    left = l; top = t; above = up; nx = Math.min(Math.max(tip.x - l, 12), r.width - 12);
  });

  function onTarget(e: Event) {
    const t = (e.target as Element | null)?.closest?.<HTMLElement>('[data-tip]');
    if (!t) return;
    const r = t.getBoundingClientRect();
    showTip(t.dataset.tip!.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!)), r.left + r.width / 2 - 14, r.bottom - 8, true);
  }
  function onLeave(e: Event) { if ((e.target as Element | null)?.closest?.('[data-tip]')) hideTip(); }
</script>

<svelte:document onpointerover={onTarget} onpointerout={onLeave} onfocusin={onTarget} onfocusout={hideTip} />

<div bind:this={el} class="dtip" class:plain={tip.plain} class:above hidden={!tip.show}
     style="left:{left}px;top:{top}px;--nx:{nx}px">{@html tip.html}</div>
