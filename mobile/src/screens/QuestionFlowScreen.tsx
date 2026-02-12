import { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { useAppTheme } from '../theme';
import { useTranslation } from '../i18n';
import { useSessionStore } from '../stores/sessionStore';
import { createFlowRunner } from '../engine/flowEngine';
import { Button, Input, ScreenWrapper, ProgressBar, Card } from '../components/ui';
import type { FlowRunner } from '../engine/flowEngine';

type Props = {
  navigation: NativeStackNavigationProp<any>;
  route: RouteProp<any>;
};

export default function QuestionFlowScreen({ navigation, route }: Props) {
  const { colors, spacing, radius, typography } = useAppTheme();
  const { t } = useTranslation();
  const { setAnswer, answers } = useSessionStore();

  const flowId = (route.params as any)?.flowId ?? 'standard_conflict';

  const runner = useMemo<FlowRunner>(() => createFlowRunner(flowId), [flowId]);

  const [stepIndex, setStepIndex] = useState(0);
  const [currentAnswer, setCurrentAnswer] = useState('');

  const question = runner.getCurrentQuestion();
  const progress = runner.getProgress();

  const handleNext = () => {
    if (!question) return;

    const answer = currentAnswer || '';
    setAnswer(question.id, answer);

    const action = runner.submitAnswer(answer);

    if (action === 'suggest_break') {
      navigation.navigate('Break');
      return;
    }

    if (action === 'complete') {
      const summary = runner.getSummary();
      navigation.navigate('SessionSummary', {
        answers: summary.answers,
        questionTexts: summary.questionTexts,
        flowId: summary.flowId,
      });
      return;
    }

    setCurrentAnswer('');
    setStepIndex((prev) => prev + 1);
  };

  const handleBack = () => {
    if (stepIndex <= 0) return;
    runner.goBack();
    const prevQuestion = runner.getCurrentQuestion();
    if (prevQuestion) {
      const prevAnswer = answers[prevQuestion.id] || '';
      setCurrentAnswer(prevAnswer);
    }
    setStepIndex((prev) => prev - 1);
  };

  const renderTextInput = () => (
    <Input
      placeholder={t('questions.typeYourResponse')}
      value={currentAnswer}
      onChangeText={setCurrentAnswer}
      multiline
    />
  );

  const renderScale = () => {
    const min = question?.min ?? 1;
    const max = question?.max ?? 10;
    const nums = Array.from({ length: max - min + 1 }, (_, i) => min + i);

    return (
      <View>
        <View style={styles.scaleRow}>
          {nums.map((num) => {
            const isSelected = currentAnswer === String(num);
            return (
              <TouchableOpacity
                key={num}
                style={[
                  styles.scaleButton,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.surfaceAlt,
                    borderRadius: radius.sm,
                  },
                ]}
                onPress={() => setCurrentAnswer(String(num))}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.scaleText,
                    { color: isSelected ? colors.onPrimary : colors.text },
                  ]}
                >
                  {num}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <View style={styles.scaleLabels}>
          <Text style={[styles.scaleLabelText, { color: colors.textTertiary }]}>
            {t('questions.low')}
          </Text>
          <Text style={[styles.scaleLabelText, { color: colors.textTertiary }]}>
            {t('questions.high')}
          </Text>
        </View>
      </View>
    );
  };

  const renderYesNo = () => (
    <View style={styles.yesNoRow}>
      {[
        { label: t('common.yes'), value: 'yes' },
        { label: t('common.no'), value: 'no' },
      ].map((opt) => {
        const isSelected = currentAnswer === opt.value;
        return (
          <TouchableOpacity
            key={opt.value}
            style={[
              styles.yesNoButton,
              {
                backgroundColor: isSelected ? colors.primary : colors.surfaceAlt,
                borderRadius: radius.md,
              },
            ]}
            onPress={() => setCurrentAnswer(opt.value)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={opt.value === 'yes' ? 'checkmark-circle' : 'close-circle'}
              size={28}
              color={isSelected ? colors.onPrimary : colors.textSecondary}
            />
            <Text
              style={[
                styles.yesNoText,
                { color: isSelected ? colors.onPrimary : colors.text },
              ]}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  const renderSingleSelect = () => (
    <View style={styles.optionsList}>
      {(question?.options ?? []).map((option, idx) => {
        const isSelected = currentAnswer === option;
        return (
          <TouchableOpacity
            key={idx}
            style={[
              styles.optionButton,
              {
                backgroundColor: isSelected ? colors.primary : colors.surfaceAlt,
                borderRadius: radius.md,
                borderColor: isSelected ? colors.primary : colors.border,
              },
            ]}
            onPress={() => setCurrentAnswer(option)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.optionText,
                { color: isSelected ? colors.onPrimary : colors.text },
              ]}
            >
              {option}
            </Text>
            {isSelected && (
              <Ionicons name="checkmark" size={20} color={colors.onPrimary} />
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );

  const renderInput = () => {
    if (!question) return null;
    switch (question.type) {
      case 'text':
        return renderTextInput();
      case 'scale':
        return renderScale();
      case 'yesno':
        return renderYesNo();
      case 'single_select':
        return renderSingleSelect();
      default:
        return renderTextInput();
    }
  };

  if (!question) {
    return (
      <ScreenWrapper>
        <View style={styles.center}>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {t('common.loading')}
          </Text>
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper>
      <View style={[styles.progressContainer, { marginBottom: spacing.lg }]}>
        <ProgressBar progress={progress.percentage / 100} />
        <Text
          style={[
            styles.progressText,
            { color: colors.textTertiary, marginTop: spacing.xs },
          ]}
        >
          {t('questions.questionOf')
            .replace('{{current}}', String(progress.current))
            .replace('{{total}}', String(progress.total))}
        </Text>
      </View>

      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={styles.scrollInner}
        showsVerticalScrollIndicator={false}
      >
        <Card style={{ marginBottom: spacing.lg }}>
          <Text style={[typography.h3, { color: colors.text, marginBottom: spacing.lg }]}>
            {question.text}
          </Text>
          {renderInput()}
        </Card>
      </ScrollView>

      <View style={[styles.navRow, { gap: spacing.sm }]}>
        {stepIndex > 0 && (
          <Button
            title={t('common.back')}
            onPress={handleBack}
            variant="outline"
            icon="arrow-back"
          />
        )}
        <View style={styles.navSpacer} />
        <Button
          title={
            progress.current >= progress.total
              ? t('questions.finish')
              : t('questions.next')
          }
          onPress={handleNext}
          variant="primary"
          icon="arrow-forward"
          disabled={question.required && !currentAnswer.trim()}
        />
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  progressContainer: {
    paddingTop: 8,
  },
  progressText: {
    fontSize: 12,
    textAlign: 'center',
  },
  scrollContent: {
    flex: 1,
  },
  scrollInner: {
    flexGrow: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scaleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  scaleButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scaleText: {
    fontSize: 16,
    fontWeight: '600',
  },
  scaleLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  scaleLabelText: {
    fontSize: 12,
  },
  yesNoRow: {
    flexDirection: 'row',
    gap: 12,
  },
  yesNoButton: {
    flex: 1,
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  yesNoText: {
    fontSize: 18,
    fontWeight: '600',
  },
  optionsList: {
    gap: 8,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
  },
  optionText: {
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  navSpacer: {
    flex: 1,
  },
});
