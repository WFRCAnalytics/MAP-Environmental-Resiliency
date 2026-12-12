import { computeScores } from './scoring';
import { RAMP, FT_PER_MILE } from './constants';
import type { CatSetting, Data } from './types';

/** All state of the app. Settings are reactive; scores, totals and the ranking are derived from them. */
export class App {
  data = $state.raw<Data | null>(null);
  theme = $state<'light' | 'dark'>('light');
  basemap = $state('positron');

  // score settings, starting from the 2023 defaults
  buffer = $state(100);
  cat = $state<Record<string, CatSetting>>({});
  counts = $state<Record<string, boolean>>({});     // layer counts in the score
  openCats = $state<Record<string, boolean>>({});   // category expanded in the panel

  // map settings
  shown = $state<Record<string, boolean>>({});      // layer drawn on the map
  opacity = $state<Record<string, number>>({});
  hiddenBins = $state<Record<number, boolean>>({});

  // projects panel
  mode = $state('All');
  rankBin = $state(2);
  /** rank projects by the counted miles or by their share of own length in the chosen classes */
  rankBy = $state<'length' | 'percent'>('length');
  reportOpen = $state(false);
  segTableOpen = $state(false);
  selected = $state<number | null>(null);           // project index
  piece = $state<number | null>(null);              // selected piece (segment index)
  fit = $state<{ bbox: [number, number, number, number]; n: number } | null>(null);

  // dialogs
  searchOpen = $state(false);
  /** where the main map is looking, so the basemap picker can preview that same place */
  view = $state.raw<{ center: [number, number]; zoom: number }>({ center: [-111.9, 40.9], zoom: 8 });
  exportOpen = $state(false);
  methodsOpen = $state(false);

  init(data: Data) {
    const cat: Record<string, CatSetting> = {};
    for (const c of data.categories) cat[c.category] = { weight: c.default_weight, maxout: c.default_max_out, buffer: data.config.default_buffer_ft };
    this.cat = cat;
    this.buffer = data.config.default_buffer_ft;
    for (const l of data.layers) { this.counts[l.layer] = true; this.shown[l.layer] = false; this.opacity[l.layer] = 0.6; }
    this.data = data;
  }

  get palette() { return RAMP[this.theme]; }

  scores = $derived.by(() => (this.data ? computeScores(this.data, this.cat, this.counts) : null));

  /** how many settings differ from the 2023 defaults */
  changes = $derived.by(() => {
    const d = this.data; if (!d) return 0;
    let n = 0;
    for (const c of d.categories) {
      const s = this.cat[c.category];
      if (s.weight !== c.default_weight) n++;
      if (s.maxout !== c.default_max_out) n++;
      if (s.buffer !== d.config.default_buffer_ft) n++;
    }
    for (const l of d.layers) if (!this.counts[l.layer]) n++;
    return n;
  });

  /** feet of line in each class (points are not lengths), for the chosen mode */
  classFeet = $derived.by(() => {
    const ft = new Float64Array(6); let total = 0;
    const d = this.data, sc = this.scores;
    if (!d || !sc) return { ft, total };
    const { seg, projects } = d;
    for (let i = 0; i < seg.n; i++) {
      if (seg.kind[i]) continue;
      if (this.mode !== 'All' && projects[seg.plan[i]].mode !== this.mode) continue;
      ft[sc.bin[i]] += seg.len[i]; total += seg.len[i];
    }
    return { ft, total };
  });

  /** per project and class: feet of line, or 1 per point */
  projBin = $derived.by(() => {
    const d = this.data, sc = this.scores;
    if (!d || !sc) return new Float64Array(0);
    const out = new Float64Array(d.projects.length * 6);
    for (let i = 0; i < d.seg.n; i++) out[d.seg.plan[i] * 6 + sc.bin[i]] += d.seg.kind[i] ? 1 : d.seg.len[i];
    return out;
  });

  /** per project and category: feet of line with a checked layer of the category within its search distance */
  catFeet = $derived.by(() => {
    const d = this.data, sc = this.scores;
    if (!d || !sc) return new Float64Array(0);
    const nc = d.categories.length, out = new Float64Array(d.projects.length * nc);
    d.categories.forEach((c, k) => {
      const h = sc.hit[c.category];
      for (let i = 0; i < d.seg.n; i++) if (h[i]) out[d.seg.plan[i] * nc + k] += d.seg.len[i];
    });
    return out;
  });

  /** every project in the chosen classes, ranked; `rows` is the top 25 shown in the panel */
  ranking = $derived.by(() => {
    const d = this.data;
    type Row = { p: number; cum: number; tot: number; pct: number };
    if (!d) return { rows: [] as Row[], all: [] as Row[], count: 0 };
    const rows: Row[] = [];
    for (let p = 0; p < d.projects.length; p++) {
      if (this.mode !== 'All' && d.projects[p].mode !== this.mode) continue;
      let tot = 0, cum = 0;
      for (let b = 0; b < 6; b++) { const v = this.projBin[p * 6 + b]; tot += v; if (b <= this.rankBin) cum += v; }
      if (cum > 0) rows.push({ p, cum, tot, pct: cum / tot });
    }
    if (this.rankBy === 'percent') rows.sort((a, b) => b.pct - a.pct || b.cum - a.cum);
    else rows.sort((a, b) => b.cum - a.cum);
    return { rows: rows.slice(0, 25), all: rows, count: rows.length };
  });

  /** is the piece drawn? (mode filter and class toggles) */
  isVisible(i: number): boolean {
    const d = this.data!, sc = this.scores!;
    return (this.mode === 'All' || d.projects[d.seg.plan[i]].mode === this.mode) && !this.hiddenBins[sc.bin[i]];
  }

  select(p: number, zoom = false) {
    this.selected = p; this.piece = null;
    if (zoom) this.zoomTo(p);
  }
  selectPiece(i: number) { this.piece = i; this.selected = this.data!.seg.plan[i]; }
  clearSelection() { this.selected = null; this.piece = null; }
  zoomTo(p: number) { this.fit = { bbox: this.data!.projects[p].bbox, n: (this.fit?.n ?? 0) + 1 }; }

  resetScore() {
    const d = this.data!;
    for (const c of d.categories) this.cat[c.category] = { weight: c.default_weight, maxout: c.default_max_out, buffer: d.config.default_buffer_ft };
    for (const l of d.layers) this.counts[l.layer] = true;
    this.buffer = d.config.default_buffer_ft;
  }
  setBuffer(ft: number) { this.buffer = ft; for (const k in this.cat) this.cat[k].buffer = ft; }
  setAllShown(on: boolean) { for (const l of this.data!.layers) this.shown[l.layer] = on; }

  miles(ft: number) { return ft / FT_PER_MILE; }
}

export const app = new App();
