import React, { useRef } from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  I18nManager,
  Animated,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../theme';
import { createPressAnimation } from '../../theme/animations';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  icon?: IoniconsName;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  icon,
  fullWidth = false,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: ButtonProps) {
  const { colors, radius, spacing, shadows } = useAppTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const { pressIn, pressOut } = createPressAnimation(scaleAnim);

  const sizeStyles: Record<string, { paddingVertical: number; paddingHorizontal: number; fontSize: number; height: number }> = {
    sm: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, fontSize: 14, height: 40 },
    md: { paddingVertical: spacing.sm + 4, paddingHorizontal: spacing.lg, fontSize: 16, height: 48 },
    lg: { paddingVertical: spacing.md, paddingHorizontal: spacing.xl, fontSize: 18, height: 52 },
  };

  const variantStyles: Record<string, { bg: string; text: string; border?: string; shadow?: ViewStyle }> = {
    primary: { bg: colors.primary, text: '#FFFFFF', shadow: shadows.glow },
    secondary: { bg: colors.secondary, text: '#FFFFFF', shadow: shadows.glowTeal },
    outline: { bg: 'transparent', text: colors.primary, border: colors.primary },
    ghost: { bg: 'transparent', text: colors.primary },
    danger: { bg: colors.danger, text: '#FFFFFF', shadow: shadows.glowDanger },
  };

  const currentSize = sizeStyles[size];
  const currentVariant = variantStyles[variant];
  const isDisabled = disabled || loading;

  const containerStyle: ViewStyle = {
    backgroundColor: currentVariant.bg,
    height: currentSize.height,
    paddingHorizontal: currentSize.paddingHorizontal,
    borderRadius: radius.lg,
    flexDirection: I18nManager.isRTL ? 'row-reverse' : 'row',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: isDisabled ? 0.5 : 1,
    ...(fullWidth ? { width: '100%' } : {}),
    ...(currentVariant.border ? { borderWidth: 1.5, borderColor: currentVariant.border } : {}),
    ...(currentVariant.shadow && !isDisabled ? currentVariant.shadow : {}),
  };

  const textStyle: TextStyle = {
    color: currentVariant.text,
    fontSize: currentSize.fontSize,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: 0.3,
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }], ...(fullWidth ? { width: '100%' } : {}) }}>
      <TouchableOpacity
        style={containerStyle}
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        disabled={isDisabled}
        activeOpacity={0.85}
        accessibilityLabel={accessibilityLabel || title}
        accessibilityHint={accessibilityHint}
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        testID={testID}
      >
        {loading ? (
          <ActivityIndicator
            size="small"
            color={currentVariant.text}
            style={I18nManager.isRTL ? { marginLeft: spacing.sm } : { marginRight: spacing.sm }}
          />
        ) : icon ? (
          <Ionicons
            name={icon}
            size={currentSize.fontSize + 2}
            color={currentVariant.text}
            style={I18nManager.isRTL ? { marginLeft: spacing.sm } : { marginRight: spacing.sm }}
          />
        ) : null}
        <Text style={textStyle}>{title}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}
