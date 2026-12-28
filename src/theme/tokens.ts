export const colors = {
  brand: '#06824A',
  brandDark: '#05663B',
  brandSoft: '#EAF6EF',
  background: '#F6F8FA',
  surface: '#FFFFFF',
  surfaceAlt: '#F3F5F7',
  text: '#182741',
  textMuted: '#667085',
  border: '#E4E7EC',
  success: '#039855',
  warning: '#DC6803',
  danger: '#D92D20',
  mapMarker: '#15233B',
  white: '#FFFFFF',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 24,
  pill: 999,
} as const;

export const shadow = {
  card: {
    shadowColor: '#182741',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
} as const;
