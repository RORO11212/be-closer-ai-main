import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { useAppTheme } from '../theme';
import { useTranslation } from '../i18n';
import { useSubscriptionStore } from '../stores/subscriptionStore';
import { Button, ScreenWrapper, Card, Badge } from '../components/ui';
import type { GuidanceOutput } from '../api';

type Props = {
  navigation: NativeStackNavigationProp<any>;
  route: RouteProp<any>;
};

export default function ReportScreen({ navigation, route }: Props) {
  const { colors, spacing, typography, radius } = useAppTheme();
  const { t } = useTranslation();
  const checkEntitlement = useSubscriptionStore((s) => s.checkEntitlement);
  const isPremium = useSubscriptionStore((s) => s.isPremium);

  const report = (route.params as any)?.report ?? {};
  const hasFullAccess = checkEntitlement('full_report');

  const isGuidanceReport = !!report.situation_summary;

  if (isGuidanceReport) {
    const guidance = report as GuidanceOutput;
    const isRtl = guidance.language === 'he';

    return (
      <ScreenWrapper scroll>
        <View style={[styles.header, { marginBottom: spacing.lg }]}>
          <Ionicons name="sparkles" size={40} color={colors.primary} />
          <Text style={[typography.h2, { color: colors.text, marginTop: spacing.sm }, isRtl && styles.rtlText]}>
            {guidance.title}
          </Text>
        </View>

        {guidance.risk_flag === 'high' && (
          <Card
            variant="outlined"
            style={{
              marginBottom: spacing.md,
              borderColor: colors.danger,
            }}
          >
            <View style={styles.warningRow}>
              <Ionicons name="alert-circle" size={24} color={colors.danger} />
              <Text
                style={[
                  typography.body,
                  { color: colors.danger, flex: 1, marginLeft: spacing.sm },
                  isRtl && styles.rtlText,
                ]}
              >
                {guidance.language === 'he'
                  ? 'מצב רגיש - שקלו לפנות לעזרה מקצועית'
                  : 'High risk detected - consider seeking professional help'}
              </Text>
            </View>
          </Card>
        )}

        <Card style={{ marginBottom: spacing.md }}>
          <View style={styles.sectionHeader}>
            <Ionicons name="document-text" size={20} color={colors.primary} />
            <Text style={[typography.h3, { color: colors.text, marginLeft: spacing.sm }]}>
              {guidance.language === 'he' ? 'סיכום מצב' : 'Situation Summary'}
            </Text>
          </View>
          <Text style={[typography.body, { color: colors.textSecondary, lineHeight: 24 }, isRtl && styles.rtlText]}>
            {guidance.situation_summary}
          </Text>
        </Card>

        <Card style={{ marginBottom: spacing.md }}>
          <View style={styles.sectionHeader}>
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            <Text style={[typography.h3, { color: colors.text, marginLeft: spacing.sm }]}>
              {guidance.language === 'he' ? 'מה לעשות עכשיו' : 'What to Do Now'}
            </Text>
          </View>
          {guidance.what_to_do_now.map((item, idx) => (
            <View key={idx} style={[styles.tipRow, { gap: spacing.sm, marginBottom: spacing.sm }]}>
              <View style={[styles.tipBullet, { backgroundColor: colors.success }]}>
                <Text style={styles.tipNumber}>{idx + 1}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[typography.body, { color: colors.text, fontWeight: '600' }, isRtl && styles.rtlText]}>
                  {item.step}
                </Text>
                <Text style={[{ fontSize: 13, color: colors.textTertiary, marginTop: 2 }, isRtl && styles.rtlText]}>
                  {item.reason}
                </Text>
              </View>
            </View>
          ))}
        </Card>

        <Card style={{ marginBottom: spacing.md }}>
          <View style={styles.sectionHeader}>
            <Ionicons name="chatbubble-ellipses" size={20} color={colors.primary} />
            <Text style={[typography.h3, { color: colors.text, marginLeft: spacing.sm }]}>
              {guidance.language === 'he' ? 'תסריט מיקרו' : 'Micro Script'}
            </Text>
          </View>
          <Text style={[typography.body, { color: colors.text, fontStyle: 'italic', lineHeight: 24 }, isRtl && styles.rtlText]}>
            "{guidance.micro_script}"
          </Text>
        </Card>

        <Card style={{ marginBottom: spacing.md }}>
          <View style={styles.sectionHeader}>
            <Ionicons name="heart" size={20} color={colors.danger} />
            <Text style={[typography.h3, { color: colors.text, marginLeft: spacing.sm }]}>
              {guidance.language === 'he' ? 'הצעה לתיקון' : 'Repair Suggestion'}
            </Text>
          </View>
          <Text style={[typography.body, { color: colors.textSecondary, lineHeight: 24 }, isRtl && styles.rtlText]}>
            {guidance.repair_suggestion}
          </Text>
        </Card>

        {guidance.questions_to_ask_next.length > 0 && (
          <Card style={{ marginBottom: spacing.md }}>
            <View style={styles.sectionHeader}>
              <Ionicons name="help-circle" size={20} color={colors.secondary} />
              <Text style={[typography.h3, { color: colors.text, marginLeft: spacing.sm }]}>
                {guidance.language === 'he' ? 'שאלות לדיון' : 'Questions to Discuss'}
              </Text>
            </View>
            {guidance.questions_to_ask_next.map((q, idx) => (
              <View key={idx} style={[styles.listItem, { gap: spacing.sm }]}>
                <View style={[styles.bullet, { backgroundColor: colors.secondary }]} />
                <Text style={[typography.body, { color: colors.textSecondary, flex: 1 }, isRtl && styles.rtlText]}>
                  {q}
                </Text>
              </View>
            ))}
          </Card>
        )}

        <View style={{ gap: spacing.sm, marginTop: spacing.md, marginBottom: spacing.xl }}>
          <Button
            title={t('report.done')}
            onPress={() => navigation.popToTop()}
            variant="primary"
            fullWidth
            icon="checkmark-circle"
          />
        </View>
      </ScreenWrapper>
    );
  }

  const tips: string[] = report.actionableTips || report.actionItems || [];
  const emotionalPatterns: string[] = report.emotionalPatterns || [];
  const exercises: string[] = report.exercises || report.communicationExercises || [];
  const hasSafetyWarning = report.safetyWarning || report.hasSafetyWarning;

  const renderLockedOverlay = () => (
    <View style={[styles.lockedOverlay, { backgroundColor: colors.overlay, borderRadius: radius.lg }]}>
      <Ionicons name="lock-closed" size={32} color="#FFFFFF" />
      <Text style={[styles.lockedText, { marginTop: spacing.sm }]}>
        {t('report.premiumRequired')}
      </Text>
      <Button
        title={t('profile.upgradeTitle')}
        onPress={() => navigation.navigate('Main', { screen: 'SettingsTab' })}
        variant="secondary"
        size="sm"
      />
    </View>
  );

  return (
    <ScreenWrapper scroll>
      <View style={[styles.header, { marginBottom: spacing.lg }]}>
        <Ionicons name="analytics" size={40} color={colors.primary} />
        <Text style={[typography.h2, { color: colors.text, marginTop: spacing.sm }]}>
          {t('report.title')}
        </Text>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {t('report.subtitle')}
        </Text>
      </View>

      {hasSafetyWarning && (
        <Card
          variant="outlined"
          style={{
            marginBottom: spacing.md,
            borderColor: colors.danger,
          }}
        >
          <View style={styles.warningRow}>
            <Ionicons name="warning" size={24} color={colors.danger} />
            <Text
              style={[
                typography.body,
                { color: colors.danger, flex: 1, marginLeft: spacing.sm },
              ]}
            >
              {t('report.safetyWarning')}
            </Text>
          </View>
        </Card>
      )}

      <Card style={{ marginBottom: spacing.md }}>
        <View style={styles.sectionHeader}>
          <Ionicons name="document-text" size={20} color={colors.primary} />
          <Text style={[typography.h3, { color: colors.text, marginLeft: spacing.sm }]}>
            {t('report.analysis')}
          </Text>
        </View>
        <Text style={[typography.body, { color: colors.textSecondary, lineHeight: 24 }]}>
          {report.aiAnalysis || report.analysis || t('common.loading')}
        </Text>
      </Card>

      <View style={{ position: 'relative' }}>
        <Card style={{ marginBottom: spacing.md, opacity: hasFullAccess ? 1 : 0.3 }}>
          <View style={styles.sectionHeader}>
            <Ionicons name="heart" size={20} color={colors.danger} />
            <Text style={[typography.h3, { color: colors.text, marginLeft: spacing.sm }]}>
              {t('report.emotionalPatterns')}
            </Text>
          </View>
          {emotionalPatterns.length > 0 ? (
            emotionalPatterns.map((pattern, idx) => (
              <View key={idx} style={[styles.listItem, { gap: spacing.sm }]}>
                <View style={[styles.bullet, { backgroundColor: colors.primary }]} />
                <Text style={[typography.body, { color: colors.textSecondary, flex: 1 }]}>
                  {pattern}
                </Text>
              </View>
            ))
          ) : (
            <Text style={[typography.caption, { color: colors.textTertiary }]}>
              {t('common.loading')}
            </Text>
          )}
        </Card>
        {!hasFullAccess && renderLockedOverlay()}
      </View>

      <Card style={{ marginBottom: spacing.md }}>
        <View style={styles.sectionHeader}>
          <Ionicons name="checkmark-circle" size={20} color={colors.success} />
          <Text style={[typography.h3, { color: colors.text, marginLeft: spacing.sm }]}>
            {t('report.actionItems')}
          </Text>
        </View>
        {tips.length > 0 ? (
          tips.map((tip, idx) => (
            <View key={idx} style={[styles.tipRow, { gap: spacing.sm, marginBottom: spacing.sm }]}>
              <View style={[styles.tipBullet, { backgroundColor: colors.success }]}>
                <Text style={styles.tipNumber}>{idx + 1}</Text>
              </View>
              <Text style={[typography.body, { color: colors.textSecondary, flex: 1 }]}>
                {tip}
              </Text>
            </View>
          ))
        ) : (
          <Text style={[typography.caption, { color: colors.textTertiary }]}>
            {t('common.loading')}
          </Text>
        )}
      </Card>

      <View style={{ position: 'relative' }}>
        <Card style={{ marginBottom: spacing.md, opacity: hasFullAccess ? 1 : 0.3 }}>
          <View style={styles.sectionHeader}>
            <Ionicons name="chatbubbles" size={20} color={colors.secondary} />
            <Text style={[typography.h3, { color: colors.text, marginLeft: spacing.sm }]}>
              {t('report.exercises')}
            </Text>
          </View>
          {exercises.length > 0 ? (
            exercises.map((exercise, idx) => (
              <View key={idx} style={[styles.listItem, { gap: spacing.sm }]}>
                <View style={[styles.bullet, { backgroundColor: colors.secondary }]} />
                <Text style={[typography.body, { color: colors.textSecondary, flex: 1 }]}>
                  {exercise}
                </Text>
              </View>
            ))
          ) : (
            <Text style={[typography.caption, { color: colors.textTertiary }]}>
              {t('common.loading')}
            </Text>
          )}
        </Card>
        {!hasFullAccess && renderLockedOverlay()}
      </View>

      <View style={{ gap: spacing.sm, marginTop: spacing.md, marginBottom: spacing.xl }}>
        <Button
          title={t('report.done')}
          onPress={() => navigation.popToTop()}
          variant="primary"
          fullWidth
          icon="checkmark-circle"
        />
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    paddingTop: 8,
  },
  rtlText: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  bullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 7,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  tipBullet: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tipNumber: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  lockedOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  lockedText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});
