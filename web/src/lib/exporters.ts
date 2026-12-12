import type { Map as MlMap } from 'maplibre-gl';
import { BIN_NAMES, CAT_COL, FT_PER_MILE, MODE_SHORT } from './constants';
import { app } from './app.svelte';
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
  const head = ['seg_id', 'plan_id', 'project', 'mode', 'county', 'length_ft', 'score_percent', 'class', ...d.categories.map((c) => c.name + ' (layers counted)'), 'layers_within_distance'];
  const rows = [head.map(csvCell).join(',')];
  for (let i = 0; i < d.seg.n; i++) {
    const pr = d.projects[d.seg.plan[i]];
    const row: unknown[] = [d.seg.id[i], pr.id, pr.name, pr.mode, pr.county, d.seg.kind[i] ? '' : d.seg.len[i], Math.round(sc.share[i] * 1000) / 10, BIN_NAMES[sc.bin[i]]];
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

/** One row per project with the miles in each class. */
export function exportProjectsCsv() {
  const d = app.data!;
  const head = ['plan_id', 'project', 'mode', 'county', 'miles_total', ...BIN_NAMES.map((n) => 'miles_' + n.toLowerCase().replace(/[- ]/g, '_'))];
  const rows = [head.join(',')];
  d.projects.forEach((p, k) => {
    rows.push([p.id, p.name, p.mode, p.county, p.miles, ...BIN_NAMES.map((_, b) => (p.miles ? Math.round((app.projBin[k * 6 + b] / FT_PER_MILE) * 1000) / 1000 : ''))].map(csvCell).join(','));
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
  try {
    await new Promise((r) => { map.once('idle', r); map.triggerRepaint(); });
    return await new Promise<string>((r) => { map.once('render', () => r(map.getCanvas().toDataURL('image/png'))); map.triggerRepaint(); });
  } finally {
    hidden.forEach((id) => map.setLayoutProperty(id, 'visibility', 'visible'));
  }
}

export async function exportMapSvg(map: MlMap) {
  const basemap = await basemapImage(map);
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
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Overpass, Segoe UI, sans-serif">`;
  s += `<title>2027 RTP environmental impact</title><rect width="${W}" height="${H}" fill="${css('--map-bg')}"/>`;
  if (basemap) s += `<image id="basemap" href="${basemap}" x="0" y="0" width="${W}" height="${H}"/>`;
  s += `<g fill="${basemap ? 'none' : css('--county-fill')}" stroke="${css('--county-line')}" stroke-width="1" stroke-linejoin="round"${basemap ? ' stroke-opacity=".7"' : ''}>`;
  for (const f of d.counties.features) s += `<path d="${path(f.geometry)}" fill-rule="evenodd"/>`;
  s += '</g>';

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
  for (let b = 5; b >= 0; b--) if (lines[b].length) s += `<path d="${lines[b].join('')}" stroke="${pal[b]}" data-class="${BIN_NAMES[b]}"/>`;
  for (let b = 5; b >= 0; b--) if (points[b].length) s += `<g fill="${pal[b]}" stroke="${css('--surface')}" stroke-width="1.5">${points[b].join('')}</g>`;
  s += '</g>';

  const { ft, total } = app.classFeet, lx = 16, lh = 6 * 22 + 34, ly = H - 16 - lh;
  s += `<g id="legend" transform="translate(${lx} ${ly})"><rect width="196" height="${lh}" rx="10" fill="${css('--surface')}" stroke="${css('--border')}"/><text x="14" y="23" font-size="13" font-weight="800" fill="${css('--text')}">Impact on 2027 RTP projects</text>`;
  BIN_NAMES.forEach((n, b) => {
    const y = 40 + b * 22;
    s += `<rect x="14" y="${y - 9}" width="14" height="10" rx="2" fill="${pal[b]}" stroke="${css('--border')}"/><text x="36" y="${y}" font-size="12" fill="${css('--text')}">${n}</text><text x="182" y="${y}" font-size="12" text-anchor="end" fill="${css('--muted')}">${(ft[b] / FT_PER_MILE).toFixed(b < 2 ? 1 : 0)} mi</text>`;
  });
  s += '</g>';
  s += `<text x="${W - 12}" y="${H - 12}" font-size="11" text-anchor="end" fill="${css('--muted')}">WFRC 2027 RTP. Search distance ${app.buffer} ft.${total ? '' : ''}</text></svg>`;
  download('rtp-2027-environmental-impact-map.svg', s, 'image/svg+xml');
  toast('Saved the current map view as SVG');
}

export { MODE_SHORT };
