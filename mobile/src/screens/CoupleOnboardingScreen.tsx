import { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme';
import { useTranslation } from '../i18n';
import { useAuthStore } from '../stores/authStore';
import { useCoupleStore } from '../stores/coupleStore';
import { upsertUser } from '../firestore';
import type { Gender, RelationshipDuration, ConflictSensitivity } from '../firestore/schema';
import { ProgressBar } from '../components/ui';

const TOTAL_STEPS = 7;

const GENDER_OPTIONS = ['male', 'female', 'preferNotToSay', 'custom'] as const;
const RELATIONSHIP_OPTIONS = ['lessThan1Year', 'oneToThreeYears', 'threeToSevenYears', 'sevenPlusYears'] as const;
const COMMUNICATION_STYLES = [
  'styleShutDown',
  'styleTalkLoudly',
  'styleNeedSpace',
  'styleImmediateResolution',
  'styleAvoid',
  'styleCryOrEmotional',
  'styleBlame',
  'styleSeekCompromise',
] as const;
const SENSITIVITY_LEVELS = ['low', 'medium', 'high'] as const;

const GENDER_TO_DISPLAY: Record<string, string> = {
  male: 'male',
  female: 'female',
  prefer_not: 'preferNotToSay',
  other: 'custom',
  custom: 'custom',
};

const REL_DURATION_TO_DISPLAY: Record<string, string> = {
  lt_1: 'lessThan1Year',
  '1_3': 'oneToThreeYears',
  '3_7': 'threeToSevenYears',
  '7_plus': 'sevenPlusYears',
};

type Props = {
  mode: 'create' | 'edit';
  onComplete: () => void;
};

export default function CoupleOnboardingScreen({ mode, onComplete }: Props) {
  const { colors, typography, spacing, radius, shadows } = useAppTheme();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const couple = useCoupleStore((s) => s.couple);
  const loadCouple = useCoupleStore((s) => s.loadCouple);
  const createCouple = useCoupleStore((s) => s.createCouple);
  const isLoading = useCoupleStore((s) => s.isLoading);

  const [step, setStep] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const [prefilled, setPrefilled] = useState(false);

  const [partnerAName, setPartnerAName] = useState('');
  const [partnerBName, setPartnerBName] = useState('');
  const [partnerAGender, setPartnerAGender] = useState('');
  const [partnerBGender, setPartnerBGender] = useState('');
  const [partnerACustomGender, setPartnerACustomGender] = useState('');
  const [partnerBCustomGender, setPartnerBCustomGender] = useState('');
  const [relationshipLength, setRelationshipLength] = useState('');
  const [communicationStyles, setCommunicationStyles] = useState<string[]>([]);
  const [sensitivityLevel, setSensitivityLevel] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (mode === 'edit' && user && !prefilled) {
      loadCouple(user.uid).then(() => {
        setPrefilled(true);
      });
    }
  }, [mode, user]);

  useEffect(() => {
    if (mode === 'edit' && couple && prefilled) {
      if (couple.partnerA?.name) setPartnerAName(couple.partnerA.name);
      if (couple.partnerB?.name) setPartnerBName(couple.partnerB.name);

      const aGender = couple.partnerA?.gender || '';
      const bGender = couple.partnerB?.gender || '';
      const aDisplay = GENDER_TO_DISPLAY[aGender] || '';
      const bDisplay = GENDER_TO_DISPLAY[bGender] || '';
      setPartnerAGender(aDisplay);
      setPartnerBGender(bDisplay);

      if (aGender === 'custom' || aGender === 'other') {
        setPartnerACustomGender(couple.partnerA?.customGenderText || '');
      }
      if (bGender === 'custom' || bGender === 'other') {
        setPartnerBCustomGender(couple.partnerB?.customGenderText || '');
      }

      if (couple.relationshipDuration) {
        const relDisplay = REL_DURATION_TO_DISPLAY[couple.relationshipDuration];
        if (relDisplay) setRelationshipLength(relDisplay);
      }

      if (couple.communicationStyleTags?.length) {
        setCommunicationStyles(couple.communicationStyleTags);
      }

      if (couple.conflictSensitivity) {
        setSensitivityLevel(couple.conflictSensitivity);
      }
    }
  }, [couple, prefilled, mode]);

  const animateTransition = (next: number) => {
    Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }).start(() => {
      setStep(next);
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    });
  };

  const isGenderValid = (gender: string, customGender: string): boolean => {
    if (!gender) return false;
    if (gender === 'custom') return customGender.trim().length > 0;
    return true;
  };

  const canGoNext = (): boolean => {
    switch (step) {
      case 0: return true;
      case 1: return partnerAName.trim().length >= 2 && partnerBName.trim().length >= 2;
      case 2: return isGenderValid(partnerAGender, partnerACustomGender) && isGenderValid(partnerBGender, partnerBCustomGender);
      case 3: return true;
      case 4: return true;
      case 5: return sensitivityLevel.length > 0;
      case 6: return true;
      default: return false;
    }
  };

  const handleNext = () => {
    setError('');
    if (step === 1) {
      if (partnerAName.trim().length < 2 || partnerBName.trim().length < 2) {
        setError(t('coupleOnboarding.nameMinLength'));
        return;
      }
    }
    if (step === 2 && (!partnerAGender || !partnerBGender)) {
      setError(t('coupleOnboarding.genderRequired'));
      return;
    }
    if (step === 2 && partnerAGender === 'custom' && !partnerACustomGender.trim()) {
      setError(t('coupleOnboarding.customGenderRequired'));
      return;
    }
    if (step === 2 && partnerBGender === 'custom' && !partnerBCustomGender.trim()) {
      setError(t('coupleOnboarding.customGenderRequired'));
      return;
    }
    if (step < TOTAL_STEPS - 1) {
      animateTransition(step + 1);
    }
  };

  const handleBack = () => {
    setError('');
    if (step > 0) {
      animateTransition(step - 1);
    }
  };

  const mapGender = (g: string): Gender => {
    if (g === 'male' || g === 'female' || g === 'other' || g === 'prefer_not' || g === 'custom') return g;
    if (g === 'preferNotToSay') return 'prefer_not';
    return 'prefer_not';
  };

  const mapRelDuration = (r: string): RelationshipDuration | undefined => {
    const map: Record<string, RelationshipDuration> = {
      lessThan1Year: 'lt_1',
      oneToThreeYears: '1_3',
      threeToSevenYears: '3_7',
      sevenPlusYears: '7_plus',
    };
    return map[r];
  };

  const handleComplete = async () => {
    if (!user) return;
    setSaving(true);
    setError('');
    try {
      await createCouple(user.uid, {
        partnerA: {
          name: partnerAName.trim(),
          gender: mapGender(partnerAGender),
          ...(partnerAGender === 'custom' ? { customGenderText: partnerACustomGender.trim() } : {}),
        },
        partnerB: {
          name: partnerBName.trim(),
          gender: mapGender(partnerBGender),
          ...(partnerBGender === 'custom' ? { customGenderText: partnerBCustomGender.trim() } : {}),
        },
        relationshipDuration: mapRelDuration(relationshipLength),
        communicationStyleTags: communicationStyles,
        conflictSensitivity: sensitivityLevel as ConflictSensitivity || undefined,
      });

      if (mode === 'create') {
        await upsertUser(user.uid, { onboardingCompleted: true });
      }

      onComplete();
    } catch (err: any) {
      setError(err.message || t('common.error'));
    } finally {
      setSaving(false);
    }
  };

  const toggleCommunicationStyle = (style: string) => {
    setCommunicationStyles((prev) =>
      prev.includes(style) ? prev.filter((s) => s !== style) : [...prev, style]
    );
  };

  const renderProgressBar = () => (
    <View style={[styles.progressContainer, { paddingHorizontal: spacing.lg }]}>
      <Text style={[styles.stepIndicator, { color: colors.textTertiary }]}>
        {t('coupleOnboarding.stepOf').replace('{{current}}', String(step + 1)).replace('{{total}}', String(TOTAL_STEPS))}
      </Text>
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
  );

  const renderOptionButton = (
    label: string,
    selected: boolean,
    onPress: () => void,
    icon?: string,
    stableTestId?: string,
  ) => (
    <TouchableOpacity
      key={stableTestId || label}
      activeOpacity={0.7}
      onPress={onPress}
      style={[
        styles.optionButton,
        {
          backgroundColor: selected ? colors.primary + '15' : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          borderRadius: radius.md,
        },
      ]}
      testID={stableTestId ? `option-${stableTestId}` : undefined}
    >
      {icon && (
        <Ionicons
          name={icon as any}
          size={20}
          color={selected ? colors.primary : colors.textSecondary}
          style={{ marginRight: spacing.sm }}
        />
      )}
      <Text
        style={[
          styles.optionText,
          { color: selected ? colors.primary : colors.text, fontWeight: selected ? '600' : '400' },
        ]}
      >
        {label}
      </Text>
      {selected && (
        <Ionicons name="checkmark-circle" size={20} color={colors.primary} style={{ marginLeft: 'auto' }} />
      )}
    </TouchableOpacity>
  );

  const renderWelcome = () => (
    <View style={styles.centeredContent}>
      <View style={[styles.iconCircle, { backgroundColor: colors.primary + '15' }]}>
        <Ionicons name={mode === 'edit' ? 'create' : 'heart'} size={56} color={colors.primary} />
      </View>
      <Text style={[typography.h1, { color: colors.text, textAlign: 'center', marginTop: spacing.lg }]}>
        {mode === 'edit' ? t('coupleOnboarding.editTitle') : t('coupleOnboarding.welcomeTitle')}
      </Text>
      <Text
        style={[
          typography.body,
          { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.md, lineHeight: 24, paddingHorizontal: spacing.md },
        ]}
      >
        {mode === 'edit' ? t('coupleOnboarding.editSubtitle') : t('coupleOnboarding.welcomeSubtitle')}
      </Text>
    </View>
  );

  const renderNames = () => (
    <View style={styles.stepContent}>
      <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.xs }]}>
        {t('coupleOnboarding.namesTitle')}
      </Text>
      <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.lg }]}>
        {t('coupleOnboarding.namesSubtitle')}
      </Text>

      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
        {t('coupleOnboarding.partnerAName')}
      </Text>
      <TextInput
        style={[
          styles.textInput,
          {
            backgroundColor: colors.surfaceAlt,
            color: colors.text,
            borderColor: partnerAName.trim().length > 0 && partnerAName.trim().length < 2 ? colors.danger : colors.border,
            borderRadius: radius.md,
          },
        ]}
        value={partnerAName}
        onChangeText={setPartnerAName}
        placeholder={t('coupleOnboarding.namePlaceholder')}
        placeholderTextColor={colors.textTertiary}
        testID="input-partner-a-name"
      />
      {partnerAName.trim().length > 0 && partnerAName.trim().length < 2 && (
        <Text style={[styles.inlineError, { color: colors.danger }]}>
          {t('coupleOnboarding.nameMinLength')}
        </Text>
      )}

      <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: spacing.md }]}>
        {t('coupleOnboarding.partnerBName')}
      </Text>
      <TextInput
        style={[
          styles.textInput,
          {
            backgroundColor: colors.surfaceAlt,
            color: colors.text,
            borderColor: partnerBName.trim().length > 0 && partnerBName.trim().length < 2 ? colors.danger : colors.border,
            borderRadius: radius.md,
          },
        ]}
        value={partnerBName}
        onChangeText={setPartnerBName}
        placeholder={t('coupleOnboarding.namePlaceholder')}
        placeholderTextColor={colors.textTertiary}
        testID="input-partner-b-name"
      />
      {partnerBName.trim().length > 0 && partnerBName.trim().length < 2 && (
        <Text style={[styles.inlineError, { color: colors.danger }]}>
          {t('coupleOnboarding.nameMinLength')}
        </Text>
      )}
    </View>
  );

  const renderGenderSelector = (
    label: string,
    value: string,
    onSelect: (g: string) => void,
    customValue: string,
    onCustomChange: (v: string) => void,
  ) => (
    <View style={{ marginBottom: spacing.lg }}>
      <Text style={[styles.inputLabel, { color: colors.textSecondary, marginBottom: spacing.sm }]}>{label}</Text>
      <View style={styles.genderGrid}>
        {GENDER_OPTIONS.map((opt) =>
          renderOptionButton(
            t(`coupleOnboarding.${opt}`),
            value === opt,
            () => onSelect(opt),
            undefined,
            `gender-${opt}`,
          )
        )}
      </View>
      {value === 'custom' && (
        <>
          <TextInput
            style={[
              styles.textInput,
              {
                backgroundColor: colors.surfaceAlt,
                color: colors.text,
                borderColor: value === 'custom' && !customValue.trim() ? colors.danger : colors.border,
                borderRadius: radius.md,
                marginTop: spacing.sm,
              },
            ]}
            value={customValue}
            onChangeText={onCustomChange}
            placeholder={t('coupleOnboarding.customGenderPlaceholder')}
            placeholderTextColor={colors.textTertiary}
          />
          {value === 'custom' && !customValue.trim() && (
            <Text style={[styles.inlineError, { color: colors.danger }]}>
              {t('coupleOnboarding.customGenderRequired')}
            </Text>
          )}
        </>
      )}
    </View>
  );

  const renderGender = () => (
    <ScrollView style={styles.stepContent} showsVerticalScrollIndicator={false}>
      <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.xs }]}>
        {t('coupleOnboarding.genderTitle')}
      </Text>
      <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.lg }]}>
        {t('coupleOnboarding.genderSubtitle')}
      </Text>

      {renderGenderSelector(
        t('coupleOnboarding.partnerAGender'),
        partnerAGender,
        setPartnerAGender,
        partnerACustomGender,
        setPartnerACustomGender,
      )}
      {renderGenderSelector(
        t('coupleOnboarding.partnerBGender'),
        partnerBGender,
        setPartnerBGender,
        partnerBCustomGender,
        setPartnerBCustomGender,
      )}
    </ScrollView>
  );

  const renderRelationship = () => (
    <View style={styles.stepContent}>
      <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.xs }]}>
        {t('coupleOnboarding.relationshipTitle')}
      </Text>
      <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.lg }]}>
        {t('coupleOnboarding.relationshipSubtitle')}
      </Text>

      {RELATIONSHIP_OPTIONS.map((opt) =>
        renderOptionButton(
          t(`coupleOnboarding.${opt}`),
          relationshipLength === opt,
          () => setRelationshipLength(opt),
          opt === 'lessThan1Year'
            ? 'calendar-outline'
            : opt === 'oneToThreeYears'
            ? 'time-outline'
            : opt === 'threeToSevenYears'
            ? 'heart-outline'
            : 'diamond-outline',
          `rel-${opt}`,
        )
      )}

      <TouchableOpacity
        onPress={handleNext}
        style={{ marginTop: spacing.md, alignSelf: 'center' }}
        testID="button-skip-relationship"
      >
        <Text style={[typography.caption, { color: colors.textTertiary }]}>
          {t('coupleOnboarding.skipThis')}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderCommunication = () => (
    <ScrollView style={styles.stepContent} showsVerticalScrollIndicator={false}>
      <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.xs }]}>
        {t('coupleOnboarding.communicationTitle')}
      </Text>
      <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.lg }]}>
        {t('coupleOnboarding.communicationSubtitle')}
      </Text>

      {COMMUNICATION_STYLES.map((style) =>
        renderOptionButton(
          t(`coupleOnboarding.${style}`),
          communicationStyles.includes(style),
          () => toggleCommunicationStyle(style),
          undefined,
          `comm-${style}`,
        )
      )}
    </ScrollView>
  );

  const renderSensitivity = () => (
    <View style={styles.stepContent}>
      <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.xs }]}>
        {t('coupleOnboarding.sensitivityTitle')}
      </Text>
      <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.lg }]}>
        {t('coupleOnboarding.sensitivitySubtitle')}
      </Text>

      {SENSITIVITY_LEVELS.map((level) => {
        const selected = sensitivityLevel === level;
        const levelColors = {
          low: colors.success,
          medium: colors.warning,
          high: colors.danger,
        };
        const levelColor = levelColors[level];

        return (
          <TouchableOpacity
            key={level}
            activeOpacity={0.7}
            onPress={() => setSensitivityLevel(level)}
            style={[
              styles.sensitivityCard,
              {
                backgroundColor: selected ? levelColor + '12' : colors.surface,
                borderColor: selected ? levelColor : colors.border,
                borderRadius: radius.lg,
              },
            ]}
            testID={`option-sensitivity-${level}`}
          >
            <View style={styles.sensitivityHeader}>
              <View style={[styles.sensitivityDot, { backgroundColor: levelColor }]} />
              <Text
                style={[
                  typography.bodyBold,
                  { color: selected ? levelColor : colors.text, flex: 1 },
                ]}
              >
                {t(`coupleOnboarding.sensitivity${level.charAt(0).toUpperCase() + level.slice(1)}`)}
              </Text>
              {selected && <Ionicons name="checkmark-circle" size={22} color={levelColor} />}
            </View>
            <Text style={[typography.caption, { color: colors.textSecondary, marginTop: spacing.xs }]}>
              {t(`coupleOnboarding.sensitivity${level.charAt(0).toUpperCase() + level.slice(1)}Desc`)}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  const renderComplete = () => (
    <View style={styles.centeredContent}>
      <View style={[styles.iconCircle, { backgroundColor: colors.success + '15' }]}>
        <Ionicons name="checkmark-circle" size={56} color={colors.success} />
      </View>
      <Text style={[typography.h1, { color: colors.text, textAlign: 'center', marginTop: spacing.lg }]}>
        {mode === 'edit' ? t('coupleOnboarding.editCompleteTitle') : t('coupleOnboarding.completeTitle')}
      </Text>
      <Text
        style={[
          typography.body,
          { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.md, lineHeight: 24, paddingHorizontal: spacing.md },
        ]}
      >
        {mode === 'edit' ? t('coupleOnboarding.editCompleteSubtitle') : t('coupleOnboarding.completeSubtitle')}
      </Text>
    </View>
  );

  const renderStep = () => {
    switch (step) {
      case 0: return renderWelcome();
      case 1: return renderNames();
      case 2: return renderGender();
      case 3: return renderRelationship();
      case 4: return renderCommunication();
      case 5: return renderSensitivity();
      case 6: return renderComplete();
      default: return null;
    }
  };

  const isLastStep = step === TOTAL_STEPS - 1;
  const isFirstStep = step === 0;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {step > 0 && renderProgressBar()}

      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        {renderStep()}
      </Animated.View>

      {error ? (
        <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
      ) : null}

      <View style={[styles.footer, { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl }]}>
        {!isFirstStep && !isLastStep && (
          <TouchableOpacity
            onPress={handleBack}
            style={[styles.backButton, { borderColor: colors.border, borderRadius: radius.md }]}
            testID="button-onboarding-back"
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
            <Text style={[typography.body, { color: colors.text, marginLeft: spacing.xs }]}>
              {t('common.back')}
            </Text>
          </TouchableOpacity>
        )}

        {isLastStep ? (
          <TouchableOpacity
            onPress={handleComplete}
            disabled={saving}
            style={[
              styles.primaryButton,
              { backgroundColor: colors.primary, borderRadius: radius.md, flex: 1 },
            ]}
            testID="button-go-to-dashboard"
          >
            {saving ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <>
                <Text style={[styles.primaryButtonText, { color: colors.onPrimary }]}>
                  {mode === 'edit' ? t('coupleOnboarding.saveChanges') : t('coupleOnboarding.goToDashboard')}
                </Text>
                <Ionicons name={mode === 'edit' ? 'checkmark' : 'arrow-forward'} size={20} color={colors.onPrimary} style={{ marginLeft: spacing.sm }} />
              </>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={isFirstStep ? () => animateTransition(1) : handleNext}
            disabled={!canGoNext()}
            style={[
              styles.primaryButton,
              {
                backgroundColor: canGoNext() ? colors.primary : colors.surfaceAlt,
                borderRadius: radius.md,
                flex: isFirstStep ? 1 : undefined,
              },
            ]}
            testID="button-onboarding-next"
          >
            <Text
              style={[
                styles.primaryButtonText,
                { color: canGoNext() ? colors.onPrimary : colors.textTertiary },
              ]}
            >
              {isFirstStep
                ? (mode === 'edit' ? t('coupleOnboarding.editStart') : t('coupleOnboarding.welcomeStart'))
                : t('common.next')}
            </Text>
            <Ionicons
              name="arrow-forward"
              size={20}
              color={canGoNext() ? colors.onPrimary : colors.textTertiary}
              style={{ marginLeft: spacing.sm }}
            />
          </TouchableOpacity>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  progressContainer: {
    paddingTop: 56,
    paddingBottom: 8,
  },
  stepIndicator: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 8,
    textAlign: 'center',
  },
  progressTrack: {
    height: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  centeredContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  stepContent: {
    flex: 1,
    paddingTop: 24,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  textInput: {
    height: 48,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  inlineError: {
    fontSize: 12,
    marginTop: 4,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    marginBottom: 10,
  },
  optionText: {
    fontSize: 15,
    flex: 1,
  },
  genderGrid: {
    gap: 8,
  },
  sensitivityCard: {
    padding: 16,
    borderWidth: 1.5,
    marginBottom: 12,
  },
  sensitivityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sensitivityDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderWidth: 1,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    minWidth: 120,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  errorText: {
    textAlign: 'center',
    fontSize: 14,
    marginBottom: 8,
    paddingHorizontal: 24,
  },
});
