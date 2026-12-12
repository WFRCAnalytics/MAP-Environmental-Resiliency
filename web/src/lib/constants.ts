export const BIN_NAMES = ['Highest', 'High', 'Medium-high', 'Medium', 'Low', 'No impact'];
export const BIN_RANGES = ['95% or more of the highest piece score', '85% to 95%', '60% to 85%', '30% to 60%', '1% to 30%', 'Under 1%'];
/** The optional hotspot view cuts the classes by rank instead: the top 1, next 4, next 10, next 25 percent of the pieces that score above zero. */
export const HOT_CUTS = [0.01, 0.05, 0.15, 0.4];
export const HOT_RANGES = ['Top 1% of scored pieces', 'Next 4%', 'Next 10%', 'Next 25%', 'The rest of the scored pieces', 'No counted layer in reach'];
/**
 * Class colors, Highest to No impact: heat ramps. Light theme: deep purple (highest) through crimson, red-orange and orange to gold (low); dark theme:
 * the reverse, pale yellow (highest) through orange and red to plum (low). "No impact" is a quiet grey. Known trade-off: on basemaps that draw roads in
 * orange or yellow (Positron, Liberty, UGRC Hybrid) the orange and gold classes sit close to those roads; a violet-pink ramp avoided that but was
 * rejected on looks (2026-12-12).
 */
export const RAMP = {
  light: ['#4a0b5e', '#a3195b', '#e4452d', '#f59a2e', '#efd27a', '#c9d1cd'],
  dark: ['#fff0a0', '#ffc23d', '#ff7a2b', '#e0364a', '#b03a8c', '#3a4f57'],
} as const;
/** Line width of each class relative to the base width: the higher the class, the thicker the line (the map and the SVG export use the same factors). */
export const WIDTH_BY_CLASS = [1.9, 1.65, 1.4, 1.15, 0.95, 0.8];
/** Color of each category's layers on the map. */
export const CAT_COL: Record<string, string> = {
  AF: '#b59a2a', CH: '#b9785a', EJ: '#b9568f', FP: '#3f86c9', GH: '#c75b45',
  HW: '#5da64f', HM: '#8e62bd', HY: '#2da8b5', OS: '#a39a3c', SS: '#9a7a3c',
};
export const MODES: [string, string, string][] = [
  ['All', 'All', 'all'],
  ['Highway', 'Roads', 'road'],
  ['Transit', 'Transit', 'bus'],
  ['Active Transportation', 'Active', 'bike'],
];
export const MODE_SHORT: Record<string, string> = { Highway: 'Road', 'Active Transportation': 'Active', Transit: 'Transit' };
export const RANK_OPTS = ['Highest', 'High or higher', 'Medium-high or higher', 'Medium or higher'];
export const TOPN_LABELS = ['Top 10', 'Top 25', 'Top 100', 'Top 1,000', 'All'];
export const TOPN = [10, 25, 100, 1000, Infinity];
export const FT_PER_MILE = 5280;
/** Every line piece counts as 0.125 mile (660 ft) in the miles and percents, as in the 2023 app, whatever its real length (the last piece of a line is shorter). */
export const PIECE_FT = 660;

export interface Basemap { ugrc?: 'lite' | 'dark' | 'outdoors' | 'hybrid'; id: string; name: string; note: string; style?: string; tiles?: string[]; maxzoom?: number; attribution?: string; swatch: string
  water: string
  road: string }
const OFM = 'https://tiles.openfreemap.org/styles/';
/**
 * Basemaps that need no key: the OpenFreeMap styles (Positron, Dark, Liberty), UGRC's Lite and Dark vector basemaps (vector, OpenStreetMap data), Esri World Topographic Map
 * (raster) and none (county outlines only). A style URL is loaded as is; its layers go under the project layers.
 */
export const BASEMAPS: Basemap[] = [
  { id: 'positron', name: 'Positron', note: 'Light and quiet', style: OFM + 'positron', swatch: '#e9ecea', water: '#cfd8dc', road: '#ffffff' },
  { id: 'dark', name: 'Dark', note: 'Dark, low contrast', style: OFM + 'dark', swatch: '#1c2326', water: '#10181b', road: '#3a454a' },
  { id: 'liberty', name: 'Liberty', note: 'Detailed streets', style: OFM + 'liberty', swatch: '#ece8d8', water: '#a6cbe6', road: '#ffffff' },
  { id: 'ugrc-lite', name: 'UGRC Lite', note: 'Utah, light (UGRC)', ugrc: 'lite', swatch: '#f2efe9', water: '#aad3df', road: '#ffffff', attribution: 'Basemap © UGRC (Utah AGRC)' },
  { id: 'ugrc-dark', name: 'UGRC Dark', note: 'Utah, dark (UGRC)', ugrc: 'dark', swatch: '#1b2127', water: '#10161b', road: '#3b4650', attribution: 'Basemap © UGRC (Utah AGRC)' },
  { id: 'ugrc-topo', name: 'UGRC Topo', note: 'Topographic: terrain, land ownership, trails (UGRC)', ugrc: 'outdoors', swatch: '#e8e4d4', water: '#a6cbe6', road: '#ffffff', attribution: 'Basemap © UGRC (Utah AGRC)' },
  { id: 'ugrc-hybrid', name: 'UGRC Hybrid', note: 'Aerial imagery with UGRC roads and place names', ugrc: 'hybrid', swatch: '#4b6140', water: '#243a4a', road: '#b9b39a', attribution: 'Overlay © UGRC (Utah AGRC)' },
  { id: 'esri-topo', name: 'Esri Topo', note: 'Topographic map (Esri)', maxzoom: 19, swatch: '#ece8d6', water: '#a6cbe6', road: '#ffffff',
    attribution: 'Tiles © Esri: Esri, TomTom, Garmin, FAO, NOAA, USGS, OpenStreetMap contributors, and the GIS User Community',
    tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}'] },
  { id: 'none', name: 'None', note: 'County outlines only', swatch: '#f1f5f4', water: '#f1f5f4', road: '#f1f5f4' },
];
