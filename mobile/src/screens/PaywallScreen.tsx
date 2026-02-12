import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Platform,
  StyleSheet,
  I18nManager,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeStore } from '../stores/themeStore';
import { useSubscriptionStore } from '../stores/subscriptionStore';
import { useAuthStore } from '../stores/authStore';
import { useI18nStore } from '../stores/i18nStore';
import { Ionicons } from '@expo/vector-icons';

const PRIVACY_URL = 'https://becloser.ai/privacy';
const TERMS_URL = 'https://becloser.ai/terms';

interface PaywallScreenProps {
  navigation: any;
  route?: {
    params?: {
      trigger?: string;
    };
  };
}

export default function PaywallScreen({ navigation, route }: PaywallScreenProps) {
  const colors = useThemeStore((s) => s.colors);
  const { t, language } = useI18nStore();
  const isRTL = language === 'he';
  const uid = useAuthStore((s) => s.uid);

  const {
    products,
    isLoading,
    error,
    isTrialEligible,
    status,
    loadProducts,
    purchase,
    restore,
    isPremium,
  } = useSubscriptionStore();

  useEffect(() => {
    loadProducts();
  }, []);

  const handlePurchase = useCallback(async () => {
    if (!uid || products.length === 0) return;
    const product = products[0];
    const success = await purchase(product, uid);
    if (success) {
      navigation.goBack();
    }
  }, [uid, products, purchase, navigation]);

  const handleRestore = useCallback(async () => {
    if (!uid) return;
    const restored = await restore(uid);
    if (restored) {
      navigation.goBack();
    }
  }, [uid, restore, navigation]);

  const handleDismiss = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  if (isPremium()) {
    navigation.goBack();
    return null;
  }

  const featureItems = [
    { icon: 'mic-outline' as const, textKey: 'paywall.feature1' },
    { icon: 'pulse-outline' as const, textKey: 'paywall.feature2' },
    { icon: 'analytics-outline' as const, textKey: 'paywall.feature3' },
    { icon: 'people-outline' as const, textKey: 'paywall.feature4' },
    { icon: 'time-outline' as const, textKey: 'paywall.feature5' },
    { icon: 'heart-outline' as const, textKey: 'paywall.feature6' },
  ];

  const trustItems = [
    { icon: 'shield-checkmark-outline' as const, textKey: 'paywall.trust1' },
    { icon: 'lock-closed-outline' as const, textKey: 'paywall.trust2' },
    { icon: 'school-outline' as const, textKey: 'paywall.trust3' },
    { icon: 'close-circle-outline' as const, textKey: 'paywall.trust4' },
  ];

  const product = products[0];
  const priceString = product?.priceString || '19.90 ILS';
  const hasIntroPrice = !!product?.introPrice;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          style={[styles.closeButton, isRTL && styles.closeButtonRTL]}
          onPress={handleDismiss}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Ionicons name="close" size={28} color={colors.textSecondary} />
        </TouchableOpacity>

        <View style={styles.heroSection}>
          <View style={[styles.premiumBadge, { backgroundColor: colors.accent + '20' }]}>
            <Ionicons name="diamond" size={16} color={colors.accent} />
            <Text style={[styles.premiumBadgeText, { color: colors.accent }]}>
              {t('common.premium')}
            </Text>
          </View>

          <Text style={[styles.headline, { color: colors.text }]}>
            {t('paywall.headline')}
          </Text>
          <Text style={[styles.subheadline, { color: colors.textSecondary }]}>
            {t('paywall.subheadline')}
          </Text>
        </View>

        <View style={[styles.featuresCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {featureItems.map((item, idx) => (
            <View
              key={idx}
              style={[
                styles.featureRow,
                isRTL && styles.featureRowRTL,
                idx < featureItems.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border + '40' },
              ]}
            >
              <View style={[styles.featureIcon, { backgroundColor: colors.primary + '15' }]}>
                <Ionicons name={item.icon} size={20} color={colors.primary} />
              </View>
              <Text style={[styles.featureText, { color: colors.text }, isRTL && styles.textRTL]}>
                {t(item.textKey)}
              </Text>
            </View>
          ))}
        </View>

        <View style={[styles.trialCard, { backgroundColor: colors.primary + '08', borderColor: colors.primary + '25' }]}>
          <View style={styles.trialHeader}>
            <Ionicons name="gift-outline" size={24} color={colors.primary} />
            <Text style={[styles.trialTitle, { color: colors.primary }]}>
              {isTrialEligible ? t('paywall.trialTitle') : t('paywall.subscribeTitle')}
            </Text>
          </View>

          <Text style={[styles.trialPricing, { color: colors.textSecondary }]}>
            {t('paywall.pricing', { price: priceString })}
          </Text>
        </View>

        {error && (
          <View style={[styles.errorCard, { backgroundColor: colors.dangerLight }]}>
            <Ionicons name="warning-outline" size={18} color={colors.danger} />
            <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.ctaButton, { backgroundColor: colors.primary }]}
          onPress={handlePurchase}
          disabled={isLoading || products.length === 0}
          activeOpacity={0.8}
        >
          {isLoading ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <Text style={[styles.ctaText, { color: colors.onPrimary }]}>
              {isTrialEligible ? t('paywall.startTrial') : t('paywall.subscribe')}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={handleDismiss}
          activeOpacity={0.7}
        >
          <Text style={[styles.secondaryText, { color: colors.textSecondary }]}>
            {t('paywall.maybeLater')}
          </Text>
        </TouchableOpacity>

        <View style={styles.trustSection}>
          {trustItems.map((item, idx) => (
            <View key={idx} style={[styles.trustRow, isRTL && styles.trustRowRTL]}>
              <Ionicons name={item.icon} size={16} color={colors.textTertiary} />
              <Text style={[styles.trustText, { color: colors.textTertiary }, isRTL && styles.textRTL]}>
                {t(item.textKey)}
              </Text>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={styles.restoreButton}
          onPress={handleRestore}
          disabled={isLoading}
        >
          <Text style={[styles.restoreText, { color: colors.primary }]}>
            {t('paywall.restorePurchases')}
          </Text>
        </TouchableOpacity>

        <View style={styles.legalSection}>
          <Text style={[styles.legalText, { color: colors.textTertiary }]}>
            {t('paywall.autoRenewDisclosure')}
          </Text>
          <View style={[styles.legalLinks, isRTL && styles.legalLinksRTL]}>
            <TouchableOpacity onPress={() => Linking.openURL(TERMS_URL)}>
              <Text style={[styles.legalLink, { color: colors.primary }]}>
                {t('paywall.termsOfService')}
              </Text>
            </TouchableOpacity>
            <Text style={[styles.legalSeparator, { color: colors.textTertiary }]}>|</Text>
            <TouchableOpacity onPress={() => Linking.openURL(PRIVACY_URL)}>
              <Text style={[styles.legalLink, { color: colors.primary }]}>
                {t('paywall.privacyPolicy')}
              </Text>
            </TouchableOpacity>
          </View>

          {Platform.OS === 'ios' && (
            <Text style={[styles.appleLegal, { color: colors.textTertiary }]}>
              {t('paywall.appleCancellation')}
            </Text>
          )}
          {Platform.OS === 'android' && (
            <Text style={[styles.appleLegal, { color: colors.textTertiary }]}>
              {t('paywall.googleCancellation')}
            </Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 16,
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 10,
    padding: 4,
  },
  closeButtonRTL: {
    right: undefined,
    left: 16,
  },
  heroSection: {
    alignItems: 'center',
    marginTop: 40,
    marginBottom: 28,
  },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 16,
  },
  premiumBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  headline: {
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 34,
    marginBottom: 10,
  },
  subheadline: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 16,
  },
  featuresCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 20,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 14,
  },
  featureRowRTL: {
    flexDirection: 'row-reverse',
  },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
  },
  textRTL: {
    textAlign: 'right',
  },
  trialCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  trialHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  trialTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  trialPricing: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 13,
    flex: 1,
  },
  ctaButton: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  ctaText: {
    fontSize: 17,
    fontWeight: '700',
  },
  secondaryButton: {
    alignItems: 'center',
    paddingVertical: 12,
    marginBottom: 24,
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: '500',
  },
  trustSection: {
    marginBottom: 20,
    gap: 10,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  trustRowRTL: {
    flexDirection: 'row-reverse',
  },
  trustText: {
    fontSize: 13,
    flex: 1,
  },
  restoreButton: {
    alignItems: 'center',
    paddingVertical: 12,
    marginBottom: 16,
  },
  restoreText: {
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  legalSection: {
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
  },
  legalText: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
    paddingHorizontal: 8,
  },
  legalLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legalLinksRTL: {
    flexDirection: 'row-reverse',
  },
  legalLink: {
    fontSize: 12,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  legalSeparator: {
    fontSize: 12,
  },
  appleLegal: {
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 14,
    paddingHorizontal: 12,
    marginTop: 4,
  },
});
