// Turns a basemap entry into one MapLibre style. OpenFreeMap styles are fetched as they are. UGRC publishes its vector basemap as
// three styles (hillshade, base, labels) that are stacked here, following https://github.com/ar-puuk/ugrc-styles (assets/styles.js).
import type { Basemap } from './constants';

const AGOL = 'https://www.arcgis.com/sharing/rest/content/items/';
const TILES = 'https://tiles.arcgis.com/tiles/99lidPhWCzftIe9K/arcgis/rest/services/';
const UGRC: Record<'lite' | 'dark', Record<string, string>> = {
  lite: {
    VectorHillshade: TILES + 'VectorHillshade/VectorTileServer/resources/styles/root.json',
    LiteBase: TILES + 'LiteBase/VectorTileServer/resources/styles/root.json',
    LiteLabels: TILES + 'LiteLabels/VectorTileServer/resources/styles/root.json',
  },
  dark: {
    VectorHillshade: AGOL + 'e91dd08e21f345cd8005ecb85dbe37bf/resources/styles/root.json',
    LiteBase: AGOL + 'a8140cb623c64580b5d6be3c745cc03a/resources/styles/root.json',
    LiteLabels: AGOL + 'd3899e1857de4b4993d9ca05c67d531b/resources/styles/root.json',
  },
};

const join = (base: string, rel: string) => new URL(rel, base).href.replace(/%7B/g, '{').replace(/%7D/g, '}');

async function ugrcStyle(kind: 'lite' | 'dark', attribution: string): Promise<any> {
  const sources: Record<string, any> = {}, layers: any[] = [], sprites: { id: string; url: string }[] = [];
  let glyphs = '';
  for (const [name, url] of Object.entries(UGRC[kind])) {
    const st = await (await fetch(url + (url.includes('?') ? '&' : '?') + 'f=json')).json();
    const base = url.split(/[?#]/)[0];
    const isDefault = name === 'LiteLabels';          // labels own the default sprite and the glyphs
    if (isDefault) glyphs = join(base, st.glyphs);
    if (st.sprite) sprites.push({ id: isDefault ? 'default' : name, url: join(base, st.sprite) });
    const srcName = (k: string) => `${name}_${k}`;
    for (const [k, src] of Object.entries<any>(st.sources)) {
      // Esri publishes a VectorTileServer root; MapLibre needs a tiles array (and the source's own attribution is the text "me")
      const abs = join(base, src.url).replace(/\/?$/, '/');
      sources[srcName(k)] = { type: 'vector', tiles: [abs + 'tile/{z}/{y}/{x}.pbf'], minzoom: src.minzoom, maxzoom: src.maxzoom, attribution };
    }
    for (const ly of st.layers) {
      const l = { ...ly, id: `${name}_${ly.id}` };
      if (l.source) l.source = srcName(l.source);
      const icon = l.layout?.['icon-image'];
      if (!isDefault && typeof icon === 'string' && icon) l.layout['icon-image'] = `${name}:${icon}`;
      layers.push(l);
    }
  }
  sprites.sort((a, b) => (a.id === 'default' ? -1 : 1) - (b.id === 'default' ? -1 : 1));
  return { version: 8, sprite: sprites, glyphs, sources, layers };
}

const cache = new Map<string, Promise<any>>();
/** The basemap as a style object, or null for the raster/none ones. Fetched once per basemap. */
export function basemapStyle(b: Basemap): Promise<any> | null {
  if (!b.style && !b.ugrc) return null;
  if (!cache.has(b.id)) {
    const p = b.ugrc ? ugrcStyle(b.ugrc, b.attribution ?? '') : fetch(b.style!).then((r) => r.json());
    p.catch(() => cache.delete(b.id));
    cache.set(b.id, p);
  }
  return cache.get(b.id)!;
}
