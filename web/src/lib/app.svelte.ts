import type { ClassView } from './constants';
import { computeScores } from './scoring';
import { RAMP, FT_PER_MILE, TOPN } from './constants';
import type { CatSetting, Data, Probe } from './types';

/** All state of the app. Settings are reactive; scores, totals and the ranking are derived from them. */
export class App {
  data = $state.raw<Data | null>(null);
  theme = $state<'light' | 'dark'>('light');
  basemap = $state('positron');

  // score settings, starting from the 2023 defaults
  buffer = $state(100);
  cat = $state<Record<string, CatSetting>>({});
  counts = $state<Record<string, boolean>>({});     // layer counts in the score
  /** category whose detail card is open (weight, distance, max out, layers) */
  detailCat = $state<string | null>(null);
  /** category under the pointer in the weight mix or the list: the other one lights up too */
  hoverCat = $state<string | null>(null);

  // map settings
  shown = $state<Record<string, boolean>>({});      // layer drawn on the map
  opacity = $state<Record<string, number>>({});
  hiddenBins = $state<Record<number, boolean>>({});
  /** how the scores are cut into classes (see VIEW_NAMES); hotspots is the default */
  classView = $state<ClassView>('hotspot');

  // projects panel
  mode = $state('All');
  rankBin = $state(2);
  /** rank projects by the counted miles or by their share of own length in the chosen classes */
  rankBy = $state<'length' | 'percent'>('length');
  /** how many ranked projects the list shows: index into TOPN */
  topN = $state(1);
  /** how many ranked projects the full report lists: index into TOPN */
  reportN = $state(4);
  insightsOpen = $state(false);
  reportOpen = $state(false);
  segTableOpen = $state(false);
  selected = $state<number | null>(null);           // project index
  piece = $state<number | null>(null);              // selected piece (segment index)
  /** the layer features under the last map click (card on the map, or a line in the project panel) */
  probe = $state.raw<Probe | null>(null);
  fit = $state<{ bbox: [number, number, number, number]; n: number } | null>(null);

  // dialogs
  searchOpen = $state(false);
  /** where the main map is looking, so the basemap picker can preview that same place */
  view = $state.raw<{ center: [number, number]; zoom: number }>({ center: [-111.9, 40.9], zoom: 8 });
  exportOpen = $state(false);
  methodsOpen = $state(false);
  maxoutOpen = $state(false);
  maxoutCat = $state<string | null>(null);

  init(data: Data) {
    const cat: Record<string, CatSetting> = {};
    for (const c of data.categories) cat[c.category] = { weight: c.default_weight, maxout: c.default_max_out, buffer: data.config.default_buffer_ft };
    this.cat = cat;
    this.buffer = data.config.default_buffer_ft;
    for (const l of data.layers) { this.counts[l.layer] = true; this.shown[l.layer] = false; this.opacity[l.layer] = 0.6; }
    this.data = data;
  }

  get palette() { return RAMP[this.theme]; }

  scores = $derived.by(() => (this.data ? computeScores(this.data, this.cat, this.counts, this.classView) : null));

  /** per layer: share of line pieces with the layer within its category's search distance (does the layer tell projects apart at this distance?) */
  layerShare = $derived.by(() => {
    const d = this.data; const out: Record<string, number> = {};
    if (!d) return out;
    const { seg } = d; let nl = 0;
    for (let i = 0; i < seg.n; i++) if (!seg.kind[i]) nl++;
    for (const l of d.layers) {
      const buf = this.cat[l.category]?.buffer ?? 0, a = seg.d[l.layer]; let h = 0;
      for (let i = 0; i < seg.n; i++) if (!seg.kind[i] && a[i] >= 0 && a[i] < buf) h++;
      out[l.layer] = nl ? h / nl : 0;
    }
    return out;
  });

  /** how many settings differ from the 2023 defaults */
  changes = $derived.by(() => {
    const d = this.data; if (!d) return 0;
    let n = 0;
    for (const c of d.categories) {
      const s = this.cat[c.category];
      if (s.weight !== c.default_weight) n++;
      if (s.maxout !== c.default_max_out) n++;
      if (s.own) n++;
    }
    if (this.buffer !== d.config.default_buffer_ft) n++;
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

  /** every project in the chosen classes, ranked; `rows` is the top N chosen in the panel */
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
    return { rows: rows.slice(0, TOPN[this.topN]), all: rows, count: rows.length };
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
  selectPiece(i: number) { this.probe = null; this.piece = i; this.selected = this.data!.seg.plan[i]; }
  clearSelection() { this.selected = null; this.piece = null; this.probe = null; }
  zoomTo(p: number) { this.fit = { bbox: this.data!.projects[p].bbox, n: (this.fit?.n ?? 0) + 1 }; }

  // ---- ranking stability: re-score with varied weights and distances and see where each project lands ----
  stab = $state.raw<null | { sig: string; runs: number; top: Uint16Array; best: Uint16Array; worst: Uint16Array }>(null);
  stabBusy = $state(0);   // runs done while the test is running, else 0
  /** the settings the stored stability result belongs to; a result with another signature is not shown */
  get sig() { return JSON.stringify([this.cat, this.counts, this.mode, this.rankBin, this.rankBy, this.classView]); }
  stabOk = $derived(!!this.stab && this.stab.sig === this.sig);

  async runStability(runs = 200, topN = 25) {
    const d = this.data; if (!d || this.stabBusy) return;
    const sig = this.sig, np = d.projects.length;
    const tot = new Float64Array(np);
    for (let i = 0; i < d.seg.n; i++) tot[d.seg.plan[i]] += d.seg.kind[i] ? 1 : d.seg.len[i];
    const inMode = (p: number) => this.mode === 'All' || d.projects[p].mode === this.mode;
    const top = new Uint16Array(np), best = new Uint16Array(np).fill(65535), worst = new Uint16Array(np);
    const base = this.cat, cap = d.config.cap_ft;
    for (let r = 0; r < runs; r++) {
      this.stabBusy = r + 1;
      const f = [0.5, 1, 2][Math.floor(Math.random() * 3)];
      const cat: Record<string, CatSetting> = {};
      for (const c of d.categories) {
        const b = base[c.category];
        cat[c.category] = { weight: Math.min(10, Math.max(0, b.weight + (Math.random() * 6 - 3))), maxout: b.maxout, buffer: Math.min(cap, Math.round(b.buffer * f)) };
      }
      const sc = computeScores(d, cat, this.counts, this.classView);
      const cum = new Float64Array(np);
      for (let i = 0; i < d.seg.n; i++) if (sc.bin[i] <= this.rankBin) cum[d.seg.plan[i]] += d.seg.kind[i] ? 1 : d.seg.len[i];
      const ids: number[] = [];
      for (let p = 0; p < np; p++) if (inMode(p) && cum[p] > 0) ids.push(p);
      if (this.rankBy === 'percent') ids.sort((a, b) => cum[b] / tot[b] - cum[a] / tot[a] || cum[b] - cum[a]);
      else ids.sort((a, b) => cum[b] - cum[a]);
      ids.forEach((p, k) => { const rk = k + 1; if (rk < best[p]) best[p] = rk; if (rk > worst[p]) worst[p] = rk; if (rk <= topN) top[p]++; });
      if (r % 4 === 3) await new Promise((res) => setTimeout(res));   // let the page breathe
    }
    this.stab = { sig, runs, top, best, worst };
    this.stabBusy = 0;
  }

  // ---- sensitivity: counted miles in the chosen classes at every search distance, other settings as they are ----
  // Always on the 2023 cut-offs: the classes of the other views move with the scores, so they would hide what the distance does.
  sens = $state.raw<null | { sig: string; ft: number[]; mi: number[]; projects: number[] }>(null);
  get sensSig() {
    const c: Record<string, [number, number]> = {};
    for (const k in this.cat) c[k] = [this.cat[k].weight, this.cat[k].maxout];
    return JSON.stringify([c, this.counts, this.mode, this.rankBin, this.rankBy]);
  }
  sensOk = $derived(!!this.sens && this.sens.sig === this.sensSig);
  async computeSensitivity() {
    const d = this.data; if (!d) return;
    const sig = this.sensSig, step = d.config.buffer_step_ft ?? 50, ft: number[] = [], mi: number[] = [], projects: number[] = [];
    const np = d.projects.length;
    for (let b = 0; b <= d.config.cap_ft; b += step) {
      const cat: Record<string, CatSetting> = {};
      for (const c of d.categories) cat[c.category] = { ...this.cat[c.category], buffer: b };
      const sc = computeScores(d, cat, this.counts, 'cutoffs');
      const cum = new Float64Array(np); let tot = 0;
      for (let i = 0; i < d.seg.n; i++) {
        if (sc.bin[i] > this.rankBin) continue;
        if (this.mode !== 'All' && d.projects[d.seg.plan[i]].mode !== this.mode) continue;
        const v = d.seg.kind[i] ? 0 : d.seg.len[i]; cum[d.seg.plan[i]] += v || 1e-9; tot += v;
      }
      let n = 0; for (let p = 0; p < np; p++) if (cum[p] > 0) n++;
      ft.push(b); mi.push(tot / FT_PER_MILE); projects.push(n);
      if (ft.length % 6 === 0) await new Promise((res) => setTimeout(res));
    }
    this.sens = { sig, ft, mi, projects };
  }

  resetScore() {
    const d = this.data!;
    for (const c of d.categories) this.cat[c.category] = { weight: c.default_weight, maxout: c.default_max_out, buffer: d.config.default_buffer_ft, own: false };
    for (const l of d.layers) this.counts[l.layer] = true;
    this.buffer = d.config.default_buffer_ft;
  }
  /** the all-categories distance: categories with their own distance keep it */
  setBuffer(ft: number) { this.buffer = ft; for (const k in this.cat) if (!this.cat[k].own) this.cat[k].buffer = ft; }
  /** a category's own distance */
  setCatBuffer(cat: string, ft: number) { this.cat[cat].buffer = ft; this.cat[cat].own = true; }
  /** back to following the all-categories distance */
  followBuffer(cat: string) { this.cat[cat].buffer = this.buffer; this.cat[cat].own = false; }
  setAllShown(on: boolean) { for (const l of this.data!.layers) this.shown[l.layer] = on; }

  miles(ft: number) { return ft / FT_PER_MILE; }
}

export const app = new App();
