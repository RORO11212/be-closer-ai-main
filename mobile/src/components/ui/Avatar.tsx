import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { useAppTheme } from '../../theme';

interface AvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  imageUri?: string;
}

export function Avatar({ name, size = 'md', imageUri }: AvatarProps) {
  const { colors, radius } = useAppTheme();

  const sizeMap = {
    sm: { container: 32, fontSize: 14 },
    md: { container: 44, fontSize: 18 },
    lg: { container: 64, fontSize: 26 },
  };

  const current = sizeMap[size];
  const initial = name.charAt(0).toUpperCase();

  const containerStyle = {
    width: current.container,
    height: current.container,
    borderRadius: current.container / 2,
    backgroundColor: colors.primaryLight,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    overflow: 'hidden' as const,
  };

  if (imageUri) {
    return (
      <View style={containerStyle}>
        <Image
          source={{ uri: imageUri }}
          style={{
            width: current.container,
            height: current.container,
            borderRadius: current.container / 2,
          }}
        />
      </View>
    );
  }

  return (
    <View style={containerStyle}>
      <Text
        style={{
          color: '#FFFFFF',
          fontSize: current.fontSize,
          fontWeight: '600',
        }}
      >
        {initial}
      </Text>
    </View>
  );
}
