import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TextInputProps,
  I18nManager,
} from 'react-native';
import { useAppTheme } from '../../theme';

interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  multiline?: boolean;
  secureTextEntry?: boolean;
}

export function Input({
  label,
  placeholder,
  value,
  onChangeText,
  error,
  multiline = false,
  secureTextEntry = false,
  ...rest
}: InputProps) {
  const { colors, radius, spacing, typography } = useAppTheme();
  const [isFocused, setIsFocused] = useState(false);

  const borderColor = error
    ? colors.danger
    : isFocused
    ? colors.borderFocused
    : colors.border;

  return (
    <View style={styles.container}>
      {label ? (
        <Text
          style={[
            styles.label,
            {
              color: colors.text,
              fontSize: typography.caption.fontSize,
              fontWeight: typography.caption.fontWeight,
              marginBottom: spacing.xs,
              textAlign: I18nManager.isRTL ? 'right' : 'left',
            },
          ]}
        >
          {label}
        </Text>
      ) : null}
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: colors.surface,
            borderColor,
            borderRadius: radius.md,
            color: colors.text,
            fontSize: typography.body.fontSize,
            padding: spacing.sm + 4,
            textAlign: I18nManager.isRTL ? 'right' : 'left',
            writingDirection: I18nManager.isRTL ? 'rtl' : 'ltr',
          },
          multiline && { minHeight: 100, textAlignVertical: 'top' },
        ]}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        multiline={multiline}
        secureTextEntry={secureTextEntry}
        {...rest}
      />
      {error ? (
        <Text
          style={[
            styles.error,
            {
              color: colors.danger,
              fontSize: typography.small.fontSize,
              marginTop: spacing.xs,
              textAlign: I18nManager.isRTL ? 'right' : 'left',
            },
          ]}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    fontWeight: '500',
  },
  input: {
    borderWidth: 1.5,
  },
  error: {},
});
