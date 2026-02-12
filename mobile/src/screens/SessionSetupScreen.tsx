import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from '../i18n';
import { useAppTheme } from '../theme';
import { useSessionStore } from '../stores/sessionStore';
import { ScreenWrapper, Card, Badge, Button } from '../components/ui';
import { loadContentBundle } from '../contentEngine/loader';
import { DEFAULT_SESSION_SETUP } from '../contentEngine/defaults';
import type { SessionSetupConfig, SessionSetupOption } from '../contentEngine/schemas';
import type { SessionSetup } from '../firestore/schema';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

const TOTAL_STEPS = 5;

const STEP_KEYS: Array<{
  dataKey: keyof Pick<SessionSetupConfig, 'topics' | 'goals' | 'avoids' | 'needs' | 'triggers'>;
  titleKey: string;
  subtitleKey: string;
}> = [
  { dataKey: 'topics', titleKey: 'sessionSetup.topicsTitle', subtitleKey: 'sessionSetup.topicsSubtitle' },
  { dataKey: 'goals', titleKey: 'sessionSetup.goalsTitle', subtitleKey: 'sessionSetup.goalsSubtitle' },
  { dataKey: 'avoids', titleKey: 'sessionSetup.avoidsTitle', subtitleKey: 'sessionSetup.avoidsSubtitle' },
  { dataKey: 'needs', titleKey: 'sessionSetup.needsTitle', subtitleKey: 'sessionSetup.needsSubtitle' },
  { dataKey: 'triggers', titleKey: 'sessionSetup.triggersTitle', subtitleKey: 'sessionSetup.triggersSubtitle' },
];

export default function SessionSetupScreen({ navigation }: Props) {
  const { t, locale } = useTranslation();
  const { colors, spacing, typography, radius, shadows } = useAppTheme();
  const startSession = useSessionStore((s) => s.startSession);

  const [step, setStep] = useState(0);
  const [config, setConfig] = useState<SessionSetupConfig>(DEFAULT_SESSION_SETUP);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const [selections, setSelections] = useState<Record<string, string[]>>({
    topics: [],
    goals: [],
    avoids: [],
    needs: [],
    triggers: [],
  });
  const [optionalContext, setOptionalContext] = useState('');

  useEffect(() => {
    loadContentBundle()
      .then(({ bundle }) => {
        if (bundle.sessionSetup) {
          setConfig(bundle.sessionSetup);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const animateTransition = (next: number) => {
    Animated.timing(fadeAnim, { toValue: 0, duration: 120, useNativeDriver: true }).start(() => {
      setStep(next);
      Animated.timing(fadeAnim, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    });
  };

  const maxSelect = config.limits?.maxMultiSelect ?? 5;
  const maxContextLen = config.limits?.maxOptionalContextLen ?? 140;

  const toggleSelection = (dataKey: string, id: string) => {
    setSelections((prev) => {
      const current = prev[dataKey] || [];
      if (current.includes(id)) {
        return { ...prev, [dataKey]: current.filter((s) => s !== id) };
      }
      if (current.length >= maxSelect) return prev;
      return { ...prev, [dataKey]: [...current, id] };
    });
  };

  const handleNext = () => {
    if (step < TOTAL_STEPS - 1) {
      animateTransition(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) {
      animateTransition(step - 1);
    } else {
      navigation.goBack();
    }
  };

  const language = locale === 'he' ? 'he' : 'en' as const;

  const handleStartSession = async () => {
    setStarting(true);
    try {
      const setup: SessionSetup = {
        topicIds: selections.topics,
        goalIds: selections.goals,
        avoidIds: selections.avoids,
        needIds: selections.needs,
        triggerIds: selections.triggers,
        ...(optionalContext.trim() ? { optionalContext: optionalContext.trim() } : {}),
      };
      await startSession(language, setup);
      navigation.navigate('ConflictSession');
    } catch {
      setStarting(false);
    }
  };

  const handleSkip = async () => {
    setStarting(true);
    try {
      await startSession(language);
      navigation.navigate('ConflictSession');
    } catch {
      setStarting(false);
    }
  };

  const currentStepConfig = STEP_KEYS[step];
  const currentOptions: SessionSetupOption[] = currentStepConfig
    ? config[currentStepConfig.dataKey]
    : [];
  const currentSelections = currentStepConfig
    ? selections[currentStepConfig.dataKey] || []
    : [];

  const showContextInput = step === TOTAL_STEPS - 1;
  const isLastStep = step === TOTAL_STEPS - 1;

  const stepOfText = t('sessionSetup.stepOf')
    .replace('{{current}}', String(step + 1))
    .replace('{{total}}', String(TOTAL_STEPS));

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingHorizontal: spacing.lg }]}>
        <TouchableOpacity
          onPress={handleBack}
          style={[styles.backButton, { borderRadius: radius.sm }]}
          testID="button-setup-back"
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[typography.small, { color: colors.textTertiary }]}>
            {stepOfText}
          </Text>
        </View>
        <View style={styles.headerRight} />
      </View>

      <View style={[styles.progressContainer, { paddingHorizontal: spacing.lg }]}>
        <View style={[styles.progressTrack, { backgroundColor: colors.surfaceAlt, borderRadius: radius.full }]}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.primary,
                width: `${((step + 1) / TOTAL_STEPS) * 100}%`,
                borderRadius: radius.full,
              },
            ]}
          />
        </View>
      </View>

      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <ScrollView
          style={styles.scrollContent}
          contentContainerStyle={[styles.scrollInner, { paddingHorizontal: spacing.lg }]}
          showsVerticalScrollIndicator={false}
        >
          {currentStepConfig && (
            <>
              <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.xs }]}>
                {t(currentStepConfig.titleKey)}
              </Text>
              <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.lg }]}>
                {t(currentStepConfig.subtitleKey)}
              </Text>

              {currentSelections.length >= maxSelect && (
                <View style={[styles.maxBanner, { backgroundColor: colors.warningLight, borderRadius: radius.sm }]}>
                  <Text style={[typography.caption, { color: colors.warning }]}>
                    {t('sessionSetup.maxSelected').replace('{{max}}', String(maxSelect))}
                  </Text>
                </View>
              )}

              <View style={styles.chipGrid}>
                {currentOptions.map((option) => {
                  const selected = currentSelections.includes(option.id);
                  const label = locale === 'he' ? option.label.he : option.label.en;
                  return (
                    <TouchableOpacity
                      key={option.id}
                      activeOpacity={0.7}
                      onPress={() => toggleSelection(currentStepConfig.dataKey, option.id)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: selected ? colors.primary : colors.surfaceAlt,
                          borderColor: selected ? colors.primary : colors.border,
                          borderRadius: radius.full,
                        },
                      ]}
                      testID={`chip-${currentStepConfig.dataKey}-${option.id}`}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color: selected ? colors.onPrimary : colors.text,
                            fontWeight: selected ? '600' : '400',
                          },
                        ]}
                      >
                        {label}
                      </Text>
                      {selected && (
                        <Ionicons
                          name="checkmark-circle"
                          size={16}
                          color="rgba(255,255,255,0.9)"
                          style={{ marginLeft: 4 }}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              {showContextInput && (
                <View style={[styles.contextSection, { marginTop: spacing.lg }]}>
                  <Text style={[typography.bodyBold, { color: colors.text, marginBottom: spacing.sm }]}>
                    {t('sessionSetup.optionalContext')}
                  </Text>
                  <TextInput
                    style={[
                      styles.contextInput,
                      {
                        backgroundColor: colors.surfaceAlt,
                        color: colors.text,
                        borderColor: colors.border,
                        borderRadius: radius.md,
                      },
                    ]}
                    value={optionalContext}
                    onChangeText={(text) => setOptionalContext(text.slice(0, maxContextLen))}
                    placeholder={t('sessionSetup.optionalContextPlaceholder')}
                    placeholderTextColor={colors.textTertiary}
                    multiline
                    maxLength={maxContextLen}
                    testID="input-optional-context"
                  />
                  <Text style={[typography.small, { color: colors.textTertiary, textAlign: 'right', marginTop: spacing.xs }]}>
                    {optionalContext.length}/{maxContextLen}
                  </Text>
                </View>
              )}
            </>
          )}
        </ScrollView>
      </Animated.View>

      <View style={[styles.footer, { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, backgroundColor: colors.background }]}>
        {isLastStep ? (
          <TouchableOpacity
            onPress={handleStartSession}
            disabled={starting}
            style={[
              styles.primaryButton,
              {
                backgroundColor: colors.primary,
                borderRadius: radius.md,
                ...shadows.medium,
              },
            ]}
            testID="button-start-session"
          >
            {starting ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <Text style={[styles.primaryButtonText, { color: colors.onPrimary }]}>
                {t('sessionSetup.startSession')}
              </Text>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={handleNext}
            style={[
              styles.primaryButton,
              {
                backgroundColor: colors.primary,
                borderRadius: radius.md,
                ...shadows.medium,
              },
            ]}
            testID="button-setup-next"
          >
            <Text style={[styles.primaryButtonText, { color: colors.onPrimary }]}>
              {t('common.next')}
            </Text>
            <Ionicons name="arrow-forward" size={18} color={colors.onPrimary} style={{ marginLeft: spacing.xs }} />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={handleSkip}
          disabled={starting}
          style={styles.skipButton}
          testID="button-skip-setup"
        >
          <Text style={[typography.caption, { color: colors.textTertiary }]}>
            {t('sessionSetup.skip')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 56,
    paddingBottom: 8,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerRight: {
    width: 40,
  },
  progressContainer: {
    paddingBottom: 16,
  },
  progressTrack: {
    height: 4,
    width: '100%',
  },
  progressFill: {
    height: 4,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flex: 1,
  },
  scrollInner: {
    paddingTop: 8,
    paddingBottom: 24,
  },
  maxBanner: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 14,
    lineHeight: 20,
  },
  contextSection: {},
  contextInput: {
    borderWidth: 1,
    padding: 14,
    fontSize: 15,
    lineHeight: 22,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  footer: {
    paddingTop: 12,
    gap: 12,
    alignItems: 'center',
  },
  primaryButton: {
    width: '100%',
    height: 50,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  skipButton: {
    paddingVertical: 8,
  },
});
