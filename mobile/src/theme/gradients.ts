import { brandColors } from './colors';

export const gradients = {
  primary: [brandColors.primaryIndigo, brandColors.emotionalTeal] as const,
  primaryReverse: [brandColors.emotionalTeal, brandColors.primaryIndigo] as const,
  accent: [brandColors.accentGold, '#F7CE72'] as const,
  danger: [brandColors.dangerRed, '#FF8A8D'] as const,
  surface: ['rgba(26, 31, 58, 0.0)', 'rgba(26, 31, 58, 0.05)'] as const,
  darkOverlay: ['rgba(15, 18, 38, 0.0)', 'rgba(15, 18, 38, 0.8)'] as const,
  glow: ['rgba(59, 76, 202, 0.4)', 'rgba(47, 184, 166, 0.1)'] as const,

  heat: {
    calm: [brandColors.emotionalTeal, '#5CCFBF'] as const,
    rising: [brandColors.accentGold, '#F7CE72'] as const,
    high: ['#F97316', brandColors.dangerRed] as const,
    danger: [brandColors.dangerRed, '#CC3338'] as const,
  },

  card: {
    light: ['rgba(255, 255, 255, 0.9)', 'rgba(255, 255, 255, 0.6)'] as const,
    dark: ['rgba(26, 31, 58, 0.9)', 'rgba(26, 31, 58, 0.6)'] as const,
  },
};

export type AppGradients = typeof gradients;
