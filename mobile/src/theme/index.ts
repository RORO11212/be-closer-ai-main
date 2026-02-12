import { useThemeStore } from '../stores/themeStore';
import { lightColors, darkColors, brandColors } from './colors';
import { gradients } from './gradients';
import { typography } from './typography';
import { spacing } from './spacing';
import { radius } from './radius';
import { shadows } from './shadows';
import { animationConfig } from './animations';

export { lightColors, darkColors, brandColors } from './colors';
export { gradients } from './gradients';
export { typography } from './typography';
export { spacing } from './spacing';
export { radius } from './radius';
export { shadows } from './shadows';
export {
  animationConfig,
  createPressAnimation,
  createFadeInAnimation,
  createSlideUpAnimation,
  createPulseAnimation,
} from './animations';

export type { AppColors } from './colors';
export type { AppGradients } from './gradients';
export type { AppTypography } from './typography';
export type { AppSpacing } from './spacing';
export type { AppRadius } from './radius';
export type { AppShadows } from './shadows';
export type { AnimationConfig } from './animations';

export function useAppTheme() {
  const isDark = useThemeStore((state) => state.isDark);
  const colors = isDark ? darkColors : lightColors;

  return {
    colors,
    typography,
    spacing,
    radius,
    shadows,
    gradients,
    animationConfig,
    brandColors,
    isDark,
  };
}
