import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from '../i18n';
import { useAppTheme } from '../theme';
import { Button } from '../components/ui';
import { SafeAreaView } from 'react-native-safe-area-context';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

type BreathPhase = 'in' | 'hold' | 'out';

const BREATH_IN_DURATION = 4000;
const BREATH_HOLD_DURATION = 4000;
const BREATH_OUT_DURATION = 4000;
const TOTAL_BREAK_SECONDS = 60;

export default function BreakScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useAppTheme();

  const [secondsRemaining, setSecondsRemaining] = useState(TOTAL_BREAK_SECONDS);
  const [breathPhase, setBreathPhase] = useState<BreathPhase>('in');
  const breathAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    if (secondsRemaining <= 0) return;

    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const runCycle = () => {
      setBreathPhase('in');
      Animated.parallel([
        Animated.timing(breathAnim, {
          toValue: 1,
          duration: BREATH_IN_DURATION,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: BREATH_IN_DURATION,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setBreathPhase('hold');
        setTimeout(() => {
          setBreathPhase('out');
          Animated.parallel([
            Animated.timing(breathAnim, {
              toValue: 0,
              duration: BREATH_OUT_DURATION,
              useNativeDriver: true,
            }),
            Animated.timing(opacityAnim, {
              toValue: 0.6,
              duration: BREATH_OUT_DURATION,
              useNativeDriver: true,
            }),
          ]).start(() => {
            runCycle();
          });
        }, BREATH_HOLD_DURATION);
      });
    };

    runCycle();
  }, []);

  const breathScale = breathAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.6, 1.1],
  });

  const getBreathLabel = (): string => {
    switch (breathPhase) {
      case 'in':
        return t('break.breatheIn');
      case 'hold':
        return t('break.holdBreath');
      case 'out':
        return t('break.breatheOut');
    }
  };

  const formatTime = (secs: number): string => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins}:${s.toString().padStart(2, '0')}`;
  };

  const handleReturn = () => {
    navigation.goBack();
  };

  const handleEnd = () => {
    navigation.popToTop();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.calmLight }]}>
      <View style={styles.container}>
        <View style={styles.topSection}>
          <Ionicons name="leaf" size={28} color={colors.calm} />
          <Text style={[styles.title, { color: colors.text }]}>
            {t('break.title')}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {t('break.subtitle')}
          </Text>
        </View>

        <View style={styles.breathSection}>
          <Animated.View
            style={[
              styles.breathCircle,
              {
                backgroundColor: colors.calm,
                opacity: opacityAnim,
                transform: [{ scale: breathScale }],
              },
            ]}
          >
            <Animated.View
              style={[
                styles.breathCircleInner,
                {
                  backgroundColor: colors.calmLight,
                  transform: [{ scale: breathScale }],
                },
              ]}
            />
          </Animated.View>

          <Text style={[styles.breathLabel, { color: colors.text }]}>
            {getBreathLabel()}
          </Text>
        </View>

        <View style={styles.timerSection}>
          <Text style={[styles.timerLabel, { color: colors.textSecondary }]}>
            {t('break.timeRemaining')}
          </Text>
          <Text style={[styles.timerValue, { color: colors.text }]}>
            {formatTime(secondsRemaining)}
          </Text>
        </View>

        <View style={styles.buttonsSection}>
          <Button
            title={t('break.returnToSession')}
            onPress={handleReturn}
            variant="primary"
            size="lg"
            fullWidth
            icon="arrow-back"
          />
          <View style={styles.buttonSpacer} />
          <Button
            title={t('break.endSession')}
            onPress={handleEnd}
            variant="ghost"
            size="md"
            icon="close-circle-outline"
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  topSection: {
    alignItems: 'center',
    paddingTop: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginTop: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 16,
  },
  breathSection: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  breathCircle: {
    width: 180,
    height: 180,
    borderRadius: 90,
    justifyContent: 'center',
    alignItems: 'center',
  },
  breathCircleInner: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  breathLabel: {
    fontSize: 22,
    fontWeight: '600',
    marginTop: 24,
    textAlign: 'center',
  },
  timerSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  timerLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  timerValue: {
    fontSize: 36,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  buttonsSection: {
    alignItems: 'center',
    paddingBottom: 32,
  },
  buttonSpacer: {
    height: 12,
  },
});
