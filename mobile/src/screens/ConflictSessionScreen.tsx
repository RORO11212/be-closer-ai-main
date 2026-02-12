import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Animated,
  ScrollView,
  TouchableOpacity,
  TextInput,
  I18nManager,
  ActivityIndicator,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from '../i18n';
import { useAppTheme } from '../theme';
import { useSessionStore } from '../stores/sessionStore';
import { useAuthStore } from '../stores/authStore';
import { useI18nStore } from '../stores/i18nStore';
import { Button, ScreenWrapper, Card } from '../components/ui';
import { HeatMeter } from '../components/HeatMeter';
import { GuidanceCard } from '../components/GuidanceCard';
import { InterventionModal } from '../components/InterventionModal';
import type { HeatState, HeatBand } from '../firestore/schema';
import {
  loadContentBundle,
  getQuestion,
  getFlow,
  getNextStep,
  validateAnswer,
  type ContentBundle,
  type FlowDefType,
  type Question,
  DEFAULT_BUNDLE,
} from '../contentEngine';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

type SessionPhase = 'idle' | 'loading_content' | 'active' | 'paused';

const getHeatColors = (colors: any): Record<HeatState, string> => ({
  calm: colors.success,
  rising: colors.warning,
  high: colors.heatHigh,
  dangerous: colors.danger,
});

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function getHeatLabel(state: HeatState, t: (key: string) => string): string {
  switch (state) {
    case 'calm': return t('conflict.calm');
    case 'rising': return t('conflict.rising');
    case 'high': return t('conflict.high');
    case 'dangerous': return t('conflict.dangerous');
  }
}

function getBilingualText(
  obj: { he: string; en: string } | undefined,
  locale: string
): string {
  if (!obj) return '';
  return locale === 'he' ? obj.he : obj.en;
}

export default function ConflictSessionScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { colors, spacing, radius, shadows, typography } = useAppTheme();
  const sessionStore = useSessionStore();
  const user = useAuthStore((s) => s.user);
  const locale = useI18nStore((s) => s.locale);

  const [phase, setPhase] = useState<SessionPhase>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showEscalationWarning, setShowEscalationWarning] = useState(false);
  const [showGuidance, setShowGuidance] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const warningPulse = useRef(new Animated.Value(0)).current;

  const [bundle, setBundle] = useState<ContentBundle | null>(null);
  const [flow, setFlow] = useState<FlowDefType | null>(null);
  const [currentStepId, setCurrentStepId] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [stepAnswers, setStepAnswers] = useState<Record<string, string>>({});
  const [textDraft, setTextDraft] = useState('');
  const [scaleDraft, setScaleDraft] = useState(3);
  const [multiDraft, setMultiDraft] = useState<string[]>([]);
  const [flowCompleted, setFlowCompleted] = useState(false);
  const [stepsCompleted, setStepsCompleted] = useState(0);
  const [totalSteps, setTotalSteps] = useState(0);
  const [contentError, setContentError] = useState<string | null>(null);

  const heatSnapshot = useSessionStore((s) => s.heatSnapshot);
  const bandSnapshot = useSessionStore((s) => s.bandSnapshot);
  const pendingIntervention = useSessionStore((s) => s.pendingIntervention);
  const breakCount = useSessionStore((s) => s.breakCount);
  const guidance = useSessionStore((s) => s.guidance);
  const guidanceLoading = useSessionStore((s) => s.guidanceLoading);

  const [showIntervention, setShowIntervention] = useState(false);
  const [showSafetyNotice, setShowSafetyNotice] = useState(false);
  const [safetyShownThisSession, setSafetyShownThisSession] = useState(false);

  const heatColors = getHeatColors(colors);
  const heatColor = heatColors[heatSnapshot.heatState];
  const heatLabel = phase === 'active' || phase === 'paused'
    ? getHeatLabel(heatSnapshot.heatState, t)
    : '';

  useEffect(() => {
    if (phase === 'active') {
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'active') return;
    const interval = setInterval(() => {
      const simDb = 30 + Math.random() * 60;
      sessionStore.feedReading(simDb);
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  useEffect(() => {
    if (heatSnapshot.breakTriggered && phase === 'active') {
      setShowEscalationWarning(true);
    }
  }, [heatSnapshot.breakTriggered, phase]);

  useEffect(() => {
    if (pendingIntervention && phase === 'active' && !showIntervention) {
      setShowIntervention(true);
    }
  }, [pendingIntervention, phase]);

  useEffect(() => {
    if (
      heatSnapshot.heatState === 'dangerous' &&
      phase === 'active' &&
      !safetyShownThisSession
    ) {
      if (showEscalationWarning) {
        return;
      }
      setShowSafetyNotice(true);
      setSafetyShownThisSession(true);
    }
  }, [heatSnapshot.heatState, phase, safetyShownThisSession, showEscalationWarning]);

  useEffect(() => {
    if (
      !showEscalationWarning &&
      heatSnapshot.heatState === 'dangerous' &&
      phase === 'active' &&
      !safetyShownThisSession
    ) {
      setShowSafetyNotice(true);
      setSafetyShownThisSession(true);
    }
  }, [showEscalationWarning]);

  useEffect(() => {
    if (phase === 'idle') {
      setSafetyShownThisSession(false);
    }
  }, [phase]);

  useEffect(() => {
    if (showEscalationWarning) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(warningPulse, { toValue: 1, duration: 800, useNativeDriver: true }),
          Animated.timing(warningPulse, { toValue: 0, duration: 800, useNativeDriver: true }),
        ]),
      ).start();
    } else {
      warningPulse.setValue(0);
    }
  }, [showEscalationWarning]);

  useEffect(() => {
    if (!bundle || !flow || !currentStepId) return;
    if (currentStepId === 'end' || currentStepId === 'break_trigger') {
      setCurrentQuestion(null);
      return;
    }
    const step = flow.steps.find((s) => s.stepId === currentStepId);
    if (!step) {
      setCurrentQuestion(null);
      return;
    }
    const q = getQuestion(bundle, step.questionId);
    setCurrentQuestion(q);
  }, [bundle, flow, currentStepId]);

  const handleStart = useCallback(async () => {
    if (!user) return;
    setPhase('loading_content');
    setContentError(null);

    try {
      const result = await loadContentBundle();
      const b = result.bundle;
      setBundle(b);

      const defaultFlowId = b.appConfig.defaults.flowId;
      const f = getFlow(b, defaultFlowId);

      if (!f) {
        const fallbackFlow = DEFAULT_BUNDLE.flows.flows[0];
        setFlow(fallbackFlow);
        setCurrentStepId(fallbackFlow.startStepId);
        setTotalSteps(fallbackFlow.steps.length);
      } else {
        setFlow(f);
        setCurrentStepId(f.startStepId);
        setTotalSteps(f.steps.length);
      }

      setStepAnswers({});
      setTextDraft('');
      setScaleDraft(3);
      setMultiDraft([]);
      setFlowCompleted(false);
      setStepsCompleted(0);

      if (b.heatQuestions) {
        sessionStore.setHeatQuestionsConfig(b.heatQuestions);
      }

      const lang = (locale === 'he' ? 'he' : 'en') as 'he' | 'en';
      await sessionStore.startSession(lang);
      setPhase('active');
      setElapsedSeconds(0);
    } catch (err: any) {
      setContentError(err.message || 'Failed to load content');
      setPhase('idle');
    }
  }, [user, locale]);

  const handlePauseResume = useCallback(() => {
    if (phase === 'active') {
      setPhase('paused');
      sessionStore.togglePause();
    } else if (phase === 'paused') {
      setPhase('active');
      sessionStore.togglePause();
    }
  }, [phase]);

  const handleEnd = useCallback(async () => {
    setPhase('idle');
    setElapsedSeconds(0);
    try {
      const lang = (locale === 'he' ? 'he' : 'en') as 'he' | 'en';
      const endReport = await sessionStore.endSession(lang);
      if (endReport) {
        navigation.navigate('Report', { report: endReport });
      } else {
        navigation.goBack();
      }
    } catch {
      navigation.goBack();
    }
  }, [navigation, locale]);

  const handleGetGuidance = useCallback(async () => {
    if (!sessionStore.activeSession) return;
    const lang = (locale === 'he' ? 'he' : 'en') as 'he' | 'en';
    await sessionStore.requestGuidance('live_guidance', lang);
    setShowGuidance(true);
  }, [locale]);

  const handleTakeBreak = useCallback(() => {
    setShowEscalationWarning(false);
    sessionStore.incrementBreakCount();
    sessionStore.acknowledgeBreak();
    setPhase('paused');
    navigation.navigate('Break');
  }, [navigation]);

  const handleSubmitAnswer = useCallback(async (value: any) => {
    if (!flow || !currentStepId || !currentQuestion) return;

    const maxLen = bundle?.appConfig.limits.maxAnswerLength ?? 280;
    const validation = validateAnswer(currentQuestion, value, maxLen);
    if (!validation.valid) return;

    const stringValue = Array.isArray(value) ? value.join(',') : String(value);
    setStepAnswers((prev) => ({ ...prev, [currentStepId]: stringValue }));

    const answerType = currentQuestion.type === 'single' ? 'single'
      : currentQuestion.type === 'multi' ? 'multi'
      : currentQuestion.type === 'scale' ? 'scale'
      : 'text';

    await sessionStore.logStep({
      stepId: currentStepId,
      questionId: currentQuestion.questionId,
      answer: stringValue,
      type: answerType as any,
    });

    const nextId = getNextStep(flow, currentStepId, value);
    setStepsCompleted((prev) => prev + 1);

    if (!nextId || nextId === 'end') {
      setFlowCompleted(true);
      setCurrentStepId(null);
      setCurrentQuestion(null);
    } else if (nextId === 'break_trigger') {
      handleTakeBreak();
    } else {
      setCurrentStepId(nextId);
      setTextDraft('');
      setScaleDraft(3);
      setMultiDraft([]);
    }
  }, [flow, currentStepId, currentQuestion, bundle, handleTakeBreak]);

  const renderDynamicQuestion = () => {
    if (!currentQuestion || flowCompleted) return null;

    const questionText = getBilingualText(currentQuestion.text, locale);
    const helperText = currentQuestion.helperText
      ? getBilingualText(currentQuestion.helperText, locale)
      : undefined;

    return (
      <Card style={{ marginBottom: 12 }} variant="outlined">
        <Text style={[styles.stepCounter, { color: colors.textSecondary }]}>
          {t('guidedSteps.stepOf', { current: stepsCompleted + 1, total: totalSteps })}
        </Text>
        <Text style={[styles.stepQuestion, { color: colors.text }]}>
          {questionText}
        </Text>
        {helperText ? (
          <Text style={[styles.helperText, { color: colors.textTertiary }]}>
            {helperText}
          </Text>
        ) : null}

        {currentQuestion.type === 'single' && currentQuestion.choices && (
          <View style={styles.optionsContainer}>
            {currentQuestion.choices.map((choice) => (
              <TouchableOpacity
                key={choice.value}
                style={[
                  styles.optionChip,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderWidth: 1.5,
                    borderRadius: radius.md,
                  },
                ]}
                onPress={() => handleSubmitAnswer(choice.value)}
              >
                <Text style={[styles.optionText, { color: colors.text }]}>
                  {getBilingualText(choice.label, locale)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {currentQuestion.type === 'multi' && currentQuestion.choices && (
          <View>
            <View style={styles.optionsContainer}>
              {currentQuestion.choices.map((choice) => {
                const isSelected = multiDraft.includes(choice.value);
                return (
                  <TouchableOpacity
                    key={choice.value}
                    style={[
                      styles.optionChip,
                      {
                        backgroundColor: isSelected ? colors.primary + '15' : colors.surface,
                        borderColor: isSelected ? colors.primary : colors.border,
                        borderWidth: 1.5,
                        borderRadius: radius.md,
                      },
                    ]}
                    onPress={() => {
                      setMultiDraft((prev) =>
                        prev.includes(choice.value)
                          ? prev.filter((v) => v !== choice.value)
                          : [...prev, choice.value]
                      );
                    }}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        { color: isSelected ? colors.primary : colors.text },
                      ]}
                    >
                      {getBilingualText(choice.label, locale)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Button
              title={t('guidedSteps.submit')}
              onPress={() => handleSubmitAnswer(multiDraft)}
              variant="primary"
              size="sm"
              disabled={multiDraft.length === 0}
            />
          </View>
        )}

        {currentQuestion.type === 'text' && (
          <View style={styles.textInputContainer}>
            <TextInput
              style={[
                styles.textInput,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  color: colors.text,
                  textAlign: I18nManager.isRTL ? 'right' : 'left',
                },
              ]}
              placeholder={helperText || t('questions.typeYourResponse')}
              placeholderTextColor={colors.textTertiary}
              value={textDraft}
              onChangeText={setTextDraft}
              multiline
              maxLength={bundle?.appConfig.limits.maxAnswerLength ?? 280}
            />
            <Button
              title={t('guidedSteps.submit')}
              onPress={() => handleSubmitAnswer(textDraft.trim())}
              variant="primary"
              size="sm"
              disabled={!textDraft.trim()}
            />
          </View>
        )}

        {currentQuestion.type === 'scale' && (
          <View style={styles.scaleContainer}>
            <View style={styles.scaleLabels}>
              <Text style={[styles.scaleLabel, { color: colors.textSecondary }]}>
                {currentQuestion.validation?.scale?.min ?? 1}
              </Text>
              <Text style={[styles.scaleValue, { color: colors.primary }]}>
                {scaleDraft}
              </Text>
              <Text style={[styles.scaleLabel, { color: colors.textSecondary }]}>
                {currentQuestion.validation?.scale?.max ?? 5}
              </Text>
            </View>
            <View style={styles.sliderRow}>
              <Text style={[styles.scaleEndLabel, { color: colors.textTertiary }]}>
                {t('questions.low')}
              </Text>
              <View style={styles.sliderFlex}>
                <TouchableOpacity
                  style={[styles.sliderTrack, { backgroundColor: colors.surfaceAlt, borderRadius: radius.sm }]}
                  activeOpacity={0.9}
                >
                  <View
                    style={[
                      styles.sliderFill,
                      {
                        backgroundColor: colors.primary,
                        borderRadius: radius.sm,
                        width: `${((scaleDraft - (currentQuestion.validation?.scale?.min ?? 1)) /
                          ((currentQuestion.validation?.scale?.max ?? 5) - (currentQuestion.validation?.scale?.min ?? 1))) * 100}%`,
                      },
                    ]}
                  />
                </TouchableOpacity>
                <View style={styles.scaleButtonsRow}>
                  {Array.from(
                    { length: (currentQuestion.validation?.scale?.max ?? 5) - (currentQuestion.validation?.scale?.min ?? 1) + 1 },
                    (_, i) => (currentQuestion.validation?.scale?.min ?? 1) + i
                  ).map((val) => (
                    <TouchableOpacity
                      key={val}
                      style={[
                        styles.scaleButton,
                        {
                          backgroundColor: val === scaleDraft ? colors.primary : colors.surface,
                          borderColor: val === scaleDraft ? colors.primary : colors.border,
                          borderWidth: 1.5,
                          borderRadius: radius.sm,
                        },
                      ]}
                      onPress={() => setScaleDraft(val)}
                    >
                      <Text
                        style={[
                          styles.scaleButtonText,
                          { color: val === scaleDraft ? colors.onPrimary : colors.text },
                        ]}
                      >
                        {val}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <Text style={[styles.scaleEndLabel, { color: colors.textTertiary }]}>
                {t('questions.high')}
              </Text>
            </View>
            <Button
              title={t('guidedSteps.submit')}
              onPress={() => handleSubmitAnswer(scaleDraft)}
              variant="primary"
              size="sm"
            />
          </View>
        )}
      </Card>
    );
  };

  return (
    <ScreenWrapper padding>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          {t('conflict.sessionTitle')}
        </Text>
        {(phase === 'active' || phase === 'paused') && (
          <View style={[styles.activeBadge, { backgroundColor: colors.success + '20' }]}>
            <View style={[styles.activeDot, { backgroundColor: colors.success }]} />
            <Text style={[styles.activeText, { color: colors.success }]}>
              {t('conflict.active')}
            </Text>
          </View>
        )}
      </View>

      {phase === 'idle' ? (
        <View style={styles.idleContainer}>
          <View style={[styles.idleIconContainer, { backgroundColor: colors.primary + '15' }]}>
            <Ionicons name="mic-outline" size={72} color={colors.primary} />
          </View>
          <Text style={[styles.idleTitle, { color: colors.text }]}>
            {t('conflict.sessionTitle')}
          </Text>
          <Text style={[styles.idleDesc, { color: colors.textSecondary }]}>
            {t('home.startDescription')}
          </Text>
          <Text style={[styles.privacyNote, { color: colors.textTertiary }]}>
            {t('conflict.privacyNote')}
          </Text>
          {contentError && (
            <Text style={[styles.errorText, { color: colors.danger }]}>
              {contentError}
            </Text>
          )}
          <View style={styles.startButtonContainer}>
            <Button
              title={t('conflict.start')}
              onPress={handleStart}
              variant="primary"
              size="lg"
              fullWidth
              icon="play"
            />
          </View>
        </View>
      ) : phase === 'loading_content' ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            {t('contentEngine.loading')}
          </Text>
        </View>
      ) : (
        <ScrollView style={styles.activeContainer} showsVerticalScrollIndicator={false}>
          <HeatMeter
            currentDb={heatSnapshot.smoothedLevel}
            escalationLevel={heatLabel}
            levelColor={heatColor}
          />

          <View style={[styles.metricsRow, { marginBottom: 12 }]}>
            <View style={[styles.metricChip, { backgroundColor: colors.surface, ...shadows.light, borderRadius: radius.md }]}>
              <Ionicons name="timer-outline" size={16} color={colors.textSecondary} />
              <Text style={[styles.metricValue, { color: colors.text }]}>
                {formatTime(elapsedSeconds)}
              </Text>
            </View>
            <View style={[styles.metricChip, { backgroundColor: colors.surface, ...shadows.light, borderRadius: radius.md }]}>
              <Ionicons name="trending-up" size={16} color={colors.textSecondary} />
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                {t('history.peakDb')}
              </Text>
              <Text style={[styles.metricValue, { color: colors.text }]}>
                {Math.round(heatSnapshot.peakLevel)}
              </Text>
            </View>
            <View style={[styles.metricChip, { backgroundColor: colors.surface, ...shadows.light, borderRadius: radius.md }]}>
              <Ionicons name="pause-circle-outline" size={16} color={colors.textSecondary} />
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
                {t('conflict.breaks')}
              </Text>
              <Text style={[styles.metricValue, { color: colors.text }]}>
                {breakCount}
              </Text>
            </View>
          </View>

          {phase === 'paused' && (
            <View style={[styles.pausedBanner, { backgroundColor: colors.warningLight }]}>
              <Ionicons name="pause-circle" size={20} color={colors.warning} />
              <Text style={[styles.pausedText, { color: colors.warning }]}>
                {t('conflict.pause')}
              </Text>
            </View>
          )}

          {renderDynamicQuestion()}

          {flowCompleted && (
            <Card style={{ marginBottom: 12 }} variant="outlined">
              <View style={styles.completedBanner}>
                <Ionicons name="checkmark-circle" size={24} color={colors.success} />
                <Text style={[styles.completedText, { color: colors.text }]}>
                  {t('contentEngine.flowCompleted')}
                </Text>
              </View>
            </Card>
          )}

          <View style={styles.guidanceButtonContainer}>
            <Button
              title={guidanceLoading
                ? (locale === 'he' ? 'טוען הנחיה...' : 'Getting Guidance...')
                : (locale === 'he' ? 'קבל הנחיה מ-AI' : 'Get AI Guidance')
              }
              onPress={handleGetGuidance}
              variant="secondary"
              size="md"
              fullWidth
              icon="sparkles"
              loading={guidanceLoading}
            />
          </View>

          <View style={styles.controlsRow}>
            <View style={styles.controlButton}>
              <Button
                title={phase === 'active' ? t('conflict.pause') : t('conflict.resume')}
                onPress={handlePauseResume}
                variant="outline"
                size="md"
                fullWidth
                icon={phase === 'active' ? 'pause' : 'play'}
              />
            </View>
            <View style={styles.controlButton}>
              <Button
                title={t('conflict.end')}
                onPress={handleEnd}
                variant="danger"
                size="md"
                fullWidth
                icon="stop"
              />
            </View>
          </View>

          <View style={styles.breakButtonContainer}>
            <Button
              title={t('conflict.takeBreak')}
              onPress={handleTakeBreak}
              variant="ghost"
              size="sm"
              icon="leaf-outline"
            />
          </View>
        </ScrollView>
      )}

      {showGuidance && guidance && (
        <GuidanceCard
          guidance={guidance}
          onClose={() => {
            setShowGuidance(false);
            sessionStore.clearGuidance();
          }}
        />
      )}

      <Modal
        visible={showEscalationWarning}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEscalationWarning(false)}
      >
        <View style={styles.modalOverlay}>
          <Animated.View
            style={[
              styles.warningCard,
              {
                backgroundColor: colors.surface,
                borderRadius: radius.lg,
                ...shadows.heavy,
                transform: [
                  {
                    scale: warningPulse.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.02],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={[styles.warningIconCircle, { backgroundColor: colors.dangerLight }]}>
              <Ionicons name="warning" size={40} color={colors.danger} />
            </View>
            <Text style={[styles.warningTitle, { color: colors.danger }]}>
              {t('conflict.escalationWarning')}
            </Text>
            <View style={styles.warningActions}>
              <Button
                title={t('conflict.takeBreak')}
                onPress={handleTakeBreak}
                variant="primary"
                size="lg"
                fullWidth
                icon="leaf"
              />
              <View style={styles.warningActionSpacer} />
              <Button
                title={t('conflict.resume')}
                onPress={() => {
                  setShowEscalationWarning(false);
                  sessionStore.acknowledgeBreak();
                }}
                variant="ghost"
                size="md"
              />
            </View>
          </Animated.View>
        </View>
      </Modal>

      {pendingIntervention && (
        <InterventionModal
          visible={showIntervention}
          intervention={pendingIntervention}
          band={bandSnapshot.band}
          bundle={bundle}
          onClose={() => setShowIntervention(false)}
        />
      )}

      <Modal
        visible={showSafetyNotice}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSafetyNotice(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.warningCard,
              {
                backgroundColor: colors.surface,
                borderRadius: radius.lg,
                ...shadows.heavy,
                borderTopWidth: 4,
                borderTopColor: colors.danger,
              },
            ]}
          >
            <View style={[styles.warningIconCircle, { backgroundColor: colors.dangerLight }]}>
              <Ionicons name="heart" size={36} color={colors.danger} />
            </View>
            <Text style={[styles.warningTitle, { color: colors.danger }]}>
              {t('legal.safetyTitle')}
            </Text>
            <Text style={[styles.safetyMessage, { color: colors.textSecondary }]}>
              {t('legal.safetyMessage')}
            </Text>
            <View style={styles.warningActions}>
              <Button
                title={t('legal.safetyPause')}
                onPress={() => {
                  setShowSafetyNotice(false);
                  handleTakeBreak();
                }}
                variant="primary"
                size="lg"
                fullWidth
                icon="leaf"
                testID="button-safety-pause"
              />
              <View style={styles.warningActionSpacer} />
              <Button
                title={t('legal.safetyDismiss')}
                onPress={() => setShowSafetyNotice(false)}
                variant="ghost"
                size="md"
                testID="button-safety-dismiss"
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  activeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  idleContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  idleIconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  idleTitle: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },
  idleDesc: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 12,
  },
  privacyNote: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 32,
    fontStyle: 'italic',
  },
  errorText: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 16,
  },
  startButtonContainer: {
    width: '100%',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
  },
  activeContainer: {
    flex: 1,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    gap: 4,
  },
  metricLabel: {
    fontSize: 11,
  },
  metricValue: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  pausedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    marginBottom: 12,
    gap: 8,
  },
  pausedText: {
    fontSize: 14,
    fontWeight: '600',
  },
  stepCounter: {
    fontSize: 12,
    marginBottom: 4,
  },
  stepQuestion: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  helperText: {
    fontSize: 13,
    marginBottom: 12,
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  optionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  textInputContainer: {
    gap: 8,
  },
  textInput: {
    borderWidth: 1.5,
    padding: 12,
    minHeight: 60,
    textAlignVertical: 'top',
    fontSize: 14,
  },
  scaleContainer: {
    gap: 12,
  },
  scaleLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scaleLabel: {
    fontSize: 13,
  },
  scaleValue: {
    fontSize: 24,
    fontWeight: '700',
  },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sliderFlex: {
    flex: 1,
  },
  sliderTrack: {
    height: 4,
    marginBottom: 8,
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
  },
  scaleEndLabel: {
    fontSize: 11,
    width: 30,
    textAlign: 'center',
  },
  scaleButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  scaleButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    minWidth: 32,
  },
  scaleButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  completedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  completedText: {
    fontSize: 15,
    fontWeight: '600',
  },
  guidanceButtonContainer: {
    marginBottom: 12,
  },
  controlsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  controlButton: {
    flex: 1,
  },
  breakButtonContainer: {
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  warningCard: {
    width: '100%',
    padding: 28,
    alignItems: 'center',
  },
  warningIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  warningTitle: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 20,
  },
  safetyMessage: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  warningActions: {
    width: '100%',
    gap: 8,
  },
  warningActionSpacer: {
    height: 4,
  },
});
