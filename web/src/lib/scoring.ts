import type { CatSetting, Data, Scores } from './types';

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
): Scores {
  const { seg, categories, layersByCat, config } = data;
  const n = seg.n;
  const score = new Float32Array(n);
  const reach: Record<string, number> = {};

  for (const c of categories) {
    const st = cat[c.category];
    const weight = st.weight, maxout = st.maxout, buf = st.buffer;
    const arrs = layersByCat[c.category].filter((l) => counts[l]).map((l) => seg.d[l]);
    const div = Math.min(maxout, arrs.length);
    const f = div ? weight / div : 0;
    let reached = 0;
    for (let i = 0; i < n; i++) {
      let hits = 0;
      for (let k = 0; k < arrs.length; k++) {
        const d = arrs[k][i];
        if (d >= 0 && d < buf) hits++;
      }
      if (hits > 0) reached++;
      score[i] += Math.min(hits, maxout) * f;
    }
    reach[c.category] = reached / n;
  }

  let max = 0;
  for (let i = 0; i < n; i++) if (score[i] > max) max = score[i];
  const share = new Float32Array(n);
  const bin = new Uint8Array(n);
  const lows = config.bin_lows;
  for (let i = 0; i < n; i++) {
    const s = max ? score[i] / max : 0;
    share[i] = s;
    let b = 0;
    while (b < lows.length - 1 && s < lows[b]) b++;
    bin[i] = b;
  }
  return { score, share, bin, reach };
}
