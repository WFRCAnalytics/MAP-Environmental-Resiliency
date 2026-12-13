<script lang="ts">
  // One category as a weight bar: press or drag across the row to set the weight (0 to 10); the arrow opens the detail card.
  // The chip shows the search distance: dashed grey while the category follows the all-categories distance, solid blue once it has its own.
  import { app } from '../lib/app.svelte';
  import type { Category } from '../lib/types';
  import { CAT_COL, CAT_SHORT } from '../lib/constants';
  import Icon from './Icon.svelte';
  import CatIcon from './CatIcon.svelte';

  let { c }: { c: Category } = $props();
  const d = app.data!;
  let layers = $derived(d.layersByCat[c.category]);
  let st = $derived(app.cat[c.category]);
  let allShown = $derived(layers.every((l) => app.shown[l]));
  let sel = $derived(app.detailCat === c.category);
  const label = $derived(CAT_SHORT[c.category] ?? c.name);

  // press anywhere on the bar: the weight jumps to the pointer and follows it while the button is held
  let bar: HTMLDivElement | undefined = $state();
  function weightAt(x: number) {
    const r = bar!.getBoundingClientRect();
    st.weight = Math.min(10, Math.max(0, Math.round(((x - r.left) / r.width) * 10)));
  }
  function down(e: PointerEvent) {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
    bar!.setPointerCapture(e.pointerId); weightAt(e.clientX);
  }
  function move(e: PointerEvent) { if (bar?.hasPointerCapture(e.pointerId)) weightAt(e.clientX); }
  function up(e: PointerEvent) { if (bar?.hasPointerCapture(e.pointerId)) bar.releasePointerCapture(e.pointerId); }
  function key(e: KeyboardEvent) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') st.weight = Math.min(10, st.weight + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') st.weight = Math.max(0, st.weight - 1);
    else if (e.key === 'Home') st.weight = 0;
    else if (e.key === 'End') st.weight = 10;
    else if (e.key === 'Enter' || e.key === ' ') app.detailCat = sel ? null : c.category;
    else return;
    e.preventDefault();
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<li class="wr" class:wr-on={sel} class:wr-hi={app.hoverCat === c.category} style="--cc:{CAT_COL[c.category]}"
    onpointerenter={() => (app.hoverCat = c.category)} onpointerleave={() => (app.hoverCat = null)}>
  <!-- the keyboard path is the slider inside (arrows set the weight, Enter opens the card); the pointer drag is an extra on the whole row -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="wbar" bind:this={bar} onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
    <i class="wfill" style="--w:{st.weight}"></i><i class="wthumb" style="--w:{st.weight}"></i>
    <div class="wmain" role="slider" tabindex="0" aria-label="Weight of {c.name}" aria-valuemin="0" aria-valuemax="10" aria-valuenow={st.weight}
         aria-valuetext="{st.weight} of 10, press Enter for details" title="{c.name}: drag to set the weight" onkeydown={key}>
      <CatIcon code={c.category} /><span class="wname">{label}</span><b class="wnum">{st.weight}</b>
    </div>
    <button class="dchip" class:own={st.own} aria-label="Search distance for {c.name}: {st.buffer.toLocaleString()} feet, {st.own ? 'its own' : 'same as all categories'}. Open details"
            onclick={() => (app.detailCat = c.category)}>{st.buffer.toLocaleString()} ft</button>
  </div>
  <button class="wopen" aria-expanded={sel} aria-label="Details for {c.name}" data-tip="Distance, max out and layers" onclick={() => (app.detailCat = sel ? null : c.category)}><Icon name="chev" size={16} /></button>
  <button class="eye sm" aria-pressed={allShown} data-tip="Show or hide this category's layers on the map" aria-label="Show all {c.name} layers on the map"
          onclick={() => layers.forEach((l) => (app.shown[l] = !allShown))}><Icon name={allShown ? 'eye' : 'eye-off'} size={16} /></button>
</li>
