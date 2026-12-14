import { BIN_RANGES, HOT_CUTS, HOT_RANGES, type ClassView } from './constants';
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
  view: ClassView = 'hotspot',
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
  // every view but the 2023 one: the lowest score of Highest, High, Medium-high and Medium; above zero and below those is Low
  const cut = view === 'cutoffs' ? [] : viewCuts(view, data, score, max);
  for (let i = 0; i < n; i++) {
    const s = max ? score[i] / max : 0;
    share[i] = s;
    let b = 0;
    if (view === 'cutoffs') {
      while (b < lows.length - 1 && s < lows[b]) b++;
    } else {
      const x = score[i];
      b = x <= 0 ? 5 : x >= cut[0] ? 0 : x >= cut[1] ? 1 : x >= cut[2] ? 2 : x >= cut[3] ? 3 : 4;
    }
    bin[i] = b;
  }
  return { score, share, bin, reach, hit, ranges: classRanges(view, cut, max) };
}

/** Class thresholds (raw scores) for the views that move with the scores, taken from the line pieces that score above zero. */
function viewCuts(view: Exclude<ClassView, 'cutoffs'>, data: Data, score: Float32Array, max: number): number[] {
  if (view === 'equal-interval') return [0.8, 0.6, 0.4, 0.2].map((f) => f * max - 1e-4);
  const v: number[] = [];
  for (let i = 0; i < data.seg.n; i++) if (!data.seg.kind[i] && score[i] > 0) v.push(score[i]);
  if (!v.length) return [Infinity, Infinity, Infinity, Infinity];
  v.sort((a, b) => a - b);
  if (view === 'hotspot') return HOT_CUTS.map((f) => v[Math.max(0, v.length - Math.ceil(f * v.length))]);

  // Group equal scores (to a thousandth of the highest), so both methods work on at most 1,000 values and stay fast while a slider moves.
  const low: number[] = [], count = [0], sum = [0], squares = [0];
  let last = -1;
  for (const x of v) {
    const key = Math.round((x / max) * 1000);
    if (key !== last) { last = key; low.push(x); count.push(count[count.length - 1]); sum.push(sum[sum.length - 1]); squares.push(squares[squares.length - 1]); }
    const g = low.length;
    count[g]++; sum[g] += x; squares[g] += x * x;
  }
  const n = low.length;
  if (n <= 5) return [0, 1, 2, 3].map((b) => low[Math.max(0, n - 1 - b)]);
  const start: number[] = [];   // first group of the second to fifth class, from the bottom
  if (view === 'equal-count') {
    // each boundary goes where the running count is closest to a fifth, two fifths and so on
    let i = 0;
    for (let t = 1; t <= 4; t++) {
      const target = (t / 5) * v.length;
      i++;
      while (i < n - (5 - t) && Math.abs(count[i + 1] - target) <= Math.abs(count[i] - target)) i++;
      start.push(i);
    }
  } else {
    // natural breaks (Jenks): the five classes with the smallest total squared distance from their class means
    const cost = (i: number, j: number) => { const c = count[j] - count[i], s = sum[j] - sum[i]; return squares[j] - squares[i] - (s * s) / c; };
    let best = Array.from({ length: n + 1 }, (_, j) => (j ? cost(0, j) : 0));
    const from: Int32Array[] = [];
    for (let k = 2; k <= 5; k++) {
      const next = new Array<number>(n + 1).fill(Infinity), f = new Int32Array(n + 1);
      for (let j = k; j <= n; j++) for (let i = k - 1; i < j; i++) { const c = best[i] + cost(i, j); if (c < next[j]) { next[j] = c; f[j] = i; } }
      best = next; from.push(f);
    }
    for (let k = from.length - 1, j = n; k >= 0; k--) { j = from[k][j]; start.unshift(j); }
  }
  return start.reverse().map((i) => low[i]);
}

/** What each class holds, in words, for the class tooltips. */
function classRanges(view: ClassView, cut: number[], max: number): string[] {
  if (view === 'cutoffs') return BIN_RANGES;
  if (view === 'hotspot') return HOT_RANGES;
  const p = cut.map((c) => (Number.isFinite(c) && max ? Math.round((c / max) * 1000) / 10 : null));
  const mid = [1, 2, 3].map((b) => (p[b] === null || p[b] === p[b - 1] ? 'None at these settings' : `${p[b]}% to under ${p[b - 1]}% of the highest piece score`));
  return [p[0] === null ? 'None at these settings' : `${p[0]}% or more of the highest piece score`, ...mid,
    p[3] === null ? 'None at these settings' : `Above zero, under ${p[3]}%`, 'No counted layer in reach'];
}
