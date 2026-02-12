import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useSubscriptionStore } from '../stores/subscriptionStore';
import { useThemeStore } from '../stores/themeStore';
import { useI18nStore } from '../stores/i18nStore';
import { Ionicons } from '@expo/vector-icons';

interface PremiumGateProps {
  feature: string;
  children: React.ReactNode;
  navigation: any;
  fallback?: React.ReactNode;
  showLockOverlay?: boolean;
  triggerReason?: string;
}

export function PremiumGate({
  feature,
  children,
  navigation,
  fallback,
  showLockOverlay = true,
  triggerReason,
}: PremiumGateProps) {
  const { checkEntitlement } = useSubscriptionStore();
  const colors = useThemeStore((s) => s.colors);
  const { t } = useI18nStore();

  const hasAccess = checkEntitlement(feature);

  if (hasAccess) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  if (!showLockOverlay) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.contentWrapper}>
        {children}
      </View>
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <View style={[styles.lockCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.iconCircle, { backgroundColor: colors.accent + '20' }]}>
            <Ionicons name="lock-closed" size={28} color={colors.accent} />
          </View>
          <Text style={[styles.lockTitle, { color: colors.text }]}>
            {t('premium.lockedTitle')}
          </Text>
          <Text style={[styles.lockDescription, { color: colors.textSecondary }]}>
            {t('premium.lockedDescription')}
          </Text>
          <TouchableOpacity
            style={[styles.upgradeButton, { backgroundColor: colors.primary }]}
            onPress={() => navigation.navigate('Paywall', { trigger: triggerReason || feature })}
            activeOpacity={0.8}
          >
            <Ionicons name="diamond" size={16} color={colors.onPrimary} />
            <Text style={[styles.upgradeText, { color: colors.onPrimary }]}>
              {t('premium.upgrade')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export function usePremiumGate(feature: string): {
  hasAccess: boolean;
  showPaywall: (navigation: any, trigger?: string) => void;
} {
  const { checkEntitlement } = useSubscriptionStore();

  return {
    hasAccess: checkEntitlement(feature),
    showPaywall: (navigation: any, trigger?: string) => {
      navigation.navigate('Paywall', { trigger: trigger || feature });
    },
  };
}

export function PremiumBadge() {
  const colors = useThemeStore((s) => s.colors);
  const { t } = useI18nStore();
  const { isPremium } = useSubscriptionStore();

  if (!isPremium()) return null;

  return (
    <View style={[styles.badge, { backgroundColor: colors.accent + '20' }]}>
      <Ionicons name="diamond" size={12} color={colors.accent} />
      <Text style={[styles.badgeText, { color: colors.accent }]}>
        {t('common.premium').toUpperCase()}
      </Text>
    </View>
  );
}

export function TrialCountdown() {
  const colors = useThemeStore((s) => s.colors);
  const { t } = useI18nStore();
  const { isTrialActive, trialDaysRemaining } = useSubscriptionStore();

  if (!isTrialActive()) return null;

  const days = trialDaysRemaining();

  return (
    <View style={[styles.trialBanner, { backgroundColor: colors.accent + '15', borderColor: colors.accent + '30' }]}>
      <Ionicons name="time-outline" size={16} color={colors.accent} />
      <Text style={[styles.trialBannerText, { color: colors.accentDark }]}>
        {t('premium.trialRemaining', { days: String(days) })}
      </Text>
    </View>
  );
}

export function UpgradeCTA({ navigation, compact = false }: { navigation: any; compact?: boolean }) {
  const colors = useThemeStore((s) => s.colors);
  const { t } = useI18nStore();
  const { isPremium } = useSubscriptionStore();

  if (isPremium()) return null;

  if (compact) {
    return (
      <TouchableOpacity
        style={[styles.compactCTA, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '25' }]}
        onPress={() => navigation.navigate('Paywall', { trigger: 'upgrade_cta' })}
        activeOpacity={0.8}
      >
        <Ionicons name="diamond" size={16} color={colors.primary} />
        <Text style={[styles.compactCTAText, { color: colors.primary }]}>
          {t('premium.upgradeToPremium')}
        </Text>
        <Ionicons name="chevron-forward" size={16} color={colors.primary} />
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.upgradeCTACard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.ctaIconRow]}>
        <Ionicons name="diamond" size={24} color={colors.accent} />
      </View>
      <Text style={[styles.ctaTitle, { color: colors.text }]}>
        {t('premium.unlockTitle')}
      </Text>
      <Text style={[styles.ctaDescription, { color: colors.textSecondary }]}>
        {t('premium.unlockDescription')}
      </Text>
      <TouchableOpacity
        style={[styles.ctaActionButton, { backgroundColor: colors.primary }]}
        onPress={() => navigation.navigate('Paywall', { trigger: 'upgrade_card' })}
        activeOpacity={0.8}
      >
        <Text style={[styles.ctaActionText, { color: colors.onPrimary }]}>
          {t('premium.startFreeTrial')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  contentWrapper: {
    opacity: 0.3,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
  },
  lockCard: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    width: '85%',
    maxWidth: 300,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  lockTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  lockDescription: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  upgradeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  upgradeText: {
    fontSize: 15,
    fontWeight: '600',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  trialBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  trialBannerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  compactCTA: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  compactCTAText: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  upgradeCTACard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
  },
  ctaIconRow: {
    marginBottom: 10,
  },
  ctaTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  ctaDescription: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 16,
  },
  ctaActionButton: {
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 12,
  },
  ctaActionText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
