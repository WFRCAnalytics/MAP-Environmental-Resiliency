import { HOT_CUTS } from './constants';
import type { CatSetting, Data, Scores } from './types';

/** One piece's score in each category (same rule as below), for the segment table: weight x min(hits, max out) / min(max out, layers checked). */
export function pieceCatScores(data: Data, cat: Record<string, CatSetting>, counts: Record<string, boolean>, i: number): number[] {
  return data.categories.map((c) => {
    const st = cat[c.category], used = data.layersByCat[c.category].filter((l) => counts[l]);
    const div = Math.min(st.maxout, used.length);
    if (!div) return 0;
    let hits = 0;
    for (const l of used) { const v = data.seg.d[l][i]; if (v >= 0 && v < st.buffer) hits++; }
    return (Math.min(hits, st.maxout) / div) * st.weight;
  });
}

/**
 * The 2023 scoring rule on the pre-measured distances (see 3_export.qmd for the same rule in SQL).
 *
 *   category score = min(layers that count, max out) / min(max out, layers checked) x weight
 *   a layer counts when its distance is below the category's search distance
 *   piece score    = sum of category scores, as a share of the highest piece score
 */
export function computeScores(
  data: Data,
  cat: Record<string, CatSetting>,
  counts: Record<string, boolean>,
  view: 'cutoffs' | 'hotspot' = 'cutoffs',
): Scores {
  const { seg, categories, layersByCat, config } = data;
  const n = seg.n;
  const score = new Float32Array(n);
  const reach: Record<string, number> = {};
  const hit: Record<string, Uint8Array> = {};

  for (const c of categories) {
    const st = cat[c.category];
    const weight = st.weight, maxout = st.maxout, buf = st.buffer;
    const arrs = layersByCat[c.category].filter((l) => counts[l]).map((l) => seg.d[l]);
    const div = Math.min(maxout, arrs.length);
    const f = div ? weight / div : 0;
    let reached = 0;
    const h = (hit[c.category] = new Uint8Array(n));
    for (let i = 0; i < n; i++) {
      let hits = 0;
      for (let k = 0; k < arrs.length; k++) {
        const d = arrs[k][i];
        if (d >= 0 && d < buf) hits++;
      }
      if (hits > 0) { reached++; h[i] = 1; }
      score[i] += Math.min(hits, maxout) * f;
    }
    reach[c.category] = reached / n;
  }

  let max = 0;
  for (let i = 0; i < n; i++) if (score[i] > max) max = score[i];
  const share = new Float32Array(n);
  const bin = new Uint8Array(n);
  const lows = config.bin_lows;
  // hotspot view: thresholds from the ranked scores of the line pieces that score above zero
  let cut: number[] = [];
  if (view === 'hotspot') {
    const v: number[] = [];
    for (let i = 0; i < n; i++) if (!seg.kind[i] && score[i] > 0) v.push(score[i]);
    v.sort((a, b) => b - a);
    cut = HOT_CUTS.map((f) => (v.length ? v[Math.max(0, Math.min(v.length - 1, Math.ceil(f * v.length) - 1))] : Infinity));
  }
  for (let i = 0; i < n; i++) {
    const s = max ? score[i] / max : 0;
    share[i] = s;
    let b = 0;
    if (view === 'hotspot') {
      const x = score[i];
      b = x <= 0 ? 5 : x >= cut[0] ? 0 : x >= cut[1] ? 1 : x >= cut[2] ? 2 : x >= cut[3] ? 3 : 4;
    } else {
      while (b < lows.length - 1 && s < lows[b]) b++;
    }
    bin[i] = b;
  }
  return { score, share, bin, reach, hit };
}
