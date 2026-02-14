import { SEVERITY_CONFIG } from '@manasbridge/shared';
import type { Severity } from '@manasbridge/shared';

export const COLORS = {
  background: '#12081F',
  card: '#1E1133',
  accent: '#7C4DBC',
  accentLight: '#9B6DD7',
  textPrimary: '#FFFFFF',
  textSecondary: '#A89BBF',
  textMuted: '#6B5E80',
  crisisRed: '#E63946',
  userBubble: '#2A5D3C',
  aiBubble: '#3D2A5C',
  border: '#2A1F3D',
  tabBarActive: '#7C4DBC',
  tabBarInactive: '#6B5E80',
  tabBarBackground: '#1E1133',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const FONT_SIZES = {
  caption: 12,
  bodyMin: 16,
  body: 18,
  h3: 20,
  h2: 24,
  h1: 32,
} as const;

export const MIN_TOUCH_TARGET = 48;

export function getSeverityColor(severity: Severity): string {
  return SEVERITY_CONFIG[severity].color;
}
