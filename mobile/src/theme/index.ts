export const colors = {
  background: '#FFF7F0',
  surface: '#FFFFFF',
  primary: '#F97316',
  primaryDark: '#EA580C',
  primaryMuted: '#FFEDD5',
  text: '#1F2937',
  textMuted: '#6B7280',
  border: '#F0E2D4',
  danger: '#DC2626',
  dangerMuted: '#FEE2E2',
  success: '#16A34A',
  white: '#FFFFFF',
  disabled: '#E5E7EB',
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
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const typography = {
  title: { fontSize: 26, fontWeight: '700' as const, color: colors.text },
  heading: { fontSize: 20, fontWeight: '700' as const, color: colors.text },
  subtitle: { fontSize: 15, fontWeight: '400' as const, color: colors.textMuted },
  body: { fontSize: 15, fontWeight: '400' as const, color: colors.text },
  label: { fontSize: 14, fontWeight: '600' as const, color: colors.text },
  caption: { fontSize: 13, fontWeight: '400' as const, color: colors.textMuted },
} as const;

export const theme = { colors, spacing, radius, typography };
export type Theme = typeof theme;
