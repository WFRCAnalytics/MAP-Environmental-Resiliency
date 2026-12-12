import { parquetReadObjects } from 'hyparquet';
import { compressors } from 'hyparquet-compressors';
import { PIECE_FT } from './constants';
import type { Category, Config, Data, Layer, Project } from './types';

/** Where the files written by 3_export.qmd are served from. */
export const DATA_URL = new URL(import.meta.env.BASE_URL + 'data/', location.href).href;

async function json<T>(name: string): Promise<T> {
  const r = await fetch(DATA_URL + name);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return r.json();
}

async function parquet(name: string): Promise<Record<string, any>[]> {
  const r = await fetch(DATA_URL + name);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return parquetReadObjects({ file: await r.arrayBuffer(), compressors });
}

/** Loads everything the scoring needs: small JSON, two Parquet tables, and the county outlines. */
export async function loadData(): Promise<Data> {
  const [categories, layers, config, counties, fade, countyLines, projRows, segRows] = await Promise.all([
    json<Category[]>('categories.json'),
    json<Layer[]>('layers.json'),
    json<Config>('config.json'),
    json<GeoJSON.FeatureCollection>('counties.geojson'),
    json<GeoJSON.FeatureCollection>('fade.geojson'),
    json<GeoJSON.FeatureCollection>('county_lines.geojson'),
    parquet('projects.parquet'),
    parquet('segments.parquet'),
  ]);

  const projects: Project[] = projRows.map((r: any) => ({
    id: r.plan_id, name: r.name, description: r.description ?? '', county: (r.county ?? '').trim(),
    jurisdiction: r.jurisdiction ?? '', mode: r.mode, improvement: r.improvement_type ?? '', phase: r.phase ?? '',
    cost: r.cost == null ? null : Number(r.cost), miles: Number(r.length_miles ?? 0),
    from: (r.begin_place ?? '').trim(), to: (r.end_place ?? '').trim(),
    bbox: [r.west, r.south, r.east, r.north],
  }));
  const planIndex = new Map(projects.map((p, i) => [p.id, i]));

  // one typed array per layer: feet, or -1 when the layer is farther than the cap
  const n = segRows.length;
  const seg = {
    n, id: new Array<string>(n), plan: new Uint16Array(n), kind: new Uint8Array(n), len: new Float32Array(n), geo: new Float32Array(n),
    d: {} as Record<string, Int16Array>,
  };
  for (const l of layers) seg.d[l.layer] = new Int16Array(n);
  for (let i = 0; i < n; i++) {
    const r = segRows[i];
    seg.id[i] = r.seg_id;
    seg.plan[i] = planIndex.get(r.plan_id)!;
    seg.kind[i] = r.kind === 'point' ? 1 : 0;
    seg.geo[i] = Number(r.length_ft ?? 0);
    seg.len[i] = seg.kind[i] ? 0 : PIECE_FT;
    for (const l of layers) {
      const v = r[l.layer];
      seg.d[l.layer][i] = v == null ? -1 : Number(v);
    }
  }

  const layersByCat: Record<string, string[]> = {};
  const layerName: Record<string, string> = {};
  const layerCat: Record<string, string> = {};
  for (const c of categories) layersByCat[c.category] = [];
  for (const l of layers) {
    layersByCat[l.category].push(l.layer);
    layerName[l.layer] = l.name;
    layerCat[l.layer] = l.category;
  }
  return {
    categories, layers, config, projects, counties, fade, countyLines, seg,
    segIndex: new Map(seg.id.map((id, i) => [id, i])),
    layersByCat, layerName, layerCat,
  };
}
