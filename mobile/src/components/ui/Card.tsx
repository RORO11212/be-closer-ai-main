import React from 'react';
import { View, ViewStyle } from 'react-native';
import { useAppTheme } from '../../theme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'default' | 'elevated' | 'outlined' | 'gradient';
  glow?: boolean;
}

export function Card({ children, style, variant = 'default', glow = false }: CardProps) {
  const { colors, radius, shadows } = useAppTheme();

  const baseStyle: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: 16,
    overflow: 'hidden',
  };

  const variantStyles: Record<string, ViewStyle> = {
    default: {
      ...shadows.card,
    },
    elevated: {
      ...shadows.medium,
    },
    outlined: {
      borderWidth: 1,
      borderColor: colors.border,
    },
    gradient: {
      borderWidth: 1.5,
      borderColor: colors.primary + '40',
      ...shadows.card,
    },
  };

  const glowStyle: ViewStyle = glow ? shadows.glow : {};

  return (
    <View style={[baseStyle, variantStyles[variant], glowStyle, style]}>
      {children}
    </View>
  );
}
