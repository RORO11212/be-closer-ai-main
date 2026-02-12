import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  I18nManager,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Timestamp } from 'firebase/firestore';
import { useTranslation } from '../i18n';
import { useAppTheme } from '../theme';
import { useI18nStore } from '../stores/i18nStore';
import { useSessionStore } from '../stores/sessionStore';
import type { HeatBand, AnswerType, InterventionEntry } from '../firestore/schema';
import type { Question, HeatInterventionRef, ContentBundle } from '../contentEngine';

interface Props {
  visible: boolean;
  intervention: HeatInterventionRef;
  band: HeatBand;
  bundle: ContentBundle | null;
  onClose: () => void;
}

function getBilingualText(obj: { he: string; en: string } | undefined, locale: string): string {
  if (!obj) return '';
  return locale === 'he' ? obj.he : obj.en;
}

const getBandColors = (colors: any): Record<HeatBand, string> => ({
  low: colors.heatLow,
  mid: colors.heatMid,
  high: colors.heatDanger,
});

const BAND_ICONS: Record<HeatBand, string> = {
  low: 'leaf-outline',
  mid: 'alert-circle-outline',
  high: 'warning-outline',
};

export function InterventionModal({ visible, intervention, band, bundle, onClose }: Props) {
  const { t } = useTranslation();
  const { colors, spacing, radius, typography } = useAppTheme();
  const locale = useI18nStore((s) => s.locale);
  const { recordInterventionAnswer, dismissIntervention } = useSessionStore();

  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [textAnswer, setTextAnswer] = useState('');

  const question: Question | null = bundle
    ? (bundle.questionBank.questions.find((q) => q.questionId === intervention.questionId) ?? null)
    : null;

  const isHighBand = band === 'high';
  const questionText = question ? getBilingualText(question.text, locale) : '';
  const helperText = question ? getBilingualText(question.helperText, locale) : '';
  const bandColors = getBandColors(colors);
  const bandColor = bandColors[band];

  const canSubmit = (): boolean => {
    if (!question) return false;
    if (question.type === 'single') return selectedChoice !== null;
    if (question.type === 'text') return textAnswer.trim().length > 0;
    return true;
  };

  const handleSubmit = () => {
    if (!question || !canSubmit()) return;

    let answerValue: any = '';
    let answerType: AnswerType = 'text';

    if (question.type === 'single') {
      answerValue = selectedChoice;
      answerType = 'single';
    } else if (question.type === 'text') {
      answerValue = textAnswer.trim();
      answerType = 'text';
    }

    const entry: InterventionEntry = {
      ts: Timestamp.now(),
      band,
      interventionId: intervention.id,
      questionId: intervention.questionId,
      answerType,
      answerValue,
    };

    recordInterventionAnswer(entry);
    setSelectedChoice(null);
    setTextAnswer('');
    onClose();
  };

  const handleDismiss = () => {
    if (isHighBand) return;
    dismissIntervention();
    setSelectedChoice(null);
    setTextAnswer('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={isHighBand ? undefined : handleDismiss}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.container,
            {
              backgroundColor: colors.background,
              borderRadius: radius.lg,
              borderTopColor: bandColor,
              borderTopWidth: 4,
            },
          ]}
        >
          <ScrollView
            contentContainerStyle={{ padding: spacing.lg }}
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.headerRow, { marginBottom: spacing.md }]}>
              <View style={[styles.bandBadge, { backgroundColor: bandColor + '20' }]}>
                <Ionicons
                  name={BAND_ICONS[band] as any}
                  size={18}
                  color={bandColor}
                />
                <Text
                  style={[
                    styles.bandLabel,
                    { color: bandColor, ...typography.caption, fontWeight: '600' },
                  ]}
                >
                  {t(`intervention.band_${band}`)}
                </Text>
              </View>
              {!isHighBand && (
                <TouchableOpacity onPress={handleDismiss} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                  <Ionicons name="close" size={24} color={colors.textSecondary} />
                </TouchableOpacity>
              )}
            </View>

            <Text
              style={[
                styles.questionText,
                {
                  color: colors.text,
                  ...typography.h3,
                  textAlign: I18nManager.isRTL ? 'right' : 'left',
                  marginBottom: spacing.sm,
                },
              ]}
            >
              {questionText}
            </Text>

            {helperText ? (
              <Text
                style={[
                  styles.helperText,
                  {
                    color: colors.textSecondary,
                    ...typography.body,
                    textAlign: I18nManager.isRTL ? 'right' : 'left',
                    marginBottom: spacing.lg,
                  },
                ]}
              >
                {helperText}
              </Text>
            ) : null}

            {question?.type === 'single' && question.choices && (
              <View style={{ gap: spacing.sm }}>
                {question.choices.map((choice) => {
                  const isSelected = selectedChoice === choice.value;
                  return (
                    <TouchableOpacity
                      key={choice.value}
                      onPress={() => setSelectedChoice(choice.value)}
                      style={[
                        styles.choiceButton,
                        {
                          borderColor: isSelected ? bandColor : colors.border,
                          backgroundColor: isSelected ? bandColor + '15' : colors.surface,
                          borderRadius: radius.md,
                          padding: spacing.md,
                        },
                      ]}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.radioOuter, { borderColor: isSelected ? bandColor : colors.border }]}>
                        {isSelected && (
                          <View style={[styles.radioInner, { backgroundColor: bandColor }]} />
                        )}
                      </View>
                      <Text
                        style={[
                          styles.choiceLabel,
                          {
                            color: isSelected ? colors.text : colors.textSecondary,
                            ...typography.body,
                            fontWeight: isSelected ? '600' : '400',
                          },
                        ]}
                      >
                        {getBilingualText(choice.label, locale)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {question?.type === 'text' && (
              <TextInput
                style={[
                  styles.textInput,
                  {
                    borderColor: colors.border,
                    color: colors.text,
                    backgroundColor: colors.surface,
                    borderRadius: radius.md,
                    padding: spacing.md,
                    ...typography.body,
                    textAlign: I18nManager.isRTL ? 'right' : 'left',
                    minHeight: 80,
                  },
                ]}
                value={textAnswer}
                onChangeText={setTextAnswer}
                multiline
                maxLength={question.validation?.maxLength ?? 140}
                placeholder={t('intervention.typeAnswer')}
                placeholderTextColor={colors.textSecondary}
              />
            )}

            <View style={[styles.footer, { marginTop: spacing.lg, gap: spacing.sm }]}>
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={!canSubmit()}
                style={[
                  styles.submitButton,
                  {
                    backgroundColor: canSubmit() ? bandColor : colors.border,
                    borderRadius: radius.md,
                    padding: spacing.md,
                  },
                ]}
                activeOpacity={0.8}
              >
                <Text style={[styles.submitText, { ...typography.body, fontWeight: '600' }]}>
                  {t('intervention.submit')}
                </Text>
              </TouchableOpacity>

              {isHighBand && (
                <Text
                  style={[
                    styles.requiredNote,
                    { color: bandColor, ...typography.caption, textAlign: 'center' },
                  ]}
                >
                  {t('intervention.requiredHighBand')}
                </Text>
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 24,
  },
  container: {
    width: '100%',
    maxHeight: '80%',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  bandLabel: {
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  questionText: {},
  helperText: {},
  choiceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    gap: 12,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  choiceLabel: {},
  textInput: {
    borderWidth: 1,
    textAlignVertical: 'top',
  },
  footer: {},
  submitButton: {
    alignItems: 'center',
  },
  submitText: {
    color: '#FFFFFF',
  },
  requiredNote: {
    marginTop: 4,
  },
});
