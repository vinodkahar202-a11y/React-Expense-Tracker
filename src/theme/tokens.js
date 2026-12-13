import { Platform } from 'react-native';

export const COLORS = {
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  divider: '#F1F5F9',

  heroBg: '#0F172A',
  heroSurface: '#1E293B',
  heroBorder: 'rgba(255, 255, 255, 0.08)',

  accent: '#10B981',
  accentDark: '#059669',
  accentSoft: '#ECFDF5',

  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',

  successBg: '#ECFDF5',
  successText: '#047857',
  successDot: '#10B981',

  warningBg: '#FFFBEB',
  warningText: '#B45309',
  warningDot: '#F59E0B',

  dangerBg: '#FEF2F2',
  dangerBorder: '#FECACA',
  dangerText: '#DC2626',
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 22,
  pill: 999,
};

export const SPACING = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 26,
};

export const SHADOWS = {
  card: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOpacity: 0.05,
      shadowOffset: { width: 0, height: 4 },
      shadowRadius: 12,
    },
    android: {
      elevation: 2,
    },
  }),
  hero: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOpacity: 0.22,
      shadowOffset: { width: 0, height: 10 },
      shadowRadius: 20,
    },
    android: {
      elevation: 6,
    },
  }),
};