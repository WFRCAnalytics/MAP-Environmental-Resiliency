import type { Map as MlMap } from 'maplibre-gl';
import { BASEMAPS, BIN_NAMES, WIDTH_BY_CLASS, CAT_COL, FT_PER_MILE, MODE_SHORT, TOPN, VIEW_NAMES, RANK_OPTS } from './constants';
import logoUrl from '../assets/wfrc-white.png';
import { app } from './app.svelte';
import { pieceCatScores } from './scoring';
import { toast } from './ui.svelte';

function download(name: string, text: string, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const csvCell = (v: unknown) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const esc = (s: string) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const css = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

/** The scored pieces: score, class, layers counted per category and the names of the layers within distance. */
export function exportPiecesCsv() {
  const d = app.data!, sc = app.scores!;
  const head = ['seg_id', 'plan_id', 'project', 'mode', 'county', 'geometry_length_ft', 'score_percent', 'class', 'class_view', ...d.categories.map((c) => c.name + ' (layers counted)'), 'layers_within_distance'];
  const rows = [head.map(csvCell).join(',')];
  for (let i = 0; i < d.seg.n; i++) {
    const pr = d.projects[d.seg.plan[i]];
    const row: unknown[] = [d.seg.id[i], pr.id, pr.name, pr.mode, pr.county, d.seg.kind[i] ? '' : Math.round(d.seg.geo[i]), Math.round(sc.share[i] * 1000) / 10, BIN_NAMES[sc.bin[i]], VIEW_NAMES[app.classView]];
    const names: string[] = [];
    for (const c of d.categories) {
      const st = app.cat[c.category]; let h = 0;
      for (const l of d.layersByCat[c.category]) {
        const dist = d.seg.d[l][i];
        if (app.counts[l] && dist >= 0 && dist < st.buffer) { h++; names.push(d.layerName[l]); }
      }
      row.push(Math.min(h, st.maxout));
    }
    row.push(names.join('; '));
    rows.push(row.map(csvCell).join(','));
  }
  download('rtp-2027-scored-pieces.csv', '\ufeff' + rows.join('\r\n'), 'text/csv');
  toast(`Saved ${d.seg.n.toLocaleString()} scored pieces as CSV`);
}

/** Scored pieces as GeoJSON (WGS84) for ArcGIS Pro or QGIS: the geometry file is fetched once, then the current scores are joined to it. */
export async function exportPiecesGeoJson() {
  const d = app.data!, sc = app.scores!;
  toast('Preparing the GIS file…');
  let gj: { type: string; features: { type: string; properties: Record<string, unknown>; geometry: unknown }[] };
  try { gj = await (await fetch(`${import.meta.env.BASE_URL}data/pieces.geojson`)).json(); }
  catch { toast('Could not load the geometry file. Try again.'); return; }
  const at = new Map<string, number>();
  for (let i = 0; i < d.seg.n; i++) at.set(d.seg.id[i], i);
  const feats = [];
  for (const f of gj.features) {
    const i = at.get(String(f.properties.seg_id));
    if (i === undefined) continue;
    const pr = d.projects[d.seg.plan[i]];
    const props: Record<string, unknown> = { seg_id: d.seg.id[i], plan_id: pr.id, project: pr.name, mode: pr.mode, county: pr.county,
      length_ft: d.seg.kind[i] ? null : Math.round(d.seg.geo[i]), score_pct: Math.round(sc.share[i] * 1000) / 10, class: BIN_NAMES[sc.bin[i]], class_no: sc.bin[i] + 1, class_view: VIEW_NAMES[app.classView] };
    const cs = pieceCatScores(d, app.cat, app.counts, i);
    d.categories.forEach((c, k) => { props['cat_' + c.category] = Math.round(cs[k] * 100) / 100; });
    feats.push({ type: 'Feature', properties: props, geometry: f.geometry });
  }
  download('rtp-2027-scored-pieces.geojson', JSON.stringify({ type: 'FeatureCollection', name: 'rtp_2027_scored_pieces', features: feats }), 'application/geo+json');
  toast(`Saved ${feats.length.toLocaleString()} scored pieces as GeoJSON`);
}

/**
 * The ranking as a table: every ranked project (in the chosen mode and classes) with the counted miles of line that have a checked layer of
 * each category within that category's search distance. The two lines above the rows repeat the weights and distances in force.
 */
export function reportTable() {
  const d = app.data!, nc = d.categories.length, mi = (ft: number) => Math.round((ft / FT_PER_MILE) * 1000) / 1000;
  const head = ['Rank', 'Plan ID', 'Project', 'From', 'To', 'Mode', 'County', 'Cost ($)', 'Counted miles', ...d.categories.map((c) => c.name)];
  const settings = [
    ['', '', '', '', '', '', '', '', 'Classes', `${VIEW_NAMES[app.classView]}, counted: ${RANK_OPTS[app.rankBin]}`, ...d.categories.slice(1).map(() => '')],
    ['', '', '', '', '', '', '', '', 'Weight', ...d.categories.map((c) => String(app.cat[c.category].weight))],
    ['', '', '', '', '', '', '', '', 'Search distance (ft)', ...d.categories.map((c) => String(app.cat[c.category].buffer))],
    ['', '', '', '', '', '', '', '', 'Max out', ...d.categories.map((c) => String(app.cat[c.category].maxout))],
  ];
  const rows = app.ranking.all.slice(0, TOPN[app.reportN]).map((r, k) => {
    const p = d.projects[r.p];
    return [k + 1, p.id, p.name, p.from, p.to, MODE_SHORT[p.mode] ?? p.mode, p.county, p.cost ?? '', p.miles ? mi(r.tot) : 'point',
      ...d.categories.map((_, c) => { const v = app.catFeet[r.p * nc + c]; return v > 0 ? mi(v) : ''; })];
  });
  return { head, settings, rows };
}
export function exportReportCsv() {
  const t = reportTable();
  download('rtp-2027-category-report.csv', '\ufeff' + [t.head, ...t.settings, ...t.rows].map((r) => r.map(csvCell).join(',')).join('\r\n'), 'text/csv');
  toast(`Saved ${t.rows.length.toLocaleString()} projects as CSV`);
}
export async function copyReport() {
  const t = reportTable();
  try { await navigator.clipboard.writeText([t.head, ...t.settings, ...t.rows].map((r) => r.join('\t')).join('\n')); toast('Table copied. Paste it into Excel or Word.'); }
  catch { toast('Could not copy. Use the CSV download instead.'); }
}

/** The selected project's pieces: number, real length, percent of the highest piece score, score and the score in each category. */
export function segmentTable(p: number) {
  const d = app.data!, sc = app.scores!;
  const head = ['Segment', 'Length (ft)', '% of highest', 'Score', ...d.categories.map((c) => c.name)];
  const rows: { i: number; cells: (string | number)[] }[] = [];
  for (let i = 0; i < d.seg.n; i++) {
    if (d.seg.plan[i] !== p) continue;
    const cs = pieceCatScores(d, app.cat, app.counts, i);
    rows.push({ i, cells: [Number(d.seg.id[i].split('-').pop()), d.seg.kind[i] ? 'point' : Math.round(d.seg.geo[i]),
      Math.round(sc.share[i] * 1000) / 10, Math.round(sc.score[i] * 100) / 100, ...cs.map((v) => (v > 0 ? Math.round(v * 100) / 100 : ''))] });
  }
  const settings = ['Weight', 'Search distance (ft)', 'Max out'].map((n, k) => ['', '', '', n, ...d.categories.map((c) => String([app.cat[c.category].weight, app.cat[c.category].buffer, app.cat[c.category].maxout][k]))]);
  return { head, settings, rows };
}
export function exportSegmentsCsv(p: number) {
  const d = app.data!, t = segmentTable(p);
  download(`rtp-2027-${d.projects[p].id}-segments.csv`, '\ufeff' + [t.head, ...t.settings, ...t.rows.map((r) => r.cells)].map((r) => r.map(csvCell).join(',')).join('\r\n'), 'text/csv');
  toast(`Saved ${t.rows.length} segments as CSV`);
}
export async function copySegments(p: number) {
  const t = segmentTable(p);
  try { await navigator.clipboard.writeText([t.head, ...t.settings, ...t.rows.map((r) => r.cells)].map((r) => r.join('\t')).join('\n')); toast('Table copied. Paste it into Excel or Word.'); }
  catch { toast('Could not copy. Use the CSV download instead.'); }
}

/** One row per project with the miles in each class. */
export function exportProjectsCsv() {
  const d = app.data!;
  const head = ['plan_id', 'project', 'mode', 'county', 'miles_total', 'miles_counted', ...BIN_NAMES.map((n) => 'miles_' + n.toLowerCase().replace(/[- ]/g, '_')), 'class_view'];
  const rows = [head.join(',')];
  d.projects.forEach((p, k) => {
    rows.push([p.id, p.name, p.mode, p.county, p.miles, p.miles ? Math.round((Array.from({ length: 6 }, (_, b) => app.projBin[k * 6 + b]).reduce((x, y) => x + y, 0) / FT_PER_MILE) * 1000) / 1000 : '', ...BIN_NAMES.map((_, b) => (p.miles ? Math.round((app.projBin[k * 6 + b] / FT_PER_MILE) * 1000) / 1000 : '')), VIEW_NAMES[app.classView]].map(csvCell).join(','));
  });
  download('rtp-2027-project-summary.csv', '\ufeff' + rows.join('\r\n'), 'text/csv');
  toast(`Saved ${d.projects.length.toLocaleString()} projects as CSV`);
}

/** The current map view as SVG: same background, county outlines, visible layers, classed projects and a legend. */
/** What the basemap looks like right now: hide every project and county layer for one frame and read the canvas. */
async function basemapImage(map: MlMap): Promise<string | null> {
  const keep = (id: string) => id === 'bg' || id.startsWith('bm_');
  const hidden = map.getStyle().layers.filter((l) => !keep(l.id) && map.getLayoutProperty(l.id, 'visibility') !== 'none').map((l) => l.id);
  if (!map.getStyle().layers.some((l) => l.id.startsWith('bm_'))) return null;
  hidden.forEach((id) => map.setLayoutProperty(id, 'visibility', 'none'));
  // drawn at 3x the pixel ratio (at least) so roads and labels stay sharp when the SVG or PNG is enlarged; the cap keeps the canvas allowed
  const prev = map.getPixelRatio(), box = map.getCanvas().getBoundingClientRect();
  map.setPixelRatio(Math.max(1, Math.min(3, 6000 / Math.max(box.width, box.height))));
  try {
    await new Promise<void>((r) => { const t = setTimeout(r, 20000); map.once('idle', () => { clearTimeout(t); r(); }); map.triggerRepaint(); });
    return await new Promise<string>((r) => { map.once('render', () => r(map.getCanvas().toDataURL('image/png'))); map.triggerRepaint(); });
  } finally {
    map.setPixelRatio(prev);
    hidden.forEach((id) => map.setLayoutProperty(id, 'visibility', 'visible'));
  }
}

/** An image file as a data URL, so it travels inside the SVG. */
async function toDataUrl(url: string): Promise<string | null> {
  try {
    const b = await (await fetch(url)).blob();
    return await new Promise((r) => { const f = new FileReader(); f.onload = () => r(String(f.result)); f.readAsDataURL(b); });
  } catch { return null; }
}

/** Builds the SVG text of the current map view. */
async function buildSvg(map: MlMap): Promise<{ svg: string; W: number; H: number }> {
  const basemap = await basemapImage(map);
  // the layers were hidden for one frame to read the basemap; wait for a frame that draws them again, or the queries below find nothing
  await new Promise<void>((r) => { map.once('idle', () => r()); map.triggerRepaint(); });
  const d = app.data!, sc = app.scores!, pal = app.palette;
  const cv = map.getCanvas(), W = cv.clientWidth, H = cv.clientHeight;
  const P = (c: number[]) => { const q = map.project(c as [number, number]); return `${Math.round(q.x * 10) / 10} ${Math.round(q.y * 10) / 10}`; };
  const ring = (r: number[][]) => 'M' + r.map(P).join('L') + 'Z';
  const line = (l: number[][]) => 'M' + l.map(P).join('L');
  const path = (g: GeoJSON.Geometry): string => {
    switch (g.type) {
      case 'Polygon': return g.coordinates.map(ring).join('');
      case 'MultiPolygon': return g.coordinates.map((pl) => pl.map(ring).join('')).join('');
      case 'LineString': return line(g.coordinates);
      case 'MultiLineString': return g.coordinates.map(line).join('');
      default: return '';
    }
  };
  const z = map.getZoom(), lw = z < 9 ? 2 : z < 11 ? 2.8 : z < 13 ? 4 : 5.5, pr = z < 9 ? 4 : z < 12 ? 5 : 7;
  let s = `<rect width="${W}" height="${H}" fill="${css('--map-bg')}"/>`;
  if (basemap) s += `<image id="basemap" href="${basemap}" x="0" y="0" width="${W}" height="${H}"/>`;
  if (!basemap) s += `<path d="${d.counties.features.map((f) => path(f.geometry)).join('')}" fill="${css('--county-fill')}" fill-rule="evenodd"/>`;
  // the same dashed white line on a soft dark one as on the screen
  const borders = d.countyLines.features.map((f) => path(f.geometry)).join('');
  s += `<g fill="none" stroke-linejoin="round"><path d="${borders}" stroke="#0b1f29" stroke-opacity=".55" stroke-width="3.2"/><path d="${borders}" stroke="#ffffff" stroke-opacity=".95" stroke-width="1.5" stroke-dasharray="4.5 3"/></g>`;

  for (const l of d.layers) {
    if (!app.shown[l.layer] || !map.getLayer('L_' + l.layer + '_fill')) continue;
    const col = CAT_COL[l.category], op = app.opacity[l.layer];
    let poly = '', ln = '', pts = '';
    for (const f of map.queryRenderedFeatures({ layers: ['L_' + l.layer + '_fill', 'L_' + l.layer + '_line', 'L_' + l.layer + '_pt'] })) {
      const g = f.geometry;
      if (g.type === 'Point') { const q = P(g.coordinates).split(' '); pts += `<circle cx="${q[0]}" cy="${q[1]}" r="3.5"/>`; }
      else if (g.type.includes('Polygon')) poly += path(g);
      else ln += path(g);
    }
    s += `<g id="layer-${l.layer}" data-name="${esc(l.name)}">`
      + (poly ? `<path d="${poly}" fill="${col}" fill-opacity="${op * 0.5}" stroke="${col}" stroke-opacity="${op}" stroke-width=".8" fill-rule="evenodd"/>` : '')
      + (ln ? `<path d="${ln}" fill="none" stroke="${col}" stroke-opacity="${op}" stroke-width="1"/>` : '')
      + (pts ? `<g fill="${col}" fill-opacity="${op}" stroke="${css('--surface')}" stroke-width=".8">${pts}</g>` : '')
      + '</g>';
  }

  const lines: string[][] = [[], [], [], [], [], []], points: string[][] = [[], [], [], [], [], []], seenPt = new Set<number>();
  for (const f of map.queryRenderedFeatures({ layers: ['seg-line', 'seg-pt'] })) {
    const i = d.segIndex.get(f.properties.seg_id as string);
    if (i === undefined || !app.isVisible(i)) continue;
    if (f.geometry.type === 'Point') {
      if (seenPt.has(i)) continue; seenPt.add(i);
      const q = P(f.geometry.coordinates).split(' ');
      points[sc.bin[i]].push(`<circle cx="${q[0]}" cy="${q[1]}" r="${pr}"/>`);
    } else lines[sc.bin[i]].push(path(f.geometry));
  }
  s += `<g id="projects" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="${lw}">`;
  for (let b = 5; b >= 0; b--) if (lines[b].length) s += `<path d="${lines[b].join('')}" stroke="${pal[b]}" stroke-width="${(lw * WIDTH_BY_CLASS[b]).toFixed(2)}" data-class="${BIN_NAMES[b]}"/>`;
  for (let b = 5; b >= 0; b--) if (points[b].length) s += `<g fill="${pal[b]}" stroke="${css('--surface')}" stroke-width="1.5">${points[b].join('')}</g>`;
  s += '</g>';

  // scale bar, bottom left of the map
  const lat = map.getCenter().lat, mPerPx = (78271.517 * Math.cos((lat * Math.PI) / 180)) / 2 ** z;
  const miPerPx = mPerPx / 1609.344, nice = [0.25, 0.5, 1, 2, 5, 10, 20, 50].filter((m) => m / miPerPx <= 130).pop() ?? 0.25;
  const sbW = nice / miPerPx, sbY = H - 22;
  s += `<g id="scalebar"><rect x="12" y="${sbY - 16}" width="${sbW + 28}" height="32" rx="6" fill="${css('--surface')}" fill-opacity=".88"/>`
    + `<path d="M26 ${sbY + 3}v5h${sbW}v-5" fill="none" stroke="${css('--text')}" stroke-width="1.5"/>`
    + `<text x="26" y="${sbY - 3}" font-size="11" font-weight="600" fill="${css('--text')}">${nice} mi</text></g>`;

  // 1. page: header band with the logo, the map (clipped), a footer with the legend and the settings behind the picture
  const HEAD = 66, FOOT = 134, TOTAL = H + HEAD + FOOT, { ft, total } = app.classFeet, mi = (x: number) => x / FT_PER_MILE;
  const top = mi(ft[0] + ft[1] + ft[2]), fmt = (x: number) => x.toLocaleString('en-US', { maximumFractionDigits: x < 10 ? 1 : 0 });
  const bmk = BASEMAPS.find((b) => b.id === app.basemap);
  const credit = !bmk || bmk.id === 'none' ? '' : bmk.ugrc ? 'Basemap \u00A9 UGRC (Utah AGRC)' : bmk.attribution ?? 'Basemap \u00A9 OpenFreeMap \u00A9 OpenMapTiles, data from OpenStreetMap';
  const cats = d.categories.filter((c) => app.cat[c.category].weight !== c.default_weight);
  const buffers = new Set(d.categories.map((c) => app.cat[c.category].buffer));
  const settings = `Search distance ${buffers.size === 1 ? [...buffers][0] + ' ft' : 'varies by category'}. ` + (cats.length ? 'Weights changed: ' + cats.map((c) => `${c.name} ${app.cat[c.category].weight}`).join(', ') + '.' : 'All category weights at their defaults.');
  const ink = css('--text'), muted = css('--muted'), hair = css('--border'), face = css('--surface'), frame = css('--frame') || '#10313f';
  const logo = await toDataUrl(logoUrl);
  let o = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${TOTAL}" viewBox="0 0 ${W} ${TOTAL}" font-family="Overpass, 'Segoe UI', Arial, sans-serif">`;
  o += `<title>2027 RTP environmental impact and resiliency</title><defs><clipPath id="mapclip"><rect width="${W}" height="${H}"/></clipPath></defs>`;
  o += `<rect width="${W}" height="${TOTAL}" fill="${face}"/>`;
  // header
  o += `<rect width="${W}" height="${HEAD}" fill="${frame}"/>`;
  if (logo) o += `<image href="${logo}" x="18" y="14" width="${Math.round(38 * 530 / 300)}" height="38"/>`;
  const tx = 18 + Math.round(38 * 530 / 300) + 16;
  o += `<text x="${tx}" y="31" font-size="19" font-weight="800" fill="#ffffff">Environmental impact and resiliency</text>`;
  o += `<text x="${tx}" y="50" font-size="12" fill="#ffffff" fill-opacity=".72">2027 Regional Transportation Plan projects scored by how close they come to environmental and social features</text>`;
  // map
  o += `<g transform="translate(0 ${HEAD})"><g clip-path="url(#mapclip)">${s}</g></g>`;
  // footer
  const fy = HEAD + H;
  o += `<line x1="0" x2="${W}" y1="${fy + .5}" y2="${fy + .5}" stroke="${hair}"/>`;
  o += `<text x="18" y="${fy + 30}" font-size="14" font-weight="800" fill="${ink}">${top.toFixed(1)} of ${Math.round(mi(total)).toLocaleString('en-US')} miles of project lines score medium-high or higher</text>`;
  o += `<text x="${W - 18}" y="${fy + 30}" font-size="12" text-anchor="end" fill="${muted}">Classes: ${VIEW_NAMES[app.classView]}</text>`;
  // one stacked bar shows the share of every class at a glance, the columns below give the numbers
  const bw = W - 36;
  o += `<clipPath id="barclip"><rect x="18" y="${fy + 42}" width="${bw}" height="10" rx="5"/></clipPath><g clip-path="url(#barclip)"><rect x="18" y="${fy + 42}" width="${bw}" height="10" fill="${hair}"/>`;
  let acc = 18;
  BIN_NAMES.forEach((_, b) => { const w = total ? (ft[b] / total) * bw : 0; o += `<rect x="${acc}" y="${fy + 42}" width="${w}" height="10" fill="${pal[b]}"/>`; acc += w; });
  o += '</g>';
  const colW = bw / 6;
  BIN_NAMES.forEach((n, b) => {
    const x = 18 + b * colW;
    o += `<rect x="${x}" y="${fy + 70}" width="10" height="10" rx="3" fill="${pal[b]}" stroke="${hair}" stroke-width=".6"/>`
      + `<text x="${x + 16}" y="${fy + 79}" font-size="12" font-weight="700" fill="${ink}">${n}</text>`
      + `<text x="${x}" y="${fy + 99}" font-size="15" font-weight="800" fill="${ink}">${fmt(mi(ft[b]))}<tspan font-size="11" font-weight="400" fill="${muted}"> mi, ${total ? Math.round((ft[b] / total) * 100) : 0}%</tspan></text>`;
  });
  o += `<text x="18" y="${fy + 123}" font-size="10.5" fill="${muted}">${esc(settings)}</text>`;
  o += `<text x="${W - 18}" y="${fy + 123}" font-size="10.5" text-anchor="end" fill="${muted}">${esc(credit)}${credit ? '. ' : ''}WFRC, ${new Date().getFullYear()}</text>`;
  s = o + '</svg>';
  return { svg: s, W, H: TOTAL };
}

export async function exportMapSvg(map: MlMap) {
  const { svg } = await buildSvg(map);
  download('rtp-2027-environmental-impact-map.svg', svg, 'image/svg+xml');
  toast('Saved the current map view as SVG');
}

/** The same picture as a PNG at twice the screen size (the SVG is drawn onto a canvas). */
export async function exportMapPng(map: MlMap) {
  const { svg, W, H } = await buildSvg(map);
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('image')); img.src = url; });
    const k = 2, cv = document.createElement('canvas');
    cv.width = W * k; cv.height = H * k;
    const ctx = cv.getContext('2d')!;
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
    const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, 'image/png'));
    if (!blob) throw new Error('png');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'rtp-2027-environmental-impact-map.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Saved the current map view as PNG');
  } catch { toast('Could not make the PNG. Try the SVG instead.'); }
  finally { URL.revokeObjectURL(url); }
}

export { MODE_SHORT };
