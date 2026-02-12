import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { useAppTheme } from '../theme';
import { useTranslation } from '../i18n';
import { useAuthStore } from '../stores/authStore';
import { getSession, getReportBySession, updateSessionSetup } from '../firestore/helpers';
import type { SessionDoc, SessionSetup, HeatState } from '../firestore/schema';
import { ScreenWrapper, Card, Badge, Button } from '../components/ui';
import { loadContentBundle } from '../contentEngine/loader';
import { DEFAULT_SESSION_SETUP } from '../contentEngine/defaults';
import type { SessionSetupConfig, SessionSetupOption } from '../contentEngine/schemas';

type Props = {
  navigation: NativeStackNavigationProp<any>;
  route: RouteProp<{ SessionDetail: { sessionId: string } }, 'SessionDetail'>;
};

const getHeatColors = (colors: any): Record<HeatState, string> => ({
  calm: colors.success,
  rising: colors.warning,
  high: colors.heatHigh,
  dangerous: colors.danger,
});

export default function SessionDetailScreen({ navigation, route }: Props) {
  const { sessionId } = route.params;
  const { colors, spacing, typography, radius, shadows } = useAppTheme();
  const { t, locale } = useTranslation();
  const user = useAuthStore((s) => s.user);

  const [session, setSession] = useState<SessionDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [setupConfig, setSetupConfig] = useState<SessionSetupConfig>(DEFAULT_SESSION_SETUP);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editSelections, setEditSelections] = useState<Record<string, string[]>>({});
  const [editSaving, setEditSaving] = useState(false);

  useEffect(() => {
    loadSession();
    loadContentBundle()
      .then(({ bundle }) => { if (bundle.sessionSetup) setSetupConfig(bundle.sessionSetup); })
      .catch(() => {});
  }, [sessionId]);

  const loadSession = async () => {
    try {
      const data = await getSession(sessionId);
      setSession(data);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  const getLabelForId = (category: keyof Pick<SessionSetupConfig, 'topics' | 'goals' | 'avoids' | 'needs' | 'triggers'>, id: string): string => {
    const options = setupConfig[category] || [];
    const found = options.find((o) => o.id === id);
    if (!found) return id;
    return locale === 'he' ? found.label.he : found.label.en;
  };

  const openEditModal = () => {
    const setup = session?.setup;
    setEditSelections({
      topics: setup?.topicIds || [],
      goals: setup?.goalIds || [],
      avoids: setup?.avoidIds || [],
      needs: setup?.needIds || [],
      triggers: setup?.triggerIds || [],
    });
    setEditModalVisible(true);
  };

  const toggleEditSelection = (key: string, id: string) => {
    const maxSelect = setupConfig.limits?.maxMultiSelect ?? 5;
    setEditSelections((prev) => {
      const current = prev[key] || [];
      if (current.includes(id)) return { ...prev, [key]: current.filter((s) => s !== id) };
      if (current.length >= maxSelect) return prev;
      return { ...prev, [key]: [...current, id] };
    });
  };

  const saveEditTags = async () => {
    setEditSaving(true);
    try {
      const updated: SessionSetup = {
        topicIds: editSelections.topics || [],
        goalIds: editSelections.goals || [],
        avoidIds: editSelections.avoids || [],
        needIds: editSelections.needs || [],
        triggerIds: editSelections.triggers || [],
        ...(session?.setup?.optionalContext ? { optionalContext: session.setup.optionalContext } : {}),
      };
      await updateSessionSetup(sessionId, updated);
      setEditModalVisible(false);
      loadSession();
    } catch {
    } finally {
      setEditSaving(false);
    }
  };

  const handleViewReport = async () => {
    if (!user || !session) return;
    try {
      const report = await getReportBySession(sessionId, user.uid);
      if (report) {
        navigation.navigate('Report', { report: report.payload, sessionId });
      }
    } catch {}
  };

  const formatDate = (ts: any) => {
    if (!ts) return '--';
    const d = ts?.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getDuration = () => {
    if (!session) return '--';
    if (session.durationSeconds) {
      return `${Math.round(session.durationSeconds / 60)} ${t('history.minutes')}`;
    }
    if (!session.endedAt) return '--';
    const start = session.startedAt?.toDate ? session.startedAt.toDate().getTime() : 0;
    const end = session.endedAt?.toDate ? session.endedAt.toDate().getTime() : 0;
    if (!start || !end) return '--';
    return `${Math.round((end - start) / 60000)} ${t('history.minutes')}`;
  };

  if (loading) {
    return (
      <ScreenWrapper>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenWrapper>
    );
  }

  if (!session) {
    return (
      <ScreenWrapper padding>
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.textTertiary} />
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.md }]}>
            Session not found
          </Text>
        </View>
      </ScreenWrapper>
    );
  }

  const isCompleted = !!session.endedAt;
  const heatState = session.heatState || 'calm';
  const heatColors = getHeatColors(colors);
  const heatColor = heatColors[heatState];

  return (
    <ScreenWrapper padding>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Badge
            text={isCompleted ? t('history.completed') : t('history.active')}
            variant={isCompleted ? 'success' : 'warning'}
            size="sm"
          />
          <Text style={[styles.dateText, { color: colors.textTertiary }]}>
            {formatDate(session.startedAt)}
          </Text>
        </View>

        <Card variant="outlined" style={{ marginBottom: spacing.md }}>
          <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: spacing.sm }]}>
            {t('history.metrics')}
          </Text>

          <View style={styles.metricsGrid}>
            <View style={[styles.metricItem, { backgroundColor: colors.background, borderRadius: radius.md }]}>
              <Ionicons name="time-outline" size={20} color={colors.primary} />
              <Text style={[styles.metricValue, { color: colors.text }]}>{getDuration()}</Text>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>{t('history.duration')}</Text>
            </View>

            <View style={[styles.metricItem, { backgroundColor: colors.background, borderRadius: radius.md }]}>
              <Ionicons name="trending-up" size={20} color={colors.danger} />
              <Text style={[styles.metricValue, { color: colors.text }]}>{Math.round(session.peakLevel || 0)}</Text>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>{t('history.peakLevel')}</Text>
            </View>

            <View style={[styles.metricItem, { backgroundColor: colors.background, borderRadius: radius.md }]}>
              <Ionicons name="stats-chart" size={20} color={colors.primary} />
              <Text style={[styles.metricValue, { color: colors.text }]}>{Math.round(session.avgLevel || 0)}</Text>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>{t('history.avgLevel')}</Text>
            </View>

            <View style={[styles.metricItem, { backgroundColor: colors.background, borderRadius: radius.md }]}>
              <Ionicons name="pause-circle-outline" size={20} color={colors.warning} />
              <Text style={[styles.metricValue, { color: colors.text }]}>{session.breakCount || 0}</Text>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>{t('history.breaksTaken')}</Text>
            </View>
          </View>
        </Card>

        <Card variant="outlined" style={{ marginBottom: spacing.md }}>
          <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: spacing.sm }]}>
            {t('history.heatTimeline')}
          </Text>

          <View style={[styles.heatBadge, { backgroundColor: heatColor + '15', borderRadius: radius.md }]}>
            <View style={[styles.heatDot, { backgroundColor: heatColor }]} />
            <Text style={[styles.heatLabel, { color: heatColor }]}>
              {heatState.charAt(0).toUpperCase() + heatState.slice(1)}
            </Text>
          </View>

          <View style={styles.heatStats}>
            <View style={styles.heatStatRow}>
              <Ionicons name="flame-outline" size={16} color={colors.heatHigh} />
              <Text style={[styles.heatStatLabel, { color: colors.textSecondary }]}>
                {t('history.timeInHigh')}
              </Text>
              <Text style={[styles.heatStatValue, { color: colors.text }]}>
                {session.timeInHigh || 0}{t('history.seconds')}
              </Text>
            </View>
            <View style={styles.heatStatRow}>
              <Ionicons name="warning-outline" size={16} color={colors.danger} />
              <Text style={[styles.heatStatLabel, { color: colors.textSecondary }]}>
                {t('history.timeInDangerous')}
              </Text>
              <Text style={[styles.heatStatValue, { color: colors.text }]}>
                {session.timeInDangerous || 0}{t('history.seconds')}
              </Text>
            </View>
          </View>
        </Card>

        {session.setup && (
          <Card variant="outlined" style={{ marginBottom: spacing.md }}>
            <View style={styles.setupHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t('sessionSetup.title')}
              </Text>
              <TouchableOpacity onPress={openEditModal} testID="button-edit-tags">
                <View style={styles.editTagsRow}>
                  <Ionicons name="pencil" size={14} color={colors.primary} />
                  <Text style={[styles.editTagsLabel, { color: colors.primary }]}>
                    {t('sessionSetup.editTags')}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            {([
              { key: 'topicIds' as const, configKey: 'topics' as const, labelKey: 'sessionSetup.topics' },
              { key: 'goalIds' as const, configKey: 'goals' as const, labelKey: 'sessionSetup.goals' },
              { key: 'avoidIds' as const, configKey: 'avoids' as const, labelKey: 'sessionSetup.avoids' },
              { key: 'needIds' as const, configKey: 'needs' as const, labelKey: 'sessionSetup.needs' },
              { key: 'triggerIds' as const, configKey: 'triggers' as const, labelKey: 'sessionSetup.triggers' },
            ] as const).map(({ key, configKey, labelKey }) => {
              const ids = session.setup?.[key] || [];
              if (ids.length === 0) return null;
              return (
                <View key={key} style={styles.tagCategory}>
                  <Text style={[styles.tagCategoryLabel, { color: colors.textSecondary }]}>
                    {t(labelKey)}
                  </Text>
                  <View style={styles.tagRow}>
                    {ids.map((id) => (
                      <Badge key={id} text={getLabelForId(configKey, id)} variant="default" size="sm" />
                    ))}
                  </View>
                </View>
              );
            })}

            {session.setup?.optionalContext ? (
              <View style={styles.tagCategory}>
                <Text style={[styles.tagCategoryLabel, { color: colors.textSecondary }]}>
                  {t('sessionSetup.context')}
                </Text>
                <Text style={[styles.contextText, { color: colors.text }]}>
                  {session.setup.optionalContext}
                </Text>
              </View>
            ) : null}
          </Card>
        )}

        {session.answers && session.answers.length > 0 ? (
          <Card variant="outlined" style={{ marginBottom: spacing.md }}>
            <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: spacing.sm }]}>
              {t('history.answers')}
            </Text>
            {session.answers.map((ans, idx) => (
              <View key={idx} style={[styles.answerItem, { borderBottomColor: colors.border }]}>
                <Text style={[styles.answerQuestion, { color: colors.textSecondary }]}>
                  {ans.questionId}
                </Text>
                <Text style={[styles.answerValue, { color: colors.text }]}>
                  {ans.value}
                </Text>
              </View>
            ))}
          </Card>
        ) : (
          <Card variant="outlined" style={{ marginBottom: spacing.md }}>
            <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: spacing.xs }]}>
              {t('history.answers')}
            </Text>
            <Text style={[styles.noAnswers, { color: colors.textTertiary }]}>
              {t('history.noAnswers')}
            </Text>
          </Card>
        )}

        {isCompleted && (
          <Button
            title={t('history.viewReport')}
            onPress={handleViewReport}
            variant="primary"
            size="lg"
            fullWidth
            icon="document-text-outline"
          />
        )}

        <View style={{ height: 32 }} />
      </ScrollView>

      <Modal
        visible={editModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <TouchableOpacity onPress={() => setEditModalVisible(false)}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {t('sessionSetup.editTagsTitle')}
            </Text>
            <TouchableOpacity onPress={saveEditTags} disabled={editSaving}>
              {editSaving ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text style={[styles.modalSave, { color: colors.primary }]}>
                  {t('sessionSetup.saveTags')}
                </Text>
              )}
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalScroll} contentContainerStyle={{ padding: spacing.lg }}>
            {([
              { key: 'topics', configKey: 'topics' as const, labelKey: 'sessionSetup.topics' },
              { key: 'goals', configKey: 'goals' as const, labelKey: 'sessionSetup.goals' },
              { key: 'avoids', configKey: 'avoids' as const, labelKey: 'sessionSetup.avoids' },
              { key: 'needs', configKey: 'needs' as const, labelKey: 'sessionSetup.needs' },
              { key: 'triggers', configKey: 'triggers' as const, labelKey: 'sessionSetup.triggers' },
            ] as const).map(({ key, configKey, labelKey }) => (
              <View key={key} style={{ marginBottom: spacing.lg }}>
                <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: spacing.sm }]}>
                  {t(labelKey)}
                </Text>
                <View style={styles.editChipGrid}>
                  {setupConfig[configKey].map((option) => {
                    const selected = (editSelections[key] || []).includes(option.id);
                    const label = locale === 'he' ? option.label.he : option.label.en;
                    return (
                      <TouchableOpacity
                        key={option.id}
                        onPress={() => toggleEditSelection(key, option.id)}
                        style={[
                          styles.editChip,
                          {
                            backgroundColor: selected ? colors.primary : colors.surfaceAlt,
                            borderColor: selected ? colors.primary : colors.border,
                            borderRadius: radius.full,
                          },
                        ]}
                      >
                        <Text style={[styles.editChipText, { color: selected ? colors.onPrimary : colors.text }]}>
                          {label}
                        </Text>
                        {selected && <Ionicons name="checkmark-circle" size={14} color="rgba(255,255,255,0.9)" style={{ marginLeft: 4 }} />}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  dateText: {
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metricItem: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    gap: 4,
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  metricLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  heatBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
    marginBottom: 12,
  },
  heatDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  heatLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  heatStats: {
    gap: 8,
  },
  heatStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heatStatLabel: {
    fontSize: 14,
    flex: 1,
  },
  heatStatValue: {
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  answerItem: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  answerQuestion: {
    fontSize: 13,
    marginBottom: 4,
  },
  answerValue: {
    fontSize: 15,
    fontWeight: '500',
  },
  noAnswers: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  setupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  editTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  editTagsLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  tagCategory: {
    marginBottom: 10,
  },
  tagCategoryLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  contextText: {
    fontSize: 14,
    lineHeight: 20,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D8DCEB',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  modalSave: {
    fontSize: 15,
    fontWeight: '600',
  },
  modalScroll: {
    flex: 1,
  },
  editChipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  editChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
  },
  editChipText: {
    fontSize: 14,
  },
});
