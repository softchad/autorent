// Bendras tamsus AutoRent žemėlapio stilius (MapLibre, OpenFreeMap vektoriniai duomenys, rakto nereikia).
// Tas pats failas yra svetainėje (frontend/src/features/map/mapStyle.ts) ir programėlėje (mobile/src/features/map/mapStyle.ts):
// keičiant spalvas, pakeisti abu, kad žemėlapiai visur liktų vienodi.

// Reikšmė pagal žemėlapio mastelį: [mastelis, reikšmė, mastelis, reikšmė, …].
const byZoom = (...stops: number[]) => ['interpolate', ['exponential', 1.4], ['zoom'], ...stops];
const classIn = (...classes: string[]) => ['match', ['get', 'class'], classes, true, false];
const notTunnel = ['!=', ['get', 'brunnel'], 'tunnel'];
// Lietuviškas pavadinimas, jei yra; kitaip – lotyniškas, kad nesimaišytų skirtingi raštai.
const nameField = ['coalesce', ['get', 'name:lt'], ['get', 'name:latin'], ['get', 'name']];

const fill = (id: string, layer: string, filter: unknown, color: string, opacity: unknown = 1, minzoom = 0, paint: object = {}) => ({
  id,
  type: 'fill',
  source: 'omt',
  'source-layer': layer,
  minzoom,
  ...(filter ? { filter } : {}),
  paint: { 'fill-color': color, 'fill-opacity': opacity, ...paint },
});

const line = (id: string, layer: string, filter: unknown, color: string, width: unknown, minzoom = 0, paint: object = {}) => ({
  id,
  type: 'line',
  source: 'omt',
  'source-layer': layer,
  minzoom,
  filter,
  layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: { 'line-color': color, 'line-width': width, ...paint },
});

const label = (
  id: string,
  layer: string,
  filter: unknown,
  color: string,
  size: unknown,
  font: string,
  minzoom = 0,
  maxzoom = 24,
  layout: object = {},
) => ({
  id,
  type: 'symbol',
  source: 'omt',
  'source-layer': layer,
  minzoom,
  maxzoom,
  ...(filter ? { filter } : {}),
  layout: { 'text-field': nameField, 'text-font': [font], 'text-size': size, 'text-max-width': 8, ...layout },
  paint: { 'text-color': color, 'text-halo-color': '#0c1117', 'text-halo-width': 1.4 },
});

const fadeIn = (from: number, low: number, to: number, high: number) => ['interpolate', ['linear'], ['zoom'], from, low, to, high];

export const mapStyle = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': '#10171e' } },
    fill('residential', 'landuse', classIn('residential', 'suburb', 'neighbourhood'), '#141d26', fadeIn(8, 0.5, 13, 1)),
    fill('wood', 'landcover', classIn('wood'), '#12221f', fadeIn(6, 0.55, 12, 1)),
    fill('grass', 'landcover', classIn('grass', 'wetland'), '#12201f', 0.8, 9),
    fill('park', 'park', null, '#13241f', 0.5, 9),
    fill('industrial', 'landuse', classIn('industrial', 'commercial', 'retail'), '#17202a', 0.8, 11),
    fill('water', 'water', null, '#133242'),
    line('waterway', 'waterway', notTunnel, '#133242', byZoom(8, 0.6, 14, 2.2, 18, 7), 8),
    fill('building', 'building', null, '#1b2631', fadeIn(13, 0, 14.5, 1), 13, { 'fill-outline-color': '#263440' }),

    line('path', 'transportation', classIn('path', 'track'), '#2a3743', byZoom(14, 0.8, 18, 2.5), 14, { 'line-dasharray': [2, 2] }),
    line('rail', 'transportation', classIn('rail'), '#2a3743', byZoom(8, 0.5, 16, 1.8), 9),
    line('road-minor', 'transportation', ['all', notTunnel, classIn('minor', 'service')], '#263340', byZoom(11, 0.4, 14, 2.2, 18, 14), 11),
    line('road-mid-casing', 'transportation', classIn('secondary', 'tertiary'), '#0c1117', byZoom(11, 2, 14, 5.5, 18, 22), 11),
    line('road-mid', 'transportation', classIn('secondary', 'tertiary'), '#30404e', byZoom(7, 0.4, 11, 1.2, 14, 4, 18, 18)),
    line('road-major-casing', 'transportation', classIn('primary', 'trunk', 'motorway'), '#0c1117', byZoom(8, 2.4, 14, 8, 18, 28), 8),
    line('road-primary', 'transportation', classIn('primary'), '#3a4c5b', byZoom(6, 0.5, 9, 1.4, 14, 5.5, 18, 22)),
    line('road-motorway', 'transportation', classIn('trunk', 'motorway'), '#4a6274', byZoom(5, 0.6, 8, 1.8, 14, 6.5, 18, 24)),

    line('border-region', 'boundary', ['all', ['==', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]], '#2a3743', 1, 0, {
      'line-dasharray': [3, 3],
    }),
    line('border-country', 'boundary', ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]], '#5b6f80', byZoom(4, 0.8, 8, 1.6, 12, 2.5)),

    label('water-name', 'water_name', null, '#4f8ba3', 12, 'Noto Sans Italic'),
    label(
      'street-name',
      'transportation_name',
      classIn('primary', 'secondary', 'tertiary', 'minor', 'trunk', 'motorway', 'service'),
      '#8c99a8',
      byZoom(13, 10, 18, 14),
      'Noto Sans Regular',
      13,
      24,
      { 'symbol-placement': 'line', 'text-max-width': 99 },
    ),
    label('village', 'place', classIn('village', 'suburb', 'neighbourhood', 'quarter'), '#7c8997', byZoom(11, 11, 15, 14), 'Noto Sans Regular', 11),
    label('town', 'place', classIn('town'), '#a3b0bc', byZoom(7, 11, 12, 16), 'Noto Sans Regular', 8, 15),
    label('city', 'place', classIn('city'), '#dfe5ea', byZoom(5, 11, 8, 14.5, 12, 21), 'Noto Sans Bold', 5, 14),
    label('country', 'place', classIn('country'), '#8c99a8', byZoom(3, 11, 7, 17), 'Noto Sans Bold', 2, 8, {
      'text-transform': 'uppercase',
      'text-letter-spacing': 0.15,
    }),
  ],
};

// Garažo ženklas: apvalintas oranžinis kvadratas su garažu ir pakeliamais vartais, centras – padalinio taške.
// Vektorinis (SVG), todėl ryškus bet kokio tankio ekrane. HTML pastovus, be jokių duomenų.
export const GARAGE_PIN_SIZE: [number, number] = [40, 40];
export const GARAGE_PIN_ANCHOR: [number, number] = [20, 20];
export const garagePinHtml =
  '<div class="garage-pin"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#1a0d02" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M3.2 20.6V8.6L12 3.8l8.8 4.8v12" stroke-width="2.6" stroke-linecap="round"/>' +
  '<path d="M7.4 20.6v-9h9.2v9zM7.4 14.6h9.2M7.4 17.6h9.2" stroke-width="1.7"/></svg></div>';
export const garagePinCss =
  '.garage-pin { box-sizing: border-box; display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 11px; background: #ff7a1a; box-shadow: 0 0 0 2px #0c1117, 0 6px 16px rgba(0, 0, 0, 0.55); }' +
  '.garage-pin svg { display: block; }';

// Trumpa autorystė: duomenys – OpenStreetMap, plytelės – OpenFreeMap (OpenMapTiles schema).
export const MAP_ATTRIBUTION =
  'OpenFreeMap &copy; OpenMapTiles &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';
