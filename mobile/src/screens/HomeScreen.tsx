import React, { useState, useCallback, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from '../i18n';
import { useAppTheme } from '../theme';
import { useAuthStore } from '../stores/authStore';
import { Card, Button, ScreenWrapper } from '../components/ui';
import { SKIP_SETUP_KEY } from '../constants/sessionSetup';
import { createPressAnimation } from '../theme/animations';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

function getTimeGreetingKey(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'home.goodMorning';
  if (hour < 18) return 'home.goodAfternoon';
  return 'home.goodEvening';
}

export default function HomeScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { colors, typography, spacing, radius, shadows } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const [skipSetup, setSkipSetup] = useState(false);
  const heroScale = useRef(new Animated.Value(1)).current;
  const { pressIn: heroPressIn, pressOut: heroPressOut } = createPressAnimation(heroScale);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, []);

  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem(SKIP_SETUP_KEY).then((val) => setSkipSetup(val === 'true'));
    }, [])
  );

  const handleStartSession = () => {
    navigation.navigate(skipSetup ? 'ConflictSession' : 'SessionSetup');
  };

  const userName = user?.displayName ?? t('home.welcome');
  const greetingKey = getTimeGreetingKey();

  return (
    <ScreenWrapper scroll padding>
      <Animated.View style={{ opacity: fadeAnim }}>
        <View style={styles.headerRow}>
          <View style={styles.greetingSection}>
            <Text style={[styles.greetingTime, { color: colors.textSecondary }]}>
              {t(greetingKey)}
            </Text>
            <Text style={[styles.greetingName, { color: colors.text }]}>
              {userName}
            </Text>
          </View>
          <View style={[styles.brandBadge, { backgroundColor: colors.primary + '12' }]}>
            <View style={[styles.miniLogo, { backgroundColor: colors.primary }]}>
              <Ionicons name="heart-half" size={14} color="#FFFFFF" />
            </View>
          </View>
        </View>

        <Animated.View style={{ transform: [{ scale: heroScale }] }}>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handleStartSession}
            onPressIn={heroPressIn}
            onPressOut={heroPressOut}
            style={[
              styles.startCard,
              {
                backgroundColor: colors.primary,
                borderRadius: radius.xl,
                ...shadows.glow,
              },
            ]}
            data-testid="button-start-conflict-session"
            accessibilityRole="button"
            accessibilityLabel={t('home.startConflictSession')}
          >
            <View style={styles.startCardInner}>
              <View style={styles.startCardText}>
                <Text style={styles.startCardTitle}>
                  {t('home.startConflictSession')}
                </Text>
                <Text style={styles.startCardDesc}>
                  {t('home.startDescription')}
                </Text>
              </View>
              <View style={styles.startCardIcon}>
                <Ionicons name="flame" size={36} color="rgba(255,255,255,0.95)" />
              </View>
            </View>
          </TouchableOpacity>
        </Animated.View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('QuestionFlow', { flowType: 'quick_checkin' })}
          data-testid="button-quick-checkin"
          accessibilityRole="button"
          accessibilityLabel={t('home.quickCheckin')}
        >
          <Card variant="elevated" style={styles.quickCheckinCard}>
            <View style={styles.quickCheckinInner}>
              <View style={[styles.quickCheckinIcon, { backgroundColor: colors.secondary + '15' }]}>
                <Ionicons name="chatbubble-ellipses-outline" size={22} color={colors.secondary} />
              </View>
              <View style={styles.quickCheckinText}>
                <Text style={[styles.quickCheckinTitle, { color: colors.text }]}>
                  {t('home.quickCheckin')}
                </Text>
                <Text style={[styles.quickCheckinDesc, { color: colors.textSecondary }]}>
                  {t('home.quickCheckinDesc')}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
            </View>
          </Card>
        </TouchableOpacity>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('home.recentSessions')}
          </Text>
        </View>

        <Card variant="outlined" style={styles.emptyCard}>
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name="time-outline" size={28} color={colors.textTertiary} />
            </View>
            <Text style={[styles.emptyText, { color: colors.textTertiary }]}>
              {t('home.noRecentSessions')}
            </Text>
          </View>
        </Card>

        <Card variant="default" style={[styles.tipCard, { backgroundColor: colors.calmLight }]}>
          <View style={styles.tipInner}>
            <View style={[styles.tipIconContainer, { backgroundColor: colors.calm + '25' }]}>
              <Ionicons name="bulb" size={20} color={colors.calm} />
            </View>
            <View style={styles.tipTextContainer}>
              <Text style={[styles.tipTitle, { color: colors.text }]}>
                {t('home.tipTitle')}
              </Text>
              <Text style={[styles.tipText, { color: colors.textSecondary }]}>
                {t('home.tipText')}
              </Text>
            </View>
          </View>
        </Card>

        <View style={styles.bottomSpacer} />
      </Animated.View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 28,
  },
  greetingSection: {},
  greetingTime: {
    fontSize: 15,
    fontWeight: '400',
    marginBottom: 4,
  },
  greetingName: {
    fontSize: 26,
    fontWeight: '800',
    lineHeight: 34,
    letterSpacing: -0.3,
  },
  brandBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniLogo: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startCard: {
    padding: 24,
    marginBottom: 16,
  },
  startCardInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  startCardText: {
    flex: 1,
    marginRight: 16,
  },
  startCardTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
    marginBottom: 8,
    lineHeight: 28,
    letterSpacing: -0.2,
  },
  startCardDesc: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    lineHeight: 20,
  },
  startCardIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickCheckinCard: {
    marginBottom: 28,
  },
  quickCheckinInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quickCheckinIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickCheckinText: {
    flex: 1,
  },
  quickCheckinTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  quickCheckinDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  emptyCard: {
    marginBottom: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 12,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  tipCard: {
    marginBottom: 16,
  },
  tipInner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  tipIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tipTextContainer: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  tipText: {
    fontSize: 13,
    lineHeight: 19,
  },
  bottomSpacer: {
    height: 80,
  },
});
