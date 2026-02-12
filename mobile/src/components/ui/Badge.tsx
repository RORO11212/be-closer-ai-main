import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useAppTheme } from '../../theme';

interface BadgeProps {
  text: string;
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'default';
  size?: 'sm' | 'md';
  accessibilityLabel?: string;
}

export function Badge({ text, variant = 'default', size = 'md', accessibilityLabel }: BadgeProps) {
  const { colors, radius, spacing } = useAppTheme();

  const variantStyles: Record<string, { bg: string; text: string }> = {
    success: { bg: colors.successLight, text: colors.success },
    warning: { bg: colors.warningLight, text: colors.warning },
    danger: { bg: colors.dangerLight, text: colors.danger },
    info: { bg: colors.calmLight, text: colors.calm },
    default: { bg: colors.surfaceAlt, text: colors.textSecondary },
  };

  const current = variantStyles[variant];
  const isSmall = size === 'sm';

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel || text}
      style={[
        styles.container,
        {
          backgroundColor: current.bg,
          borderRadius: radius.full,
          paddingVertical: isSmall ? 2 : spacing.xs,
          paddingHorizontal: isSmall ? spacing.sm : spacing.sm + 4,
        },
      ]}
    >
      <Text
        style={[
          styles.text,
          {
            color: current.text,
            fontSize: isSmall ? 10 : 12,
            fontWeight: '600',
          },
        ]}
      >
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
  },
  text: {
    textAlign: 'center',
  },
});
