import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme';
import { useTranslation } from '../i18n';
import type { GuidanceOutput } from '../api';
import { Card } from './ui';

type Props = {
  guidance: GuidanceOutput;
  onClose: () => void;
};

export function GuidanceCard({ guidance, onClose }: Props) {
  const { colors, spacing, radius, shadows, typography } = useAppTheme();
  const { t } = useTranslation();
  const isRtl = guidance.language === 'he';

  return (
    <View style={styles.overlay}>
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.surface,
            borderRadius: radius.lg,
            ...shadows.heavy,
          },
        ]}
      >
        <View style={[styles.header, isRtl && styles.rtlRow]}>
          <View style={[styles.titleRow, isRtl && styles.rtlRow]}>
            <Ionicons name="sparkles" size={20} color={colors.primary} />
            <Text
              style={[
                styles.title,
                { color: colors.text },
                isRtl && styles.rtlText,
              ]}
            >
              {guidance.title}
            </Text>
          </View>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {guidance.risk_flag === 'high' && (
          <View
            style={[
              styles.riskBanner,
              { backgroundColor: colors.danger + '15', borderRadius: radius.md },
            ]}
          >
            <Ionicons name="alert-circle" size={18} color={colors.danger} />
            <Text style={[styles.riskText, { color: colors.danger }, isRtl && styles.rtlText]}>
              {guidance.language === 'he'
                ? 'מצב רגיש - שקלו לפנות לעזרה מקצועית'
                : 'High risk detected - consider seeking professional help'}
            </Text>
          </View>
        )}

        <ScrollView
          style={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text
            style={[
              styles.summary,
              { color: colors.textSecondary },
              isRtl && styles.rtlText,
            ]}
          >
            {guidance.situation_summary}
          </Text>

          <Text style={[styles.sectionTitle, { color: colors.text }, isRtl && styles.rtlText]}>
            {guidance.language === 'he' ? 'מה לעשות עכשיו' : 'What to Do Now'}
          </Text>
          {guidance.what_to_do_now.map((item, i) => (
            <View
              key={i}
              style={[styles.stepRow, isRtl && styles.rtlRow]}
            >
              <View
                style={[
                  styles.stepNumber,
                  { backgroundColor: colors.primary + '15' },
                ]}
              >
                <Text style={[styles.stepNumberText, { color: colors.primary }]}>
                  {i + 1}
                </Text>
              </View>
              <View style={styles.stepContent}>
                <Text
                  style={[
                    styles.stepText,
                    { color: colors.text },
                    isRtl && styles.rtlText,
                  ]}
                >
                  {item.step}
                </Text>
                <Text
                  style={[
                    styles.stepReason,
                    { color: colors.textTertiary },
                    isRtl && styles.rtlText,
                  ]}
                >
                  {item.reason}
                </Text>
              </View>
            </View>
          ))}

          <Text style={[styles.sectionTitle, { color: colors.text }, isRtl && styles.rtlText]}>
            {guidance.language === 'he' ? 'תסריט מיקרו' : 'Micro Script'}
          </Text>
          <View
            style={[
              styles.scriptBox,
              {
                backgroundColor: colors.primary + '08',
                borderColor: colors.primary + '20',
                borderRadius: radius.md,
              },
            ]}
          >
            <Text
              style={[
                styles.scriptText,
                { color: colors.text },
                isRtl && styles.rtlText,
              ]}
            >
              "{guidance.micro_script}"
            </Text>
          </View>

          <Text style={[styles.sectionTitle, { color: colors.text }, isRtl && styles.rtlText]}>
            {guidance.language === 'he' ? 'הצעה לתיקון' : 'Repair Suggestion'}
          </Text>
          <View
            style={[
              styles.repairBox,
              {
                backgroundColor: colors.success + '08',
                borderColor: colors.success + '20',
                borderRadius: radius.md,
              },
            ]}
          >
            <Ionicons
              name="heart-outline"
              size={16}
              color={colors.success}
              style={{ marginBottom: 4 }}
            />
            <Text
              style={[
                styles.repairText,
                { color: colors.text },
                isRtl && styles.rtlText,
              ]}
            >
              {guidance.repair_suggestion}
            </Text>
          </View>

          {guidance.questions_to_ask_next.length > 0 && (
            <>
              <Text style={[styles.sectionTitle, { color: colors.text }, isRtl && styles.rtlText]}>
                {guidance.language === 'he' ? 'שאלות לדיון' : 'Questions to Discuss'}
              </Text>
              {guidance.questions_to_ask_next.map((q, i) => (
                <View key={i} style={[styles.questionRow, isRtl && styles.rtlRow]}>
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={16}
                    color={colors.primary}
                  />
                  <Text
                    style={[
                      styles.questionText,
                      { color: colors.textSecondary },
                      isRtl && styles.rtlText,
                    ]}
                  >
                    {q}
                  </Text>
                </View>
              ))}
            </>
          )}

          <View style={{ height: 16 }} />
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 16,
    zIndex: 100,
  },
  container: {
    maxHeight: '85%',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  rtlRow: {
    flexDirection: 'row-reverse',
  },
  rtlText: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
  },
  riskBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    marginBottom: 12,
  },
  riskText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  scrollContent: {
    flexGrow: 0,
  },
  summary: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 4,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  stepNumberText: {
    fontSize: 13,
    fontWeight: '700',
  },
  stepContent: {
    flex: 1,
  },
  stepText: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  stepReason: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 2,
  },
  scriptBox: {
    padding: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  scriptText: {
    fontSize: 14,
    fontStyle: 'italic',
    lineHeight: 22,
  },
  repairBox: {
    padding: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  repairText: {
    fontSize: 14,
    lineHeight: 22,
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 8,
  },
  questionText: {
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
});
