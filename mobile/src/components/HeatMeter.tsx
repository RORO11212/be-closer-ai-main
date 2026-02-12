import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useAppTheme } from '../theme';
import { createPulseAnimation } from '../theme/animations';

interface HeatMeterProps {
  currentDb: number;
  escalationLevel: string;
  levelColor: string;
}

export function HeatMeter({ currentDb, escalationLevel, levelColor }: HeatMeterProps) {
  const { colors, typography, spacing, radius, shadows, isDark } = useAppTheme();
  const animatedValue = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowOpacity = useRef(new Animated.Value(0.3)).current;

  const normalizedDb = Math.min(1, Math.max(0, currentDb / 120));

  useEffect(() => {
    Animated.spring(animatedValue, {
      toValue: normalizedDb,
      useNativeDriver: false,
      tension: 40,
      friction: 8,
    }).start();
  }, [normalizedDb]);

  useEffect(() => {
    if (normalizedDb > 0.6) {
      const pulse = createPulseAnimation(pulseAnim);
      pulse.start();
      const glowLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(glowOpacity, {
            toValue: 0.7,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(glowOpacity, {
            toValue: 0.3,
            duration: 1200,
            useNativeDriver: true,
          }),
        ]),
      );
      glowLoop.start();
      return () => {
        pulse.stop();
        glowLoop.stop();
      };
    } else {
      pulseAnim.setValue(1);
      glowOpacity.setValue(0.3);
    }
  }, [normalizedDb > 0.6]);

  const gaugeSize = 220;
  const strokeWidth = 14;
  const gaugeRadius = (gaugeSize - strokeWidth) / 2;
  const arcLength = Math.PI;
  const segmentCount = 48;

  function getSegmentColor(ratio: number): string {
    if (ratio < 0.3) return colors.heatLow;
    if (ratio < 0.5) return colors.heatMid;
    if (ratio < 0.75) return colors.heatHigh;
    return colors.heatDanger;
  }

  const segments = Array.from({ length: segmentCount }, (_, i) => {
    const ratio = i / segmentCount;
    const angle = Math.PI + ratio * arcLength;
    const x = gaugeSize / 2 + gaugeRadius * Math.cos(angle);
    const y = gaugeSize / 2 + gaugeRadius * Math.sin(angle);

    const segColor = getSegmentColor(ratio);
    const isActive = ratio <= normalizedDb;

    return (
      <View
        key={i}
        style={[
          styles.segment,
          {
            left: x - strokeWidth / 4,
            top: y - strokeWidth / 2,
            width: strokeWidth / 2,
            height: strokeWidth,
            backgroundColor: isActive ? segColor : (isDark ? colors.border : colors.surfaceAlt),
            borderRadius: strokeWidth / 4,
            opacity: isActive ? 1 : 0.25,
            transform: [{ rotate: `${angle + Math.PI / 2}rad` }],
          },
        ]}
      />
    );
  });

  return (
    <View style={styles.container} accessibilityLabel={`Heat level: ${Math.round(currentDb)} decibels, ${escalationLevel}`}>
      <Animated.View
        style={[
          styles.glowRing,
          {
            borderColor: levelColor,
            opacity: glowOpacity,
            transform: [{ scale: pulseAnim }],
          },
        ]}
      />

      <View style={[styles.gaugeContainer, { width: gaugeSize, height: gaugeSize / 2 + 44 }]}>
        <View style={{ width: gaugeSize, height: gaugeSize, position: 'relative' }}>
          {segments}
        </View>

        <View style={styles.centerContent}>
          <Text
            style={[styles.dbValue, { color: levelColor }]}
            accessibilityLabel={`${Math.round(currentDb)} decibels`}
          >
            {Math.round(currentDb)}
          </Text>
          <Text style={[styles.dbUnit, { color: colors.textSecondary }]}>dB</Text>
        </View>
      </View>

      <View
        style={[
          styles.levelBadge,
          {
            backgroundColor: levelColor + '18',
            borderColor: levelColor + '30',
          },
        ]}
      >
        <View style={[styles.levelDot, { backgroundColor: levelColor, ...shadows.none }]} />
        <Text style={[styles.levelText, { color: levelColor }]}>
          {escalationLevel}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  glowRing: {
    position: 'absolute',
    top: 0,
    width: 200,
    height: 100,
    borderWidth: 2,
    borderRadius: 100,
    borderBottomWidth: 0,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  gaugeContainer: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  segment: {
    position: 'absolute',
  },
  centerContent: {
    position: 'absolute',
    bottom: 24,
    alignItems: 'center',
  },
  dbValue: {
    fontSize: 52,
    fontWeight: '800',
    lineHeight: 56,
    letterSpacing: -1,
  },
  dbUnit: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: -2,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 12,
  },
  levelDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  levelText: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
