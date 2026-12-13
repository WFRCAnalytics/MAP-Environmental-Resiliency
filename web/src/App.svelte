<script lang="ts">
  import { untrack } from 'svelte';
  import { BASEMAPS } from './lib/constants';
  import { onMount } from 'svelte';
  import { app } from './lib/app.svelte';
  import { loadData } from './lib/data';
  import Loading from './components/Loading.svelte';
  import Nav from './components/Nav.svelte';
  import ScorePanel from './components/ScorePanel.svelte';
  import CategoryDetail from './components/CategoryDetail.svelte';
  import ProjectsPanel from './components/ProjectsPanel.svelte';
  import MapView from './components/MapView.svelte';
  import InsightsDrawer from './components/InsightsDrawer.svelte';
  import SearchPopover from './components/SearchPopover.svelte';
  import ExportMenu from './components/ExportMenu.svelte';
  import MaxOutDialog from './components/MaxOutDialog.svelte';
  import MethodsDialog from './components/MethodsDialog.svelte';
  import ReportDialog from './components/ReportDialog.svelte';
  import SegmentsDialog from './components/SegmentsDialog.svelte';
  import Tooltip from './components/Tooltip.svelte';
  import Toast from './components/Toast.svelte';

  let error = $state('');
  let map: MapView | undefined = $state();

  onMount(() => {
    // The theme follows the system setting, live, until the person picks one with the toggle; that choice is then remembered.
    const media = matchMedia('(prefers-color-scheme: dark)');
    const chosen = () => { const c = localStorage.getItem('theme-choice'); return c === 'dark' || c === 'light' ? c : null; };
    app.theme = chosen() ?? (media.matches ? 'dark' : 'light');
    const onSystem = (e: MediaQueryListEvent) => { if (!chosen()) app.theme = e.matches ? 'dark' : 'light'; };
    media.addEventListener('change', onSystem);
    const saved = localStorage.getItem('basemap');
    app.basemap = BASEMAPS.some((b) => b.id === saved) ? saved! : app.theme === 'dark' ? 'dark' : 'positron';
    loadData().then((d) => app.init(d)).catch((e) => (error = String(e.message ?? e)));
    return () => media.removeEventListener('change', onSystem);
  });

  $effect(() => { document.documentElement.dataset.theme = app.theme; });

  // When the theme is switched, a basemap that has a light/dark twin switches with it; any other stays as chosen.
  // (Only the theme triggers this, so Dark can still be picked in the light theme.)
  const TWIN: Record<string, [string, string]> = { positron: ['positron', 'dark'], dark: ['positron', 'dark'], 'ugrc-lite': ['ugrc-lite', 'ugrc-dark'], 'ugrc-dark': ['ugrc-lite', 'ugrc-dark'] };
  // "None" follows the theme too: it becomes Dark in the dark theme and goes back to None in the light theme, unless something else was picked meanwhile.
  let lastTheme = '', noneToDark = false;
  $effect(() => {
    const t = app.theme;
    if (lastTheme && lastTheme !== t) {
      const cur = untrack(() => app.basemap);
      if (t === 'dark' && cur === 'none') { app.basemap = 'dark'; noneToDark = true; }
      else if (t !== 'dark' && cur === 'dark' && noneToDark) { app.basemap = 'none'; noneToDark = false; }
      else { noneToDark = false; const tw = TWIN[cur]; if (tw) app.basemap = tw[t === 'dark' ? 1 : 0]; }
    }
    lastTheme = t;
  });
  $effect(() => { localStorage.setItem('basemap', app.basemap); });

  function onKey(e: KeyboardEvent) {
    const tag = (document.activeElement?.tagName ?? '');
    if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(tag) && !app.searchOpen) { e.preventDefault(); app.exportOpen = false; app.searchOpen = true; }
    if (e.key === 'Escape') app.exportOpen = false;
  }
</script>

<svelte:window onkeydown={onKey} />

{#if error || !app.data}
  <Loading {error} />
{:else}
  <div class="app">
    <Nav />
    <div class="screen">
      <ScorePanel />
      <CategoryDetail />
      <MapView bind:this={map} />
      <ProjectsPanel />
      <InsightsDrawer />
    </div>
  </div>
  {#if app.searchOpen}<SearchPopover />{/if}
  {#if app.exportOpen}<ExportMenu svg={() => map?.svg()} png={() => map?.png()} />{/if}
  <MethodsDialog />
  <MaxOutDialog />
  <ReportDialog />
  <SegmentsDialog />
{/if}
<Tooltip />
<Toast />
