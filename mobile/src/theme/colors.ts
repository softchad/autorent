// AutoRent spalvos: neutralūs grafito fonai, žydra pasirinkimui ir oranžinė pagrindiniams veiksmams.
export const colors = {
  background: '#0C1117',
  surfaceAlt: '#121920',
  surface: '#18212A',
  surfaceRaised: '#212C37',
  neutralSoft: '#26313C',

  // Skiriamosios linijos ir ryškesni kontūrai.
  border: '#26313C',
  borderStrong: '#3A4856',

  text: '#EEF1F4',
  textMuted: '#8C99A8',

  // Prekės ženklo mėlyna.
  brand: '#0F597B',
  brandPressed: '#0C4863',
  textOnBrand: '#EEF1F4',

  // Žydra tekstui, piktogramoms ir pasirinkimui.
  primary: '#5CC8F0',
  primaryPressed: '#8AD8F5',
  primarySoft: '#14313F',
  textOnPrimary: '#0C1117',

  // Oranžinė pagrindiniams veiksmams.
  accent: '#FF7A1A',
  accentHighlight: '#FF831E',
  accentPressed: '#FF8C3D',
  textOnAccent: '#1A0D02',

  success: '#4ADE80',
  successSoft: '#12301F',
  warning: '#FBBF24',
  warningSoft: '#3A2D0E',
  danger: '#FF6B6B',
  dangerSoft: '#3D1C22',
} as const;

export type ColorName = keyof typeof colors;

// Permatomi sluoksniai. Jų kontrastas priklausys ir nuo turinio po jais.
export const overlays = {
  scrim: 'rgba(8, 11, 15, 0.72)',
  glass: 'rgba(18, 25, 32, 0.92)',
  glassLight: 'rgba(238, 241, 244, 0.10)',
  glassBorder: 'rgba(238, 241, 244, 0.16)',
  gridLine: 'rgba(140, 153, 168, 0.07)',
} as const;

// Numatomos teksto ir fono poros, kurių kontrastą tikrina testas.
export const textPairs: {
  text: ColorName;
  background: ColorName;
}[] = [
  { text: 'text', background: 'background' },
  { text: 'text', background: 'surfaceAlt' },
  { text: 'text', background: 'surface' },
  { text: 'text', background: 'surfaceRaised' },
  { text: 'text', background: 'neutralSoft' },

  { text: 'textMuted', background: 'background' },
  { text: 'textMuted', background: 'surfaceAlt' },
  { text: 'textMuted', background: 'surface' },
  { text: 'textMuted', background: 'surfaceRaised' },
  { text: 'textMuted', background: 'neutralSoft' },

  { text: 'textOnBrand', background: 'brand' },
  { text: 'textOnBrand', background: 'brandPressed' },

  { text: 'textOnPrimary', background: 'primary' },
  { text: 'textOnPrimary', background: 'primaryPressed' },
  { text: 'textOnPrimary', background: 'danger' },

  { text: 'textOnAccent', background: 'accent' },
  { text: 'textOnAccent', background: 'accentPressed' },

  { text: 'primary', background: 'background' },
  { text: 'primary', background: 'surface' },
  { text: 'primary', background: 'primarySoft' },

  { text: 'accent', background: 'background' },
  { text: 'accent', background: 'surface' },

  { text: 'success', background: 'successSoft' },
  { text: 'success', background: 'surface' },

  { text: 'warning', background: 'warningSoft' },

  { text: 'danger', background: 'dangerSoft' },
  { text: 'danger', background: 'surface' },
];
