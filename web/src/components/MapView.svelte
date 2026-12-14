<script lang="ts">
  import { onMount, mount, unmount } from 'svelte';
  import * as maplibregl from 'maplibre-gl';
  import { basemapStyle } from '../lib/basemaps';
  import { Protocol } from 'pmtiles';
  import { app } from '../lib/app.svelte';
  import { DATA_URL } from '../lib/data';
  import { CAT_COL, WIDTH_BY_CLASS, BIN_NAMES, MODE_SHORT, BASEMAPS } from '../lib/constants';
  import { showTip, hideTip, toast } from '../lib/ui.svelte';
  import { donutSvg } from '../lib/tipchart';
  import { exportMapSvg, exportMapPng } from '../lib/exporters';
  import ClassDock from './ClassDock.svelte';
  import BasemapPicker from './BasemapPicker.svelte';
  import FeatureCard from './FeatureCard.svelte';
  import type { Probe, ProbeItem } from '../lib/types';

  const d = app.data!;
  let el: HTMLDivElement;
  let map: maplibregl.Map;
  let ready = $state(false);
  let loading = $state(true);
  // start on all projects
  const extent: [number, number, number, number] = d.projects.reduce(
    (e, p) => [Math.min(e[0], p.bbox[0]), Math.min(e[1], p.bbox[1]), Math.max(e[2], p.bbox[2]), Math.max(e[3], p.bbox[3])],
    [180, 90, -180, -90]) as [number, number, number, number];
  const added = new Set<string>();
  /** first fields that read well alone as the one-line summary; any other first field is shown with its label */
  const LEAD = new Set(['Name', 'Site', 'Facility', 'Area', 'Fault', 'Land use', 'Season', 'Flood zone', 'Owner']);
  /** where the clicked point is on screen now, so the card follows the map; and the map's size for keeping the card inside */
  let pos = $state({ x: 0, y: 0, w: 0, h: 0 });
  function place() {
    if (!map || !app.probe) return;
    const p = map.project(app.probe.lngLat);
    pos = { x: p.x, y: p.y, w: el.clientWidth, h: el.clientHeight };
  }
  const css = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  /** A button in the zoom group that returns to all projects, drawn like the zoom buttons. */
  class ZoomAllControl implements maplibregl.IControl {
    el?: HTMLDivElement;
    onClick: () => void;
    constructor(onClick: () => void) { this.onClick = onClick; }
    onAdd() {
      const el = document.createElement('div');
      el.className = 'maplibregl-ctrl maplibregl-ctrl-group ctrl-reset';
      const b = document.createElement('button');
      b.type = 'button'; b.title = 'Zoom to all projects'; b.setAttribute('aria-label', 'Zoom to all projects');
      // Lucide "maximize"
      b.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>';
      b.addEventListener('click', this.onClick);
      el.append(b); this.el = el; return el;
    }
    onRemove() { this.el?.remove(); }
  }

  /** The basemap picker as a control, so it stacks under the zoom-to-all button with the same spacing. */
  class BasemapControl implements maplibregl.IControl {
    el?: HTMLDivElement;
    picker?: Record<string, any>;
    onAdd() {
      const el = document.createElement('div');
      el.className = 'maplibregl-ctrl bm';
      this.picker = mount(BasemapPicker, { target: el });
      this.el = el; return el;
    }
    onRemove() { if (this.picker) unmount(this.picker); this.el?.remove(); }
  }

  export function svg() { return exportMapSvg(map); }
  export function png() { return exportMapPng(map); }

  /** class color by the feature-state "bin"; 6 = not drawn */
  function binColor(): maplibregl.ExpressionSpecification {
    const m: any[] = ['match', ['coalesce', ['feature-state', 'bin'], 6]];
    app.palette.forEach((c, i) => m.push(i, c));
    m.push('rgba(0,0,0,0)');
    return m as maplibregl.ExpressionSpecification;
  }
  /** a surface-colored halo or stroke for drawn pieces, transparent for hidden ones (6): color alone carries the state, so no separate opacity property has to follow it */
  function haloColor(a = 0.8): maplibregl.ExpressionSpecification {
    const c = css('--surface');
    return ['match', ['coalesce', ['feature-state', 'bin'], 6], 6, 'rgba(0,0,0,0)', c.startsWith('#') ? hexA(c, a) : c] as maplibregl.ExpressionSpecification;
  }
  const hexA = (h: string, a: number) => { const x = h.slice(1), n = parseInt(x.length === 3 ? x.replace(/./g, '$&$&') : x.slice(0, 6), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

  onMount(() => {
    maplibregl.addProtocol('pmtiles', new Protocol().tile);
    map = new maplibregl.Map({
      container: el,
      style: { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': css('--map-bg') } }] },
      bounds: extent, fitBoundsOptions: { padding: { top: 50, bottom: 150, left: 40, right: 40 } },
      attributionControl: false, minZoom: 7, maxZoom: 16, maxBounds: [[-114.9, 39.1], [-110.0, 42.7]], dragRotate: false, pitchWithRotate: false,
    });
    if (import.meta.env.DEV) (window as any).__map = map;   // lets tests reach the map
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.addControl(new ZoomAllControl(() => map.fitBounds(extent, { padding: { top: 50, bottom: 150, left: 40, right: 40 }, duration: 600 })), 'top-right');
    map.addControl(new BasemapControl(), 'top-right');
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
    map.addControl(new maplibregl.ScaleControl({ unit: 'imperial' }), 'bottom-left');
    // keep the corner controls just above the class panel, whatever its height
    const dock = el.parentElement!.querySelector('.dock')!;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--dock-h', dock.getBoundingClientRect().height + 'px'));
    ro.observe(dock);

    map.on('moveend', () => { const c = map.getCenter(); app.view = { center: [c.lng, c.lat], zoom: map.getZoom() }; });
    map.on('load', () => {
      map.addSource('counties', { type: 'geojson', data: d.counties });
      // outside the seven counties the basemap fades out step by step: sixteen stacked veils, each over a wider ring (see 3_export.qmd)
      map.addSource('fade', { type: 'geojson', data: d.fade });
      d.fade.features.forEach((f, i) => map.addLayer({ id: 'fade-' + i, type: 'fill', source: 'fade', filter: ['==', ['get', 'd_km'], f.properties!.d_km],
        paint: { 'fill-color': css('--map-bg'), 'fill-opacity': 0.07 } }));
      map.addLayer({ id: 'county-fill', type: 'fill', source: 'counties', paint: { 'fill-color': css('--county-fill') } });
      // county borders, a dashed white line over a soft dark one: it reads on light, dark, colorful and satellite basemaps alike
      // (one merged line network, so a shared border is drawn once)
      map.addSource('county-lines', { type: 'geojson', data: d.countyLines });
      map.addLayer({ id: 'county-casing', type: 'line', source: 'county-lines', layout: { 'line-join': 'round' }, paint: { 'line-color': '#0b1f29', 'line-opacity': 0.55, 'line-width': 3.2, 'line-blur': 0.8 } });
      map.addLayer({ id: 'county-line', type: 'line', source: 'county-lines', layout: { 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-opacity': 0.95, 'line-width': 1.5, 'line-dasharray': [3, 2] } });
      map.addSource('segs', { type: 'vector', url: 'pmtiles://' + DATA_URL + 'segments.pmtiles', promoteId: { segments: 'seg_id' } });
      // line width follows the class as well as the color: Highest is drawn about twice as wide as Low (a second cue besides color)
      const factor = ['match', ['coalesce', ['feature-state', 'bin'], 6], ...WIDTH_BY_CLASS.flatMap((w, b) => [b, w]), 0.8];
      const byClass = (a: number, b: number, c: number) => ['interpolate', ['linear'], ['zoom'], 7, ['*', factor, a], 11, ['*', factor, b], 14, ['*', factor, c]] as unknown as maplibregl.ExpressionSpecification;
      const selFilter: maplibregl.FilterSpecification = ['==', ['get', 'plan_id'], ''];
      // a thin halo keeps the colored pieces legible on any basemap
      map.addLayer({ id: 'seg-halo', type: 'line', source: 'segs', 'source-layer': 'segments', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': haloColor(), 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 3.6, 11, 5, 14, 8] } });
      map.addLayer({ id: 'seg-line', type: 'line', source: 'segs', 'source-layer': 'segments', filter: ['==', ['geometry-type'], 'LineString'],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': binColor(), 'line-width': byClass(1.8, 2.8, 5) } });
      // the selected project sits above the others: an ink casing a few pixels wider than its pieces, then the same classed pieces, thicker
      const round = { 'line-cap': 'round', 'line-join': 'round' } as const;
      map.addLayer({ id: 'sel-casing', type: 'line', source: 'segs', 'source-layer': 'segments', filter: selFilter, layout: round,
        paint: { 'line-color': css('--text'), 'line-opacity': 0.85, 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 9, 11, 12.5, 14, 17] } });
      map.addLayer({ id: 'sel-seg', type: 'line', source: 'segs', 'source-layer': 'segments', filter: selFilter, layout: round,
        paint: { 'line-color': binColor(), 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 5, 11, 7.5, 14, 11] } });
      map.addLayer({ id: 'seg-pt', type: 'circle', source: 'segs', 'source-layer': 'segments', filter: ['==', ['geometry-type'], 'Point'],
        paint: { 'circle-color': binColor(), 'circle-stroke-color': haloColor(1), 'circle-stroke-width': 1,
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 7, 2.8, 14, 6.5] } });
      map.addLayer({ id: 'sel-pt', type: 'circle', source: 'segs', 'source-layer': 'segments', filter: ['all', ['==', ['geometry-type'], 'Point'], ['==', ['get', 'plan_id'], '']],
        paint: { 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': css('--text'), 'circle-stroke-width': 2, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 7, 6, 14, 11] } });
      loading = false; ready = true;
    });

    // the piece under the pointer (only pieces that are drawn)
    const pieceAt = (pt: maplibregl.Point, r: number) =>
      map.queryRenderedFeatures([[pt.x - r, pt.y - r], [pt.x + r, pt.y + r]], { layers: ['seg-line', 'seg-pt'] })
        .map((f) => d.segIndex.get(f.properties.seg_id as string))
        .find((i) => i !== undefined && app.isVisible(i));

    /** the switched-on layer features under a click: a few per layer, at most 6 rows in all */
    const layersAt = (pt: maplibregl.Point): Probe => {
      const on = d.layers.filter((l) => app.shown[l.layer] && added.has(l.layer));
      const ids = on.flatMap((l) => ['L_' + l.layer + '_fill', 'L_' + l.layer + '_line', 'L_' + l.layer + '_pt']);
      const found = ids.length ? map.queryRenderedFeatures([[pt.x - 6, pt.y - 6], [pt.x + 6, pt.y + 6]], { layers: ids }) : [];
      const all: ProbeItem[] = [], seen = new Set<string>(), perLayer: Record<string, number> = {};
      for (const l of on) {                                   // category order, as in the left panel
        for (const f of found) {
          if (f.source !== 'L_' + l.layer) continue;
          const fields = Object.entries(f.properties ?? {}).filter(([, v]) => v !== null && v !== '').map(([k, v]) => [k, String(v)] as [string, string]);
          const sig = l.layer + JSON.stringify(fields);
          if (seen.has(sig) || (perLayer[l.layer] ?? 0) >= 3) continue;
          seen.add(sig); perLayer[l.layer] = (perLayer[l.layer] ?? 0) + 1;
          all.push({ key: l.layer, name: l.name, cat: l.category, summary: !fields[0] ? '' : LEAD.has(fields[0][0]) ? fields[0][1] : fields[0][0] + ': ' + fields[0][1], fields });
        }
      }
      return { lngLat: [0, 0], hit: false, items: all.slice(0, 6), more: Math.max(0, all.length - 6), anyOn: on.length > 0 };
    };

    map.on('click', (e) => {
      const i = pieceAt(e.point, 5);
      const probe = layersAt(e.point);
      probe.lngLat = [e.lngLat.lng, e.lngLat.lat];
      probe.hit = i !== undefined;
      if (i !== undefined) app.selectPiece(i);                // selecting clears the probe, so set it afterwards
      app.probe = probe.items.length || (!probe.hit && probe.anyOn) ? probe : null;
      place();
    });
    map.on('move', place);
    let last = 0;
    map.on('mousemove', (e) => {
      const now = performance.now(); if (now - last < 40 || !ready) return; last = now;
      const i = pieceAt(e.point, 4);
      map.getCanvas().style.cursor = i !== undefined ? 'pointer' : '';
      if (i === undefined) return hideTip();
      const sc = app.scores!, pr = d.projects[d.seg.plan[i]], r = el.getBoundingClientRect();
      const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
      const p = d.seg.plan[i], feet = Array.from({ length: 6 }, (_, b) => app.projBin[p * 6 + b]), tot = feet.reduce((x, y) => x + y, 0);
      const miles = (x: number) => (x / 5280).toLocaleString('en-US', { maximumFractionDigits: x / 5280 < 10 ? 2 : 1 });
      const rows = BIN_NAMES.map((n, b) => feet[b] > 0
        ? `<div class="tr${b === sc.bin[i] ? ' on' : ''}"><i class="tk2" style="background:${app.palette[b]};box-shadow:0 0 0 1px var(--border)"></i><span class="tl">${n}</span><span class="tv">${feet[b] / tot < 0.005 ? '<1' : Math.round((feet[b] / tot) * 100)}%</span></div>` : '').join('');
      const chart = tot > 0 ? `<div class="dn"><div class="dnc">${donutSvg(feet, sc.bin[i], app.palette)}<span class="dnm"><b>${miles(tot)}</b>mi</span></div><div class="dnl">${rows}</div></div>` : '';
      showTip(
        `<div class="tt">${esc(pr.name)}</div>` +
        `<div class="sub">${esc(MODE_SHORT[pr.mode] ?? pr.mode)}${pr.county ? ', ' + esc(pr.county) : ''}</div>` +
        `<div class="here"><i class="tk2" style="background:${app.palette[sc.bin[i]]};box-shadow:0 0 0 1px var(--border)"></i><span>This ${d.seg.kind[i] ? 'point' : 'piece'}: <b>${BIN_NAMES[sc.bin[i]]}</b>${d.seg.kind[i] ? '' : ', ' + Math.round(d.seg.geo[i]).toLocaleString() + ' ft long'}</span></div>` +
        chart,
        r.left + e.point.x, r.top + e.point.y);
    });
    map.on('mouseout', hideTip);
    map.on('movestart', hideTip);
    return () => { ro.disconnect(); map.remove(); };
  });

  // classes on the map: set the feature state of every piece that changed, at most once per frame. A slider drag can produce more
  // changes than the screen draws; only the latest wanted state is applied, so updates never pile up behind each other.
  const prev = new Uint8Array(d.seg.n).fill(255);
  const want = new Uint8Array(d.seg.n);
  let flushing = 0;
  function flush() {
    flushing = 0;
    for (let i = 0; i < d.seg.n; i++) {
      if (want[i] !== prev[i]) { prev[i] = want[i]; map.setFeatureState({ source: 'segs', sourceLayer: 'segments', id: d.seg.id[i] }, { bin: want[i] }); }
    }
  }
  $effect(() => {
    if (!ready) return;
    const bin = app.scores!.bin, mode = app.mode;
    const hidden = [0, 1, 2, 3, 4, 5].map((b) => !!app.hiddenBins[b]);
    const { plan } = d.seg;
    const okMode = d.projects.map((p) => mode === 'All' || p.mode === mode);
    for (let i = 0; i < d.seg.n; i++) want[i] = okMode[plan[i]] && !hidden[bin[i]] ? bin[i] : 6;
    if (!flushing) flushing = requestAnimationFrame(flush);
  });

  // theme: background, outlines and class colors
  $effect(() => {
    if (!ready) return;
    app.theme; app.palette;
    queueMicrotask(() => {   // the page's CSS variables change first (App.svelte)
      map.setPaintProperty('bg', 'background-color', css('--map-bg'));
      map.setPaintProperty('county-fill', 'fill-color', css('--county-fill'));
      map.setPaintProperty('sel-casing', 'line-color', css('--text'));
      map.setPaintProperty('sel-pt', 'circle-stroke-color', css('--text'));
      map.setPaintProperty('sel-seg', 'line-color', binColor());
      map.setPaintProperty('seg-halo', 'line-color', haloColor());
      map.setPaintProperty('seg-line', 'line-color', binColor());
      map.setPaintProperty('seg-pt', 'circle-color', binColor());
      map.setPaintProperty('seg-pt', 'circle-stroke-color', haloColor(1));
      for (const k of added) map.setPaintProperty('L_' + k + '_pt', 'circle-stroke-color', css('--surface'));
    });
  });

  function addLayer(key: string) {
    added.add(key);
    const col = CAT_COL[d.layerCat[key]], op = app.opacity[key], src = 'L_' + key;
    map.addSource(src, { type: 'vector', url: 'pmtiles://' + DATA_URL + 'layers/' + key + '.pmtiles' });
    const before = 'seg-halo';
    map.addLayer({ id: src + '_fill', type: 'fill', source: src, 'source-layer': key, filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': col, 'fill-opacity': op * 0.5 } }, before);
    map.addLayer({ id: src + '_line', type: 'line', source: src, 'source-layer': key, filter: ['!=', ['geometry-type'], 'Point'], paint: { 'line-color': col, 'line-opacity': op, 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.7, 14, 1.8] } }, before);
    map.addLayer({ id: src + '_pt', type: 'circle', source: src, 'source-layer': key, filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-color': col, 'circle-opacity': op, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 7, 3, 14, 6], 'circle-stroke-width': 0.8, 'circle-stroke-color': css('--surface') } }, before);
  }

  // layers: add a layer's tiles the first time it is switched on; then visibility and opacity
  $effect(() => {
    if (!ready) return;
    for (const l of d.layers) {
      const key = l.layer, on = app.shown[key], op = app.opacity[key];
      if (on && !added.has(key)) addLayer(key);
      if (!added.has(key)) continue;
      const v = on ? 'visible' : 'none', s = 'L_' + key;
      for (const t of ['fill', 'line', 'pt']) map.setLayoutProperty(s + '_' + t, 'visibility', v);
      map.setPaintProperty(s + '_fill', 'fill-opacity', op * 0.5);
      map.setPaintProperty(s + '_line', 'line-opacity', op);
      map.setPaintProperty(s + '_pt', 'circle-opacity', op);
    }
  });

  // basemap: the layers of an OpenFreeMap style (or one raster layer) go under the county outlines. Only these layers change, so the
  // project and environmental layers are never reloaded. The new basemap is added first, under the old one's place, and the old one is
  // removed once the new one has drawn, so the map never goes blank. The style files are fetched once.
  let extraSprites: string[] = [];
  let live: { layers: string[]; sources: string[] } = { layers: [], sources: [] }, bmToken = 0;
  const dropBasemap = (set: { layers: string[]; sources: string[] }) => {
    for (const l of set.layers) if (map.getLayer(l)) map.removeLayer(l);
    for (const s of set.sources) if (map.getSource(s)) map.removeSource(s);
  };
  async function applyBasemap(id: string) {
    const token = ++bmToken;
    const b = BASEMAPS.find((x) => x.id === id)!;
    let style: any = null;
    try { style = await basemapStyle(b); } catch { toast('Could not load the basemap. Check the connection.'); return; }
    if (token !== bmToken) return;                       // a newer choice arrived while loading
    const next = { layers: [] as string[], sources: [] as string[] };
    const pre = `bm_${token}_`;                          // exports and the veil code look for the "bm_" prefix
    if (style) {
      map.setGlyphs(style.glyphs);
      for (const sid of extraSprites) map.removeSprite(sid);
      extraSprites = [];
      // UGRC styles carry several sprite sheets (one per service); the default one is set, the others are added by id
      const sprites: { id: string; url: string }[] = typeof style.sprite === 'string' ? [{ id: 'default', url: style.sprite }] : style.sprite ?? [];
      for (const sp of sprites) {
        if (sp.id === 'default') map.setSprite(sp.url);
        else { map.addSprite(sp.id, sp.url); extraSprites.push(sp.id); }
      }
      for (const [k, src] of Object.entries<any>(style.sources)) { map.addSource(pre + k, src); next.sources.push(pre + k); }
      for (const l of style.layers) {
        const layer = { ...l, id: pre + l.id };
        if (l.source) layer.source = pre + l.source;
        // roads, water and land go under the data; place names go on top of it, as in the Community Profiles map
        map.addLayer(layer, l.type === 'symbol' ? undefined : 'fade-0'); next.layers.push(layer.id);
      }
      if (b.id === 'dark') {   // a scrim keeps the dark basemap quiet so the data reads first
        map.addLayer({ id: pre + 'scrim', type: 'background', paint: { 'background-color': '#08161c', 'background-opacity': 0.38 } }, 'fade-0'); next.layers.push(pre + 'scrim');
      }
    } else if (b.tiles) {
      map.addSource(pre + 'raster', { type: 'raster', tiles: b.tiles, tileSize: 256, maxzoom: b.maxzoom, attribution: b.attribution });
      map.addLayer({ id: pre + 'raster', type: 'raster', source: pre + 'raster' }, 'fade-0');
      next.sources.push(pre + 'raster'); next.layers.push(pre + 'raster');
    }
    // keep the old basemap on screen until the new one has drawn (or a few seconds have passed)
    if (style || b.tiles) await new Promise<void>((done) => { const t = setTimeout(done, 4000); map.once('idle', () => { clearTimeout(t); done(); }); });
    if (token !== bmToken) { dropBasemap(next); return; }  // superseded while waiting: this one was never shown for long
    dropBasemap(live); live = next;
    map.setPaintProperty('county-fill', 'fill-opacity', style || b.tiles ? 0 : 1);
    // the veils fade the basemap toward its own land color, so they suit light, dark and satellite alike
    const veil = b.id === 'none' ? css('--map-bg') : b.id === 'ugrc-hybrid' ? '#26332b' : b.swatch;
    for (let i = 0; i < d.fade.features.length; i++) map.setPaintProperty('fade-' + i, 'fill-color', veil);
  }
  $effect(() => { if (ready) applyBasemap(app.basemap); });

  // the selected project: filter its casing and thicker classed pieces
  $effect(() => {
    if (!ready) return;
    const id = app.selected === null ? '' : d.projects[app.selected].id;
    for (const l of ['sel-casing', 'sel-seg']) map.setFilter(l, ['==', ['get', 'plan_id'], id]);
    map.setFilter('sel-pt', ['all', ['==', ['geometry-type'], 'Point'], ['==', ['get', 'plan_id'], id]]);
  });

  // zoom requests
  $effect(() => {
    const f = app.fit;
    if (!ready || !f) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const b = f.bbox;
    map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: { top: 70, bottom: 150, left: 70, right: 70 }, maxZoom: 14, duration: reduce ? 0 : 700 });
  });
</script>

<main class="mapbox">
  <div bind:this={el} id="map" role="application" aria-label="Map of scored projects"></div>
  {#if loading}<div id="status">Loading map</div>{/if}
  {#if app.probe && !app.probe.hit}<FeatureCard {...pos} />{/if}
  <ClassDock />
</main>
