export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

// Kampų apvalinimas.
export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  card: 30,
  pill: 999,
} as const;

// Projekto pasirinktas minimalus lietimo srities dydis.
export const MIN_TOUCH_SIZE = 44;

// Tarpas skirtukų sąrašų apačioje: paskutinis elementas nuslenka virš plaukiojančios skirtukų juostos.
export const TAB_BAR_SPACE = 144;

// Animacijų trukmės milisekundėmis.
export const motion = {
  press: 120,
  select: 180,
  sheet: 300,
} as const;