import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from '../i18n';
import { useAppTheme } from '../theme';
import { Button } from '../components/ui';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface OnboardingScreenProps {
  onComplete: () => void;
}

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

interface OnboardingStep {
  titleKey: string;
  descKey: string;
  icon: IoniconsName;
  iconColor: string;
}

export default function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const { t } = useTranslation();
  const { colors, typography, spacing, radius, shadows } = useAppTheme();
  const scrollRef = useRef<ScrollView>(null);
  const [currentPage, setCurrentPage] = useState(0);

  const steps: OnboardingStep[] = [
    {
      titleKey: 'onboarding.step1Title',
      descKey: 'onboarding.step1Desc',
      icon: 'heart-half',
      iconColor: colors.primary,
    },
    {
      titleKey: 'onboarding.step2Title',
      descKey: 'onboarding.step2Desc',
      icon: 'sparkles',
      iconColor: colors.secondary,
    },
    {
      titleKey: 'onboarding.step3Title',
      descKey: 'onboarding.step3Desc',
      icon: 'shield-checkmark',
      iconColor: colors.success,
    },
  ];

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const page = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setCurrentPage(page);
  };

  const goToPage = (page: number) => {
    scrollRef.current?.scrollTo({ x: page * SCREEN_WIDTH, animated: true });
    setCurrentPage(page);
  };

  const isLastPage = currentPage === steps.length - 1;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={[styles.miniLogo, { backgroundColor: colors.primary }]}>
            <Ionicons name="heart-half" size={16} color="#FFFFFF" />
          </View>
          <Text style={[styles.brandText, { color: colors.text }]}>Be Closer AI</Text>
        </View>
        <TouchableOpacity
          onPress={onComplete}
          style={styles.skipButton}
          data-testid="button-skip-onboarding"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel={t('onboarding.skip')}
          accessibilityRole="button"
        >
          <Text style={[styles.skipText, { color: colors.textSecondary }]}>
            {t('onboarding.skip')}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        scrollEventThrottle={16}
      >
        {steps.map((step, index) => (
          <View key={index} style={[styles.page, { width: SCREEN_WIDTH }]}>
            <View style={styles.pageContent}>
              <View
                style={[
                  styles.iconCircle,
                  {
                    backgroundColor: step.iconColor + '12',
                    borderColor: step.iconColor + '25',
                  },
                ]}
              >
                <Ionicons name={step.icon} size={56} color={step.iconColor} />
              </View>

              <Text style={[styles.stepTitle, { color: colors.text }]}>
                {t(step.titleKey)}
              </Text>

              <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
                {t(step.descKey)}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.dotsContainer}>
          {steps.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                {
                  backgroundColor: index === currentPage ? colors.primary : colors.border,
                  width: index === currentPage ? 28 : 8,
                  ...(index === currentPage ? { ...shadows.glow } : {}),
                },
              ]}
            />
          ))}
        </View>

        <View style={styles.buttonContainer}>
          {isLastPage ? (
            <Button
              title={t('onboarding.getStarted')}
              onPress={onComplete}
              variant="primary"
              size="lg"
              fullWidth
              icon="arrow-forward"
              testID="button-get-started"
            />
          ) : (
            <Button
              title={t('common.next')}
              onPress={() => goToPage(currentPage + 1)}
              variant="primary"
              size="lg"
              fullWidth
              icon="arrow-forward"
              testID="button-next-onboarding"
            />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniLogo: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  skipButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  skipText: {
    fontSize: 15,
    fontWeight: '500',
  },
  page: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  pageContent: {
    alignItems: 'center',
  },
  iconCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  stepTitle: {
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 36,
    letterSpacing: -0.3,
  },
  stepDesc: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 28,
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  buttonContainer: {
    width: '100%',
  },
});
