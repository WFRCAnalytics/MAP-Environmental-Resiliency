export interface Category { category: string; name: string; default_weight: number; default_max_out: number; n_layers: number }
/** One layer feature found under a click: the layer, a one-line summary and the stored fields. */
export interface ProbeItem { key: string; name: string; cat: string; summary: string; fields: [string, string][] }
/** What a map click found: switched-on layer features under the point, and whether a project piece was hit too. */
export interface Probe { lngLat: [number, number]; hit: boolean; items: ProbeItem[]; more: number; anyOn: boolean }
export interface Layer { layer: string; category: string; name: string }
export interface Config { cap_ft: number; default_buffer_ft: number; buffer_step_ft?: number; bin_lows: number[]; bin_names: string[]; built: string }
export interface Project {
  id: string; name: string; description: string; county: string; jurisdiction: string;
  mode: string; improvement: string; phase: string; cost: number | null; miles: number;
  /** where the project starts and ends ("from X to Y"), empty when the source has none */ from: string; to: string;
  bbox: [number, number, number, number];
}
/** One scoring feature per row: a piece of a line (0.125 mile) or a point. d[layer][i] is feet, -1 when beyond the cap. */
export interface Segments {
  n: number; id: string[]; plan: Uint16Array; kind: Uint8Array;
  /** length counted in miles and percents: 660 ft for a line piece, 0 for a point */ len: Float32Array;
  /** real length of the piece geometry in feet */ geo: Float32Array;
  d: Record<string, Int16Array>;
}
export interface Data {
  categories: Category[]; layers: Layer[]; config: Config; projects: Project[];
  counties: GeoJSON.FeatureCollection; fade: GeoJSON.FeatureCollection; countyLines: GeoJSON.FeatureCollection; seg: Segments;
  segIndex: Map<string, number>;
  layersByCat: Record<string, string[]>; layerName: Record<string, string>; layerCat: Record<string, string>;
}
/** `own`: the category has its own search distance; otherwise it follows the all-categories one */
export interface CatSetting { weight: number; maxout: number; buffer: number; own?: boolean }
export interface Scores { score: Float32Array; share: Float32Array; bin: Uint8Array; reach: Record<string, number>; /** per category: 1 when a checked layer of it is within the category's search distance */ hit: Record<string, Uint8Array>; /** what each class holds, in words */ ranges: string[] }
