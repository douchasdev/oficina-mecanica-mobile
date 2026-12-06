/**
 * Design system central (RT1): cores, espaçamentos, tipografia e raios.
 * Todos os componentes consomem estes tokens para manter consistência visual.
 */

export const colors = {
  primary: '#1E3A8A', // azul oficina
  primaryDark: '#152C6B',
  accent: '#F59E0B', // âmbar (destaque/orçamento)
  background: '#F3F4F6',
  surface: '#FFFFFF',
  text: '#111827',
  textMuted: '#6B7280',
  border: '#E5E7EB',
  success: '#16A34A',
  danger: '#DC2626',
  warning: '#D97706',
  info: '#2563EB',
  disabled: '#9CA3AF',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  pill: 999,
} as const;

export const typography = {
  h1: { fontSize: 24, fontWeight: '700' as const },
  h2: { fontSize: 20, fontWeight: '700' as const },
  h3: { fontSize: 17, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  label: { fontSize: 13, fontWeight: '600' as const },
  caption: { fontSize: 12, fontWeight: '400' as const },
} as const;

export const theme = { colors, spacing, radius, typography };
export type Theme = typeof theme;
