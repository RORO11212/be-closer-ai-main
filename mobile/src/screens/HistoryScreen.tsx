import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SectionList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppTheme } from '../theme';
import { useTranslation } from '../i18n';
import { useAuthStore } from '../stores/authStore';
import { useSubscriptionStore } from '../stores/subscriptionStore';
import { listSessionsByUser } from '../firestore/helpers';
import type { SessionDoc } from '../firestore/schema';
import { ScreenWrapper, Card, Badge, Button } from '../components/ui';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

type SessionWithId = SessionDoc & { id: string };

interface SectionData {
  title: string;
  data: SessionWithId[];
}

export default function HistoryScreen({ navigation }: Props) {
  const { colors, spacing, typography, radius } = useAppTheme();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const checkEntitlement = useSubscriptionStore((s) => s.checkEntitlement);

  const [sessions, setSessions] = useState<SessionWithId[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const hasFullHistory = checkEntitlement('history');

  const fetchSessions = useCallback(async () => {
    if (!user) return;
    try {
      const data = await listSessionsByUser(user.uid, 100);
      setSessions(data);
    } catch {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchSessions();
  };

  const formatDate = (ts: any) => {
    const d = ts?.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getMonthKey = (ts: any) => {
    const d = ts?.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const formatDuration = (session: SessionWithId) => {
    if (session.durationSeconds) {
      return `${Math.round(session.durationSeconds / 60)} ${t('history.minutes')}`;
    }
    if (!session.endedAt) return '--';
    const start = session.startedAt?.toDate ? session.startedAt.toDate().getTime() : 0;
    const end = session.endedAt?.toDate ? session.endedAt.toDate().getTime() : 0;
    if (!start || !end) return '--';
    return `${Math.round((end - start) / 60000)} ${t('history.minutes')}`;
  };

  const displaySessions = hasFullHistory ? sessions : sessions.slice(0, 5);

  const groupedSessions: SectionData[] = (() => {
    const groups: Record<string, SessionWithId[]> = {};
    for (const session of displaySessions) {
      const key = getMonthKey(session.startedAt);
      if (!groups[key]) groups[key] = [];
      groups[key].push(session);
    }
    return Object.entries(groups).map(([title, data]) => ({ title, data }));
  })();

  const isCompleted = (session: SessionWithId) => !!session.endedAt;

  if (loading) {
    return (
      <ScreenWrapper>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper padding={false}>
      <View style={{ paddingHorizontal: spacing.md, paddingTop: spacing.sm }}>
        <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.xs }]}>
          {t('history.title')}
        </Text>
        <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.md }]}>
          {sessions.length} {t('history.sessions')}
        </Text>
      </View>

      <SectionList
        sections={groupedSessions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={
          sessions.length === 0 ? styles.emptyContainer : { paddingHorizontal: spacing.md, paddingBottom: spacing.xl }
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        renderSectionHeader={({ section }) => (
          <Text
            style={[
              typography.caption,
              {
                color: colors.textTertiary,
                fontWeight: '600',
                marginTop: spacing.md,
                marginBottom: spacing.sm,
              },
            ]}
          >
            {section.title}
          </Text>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContent}>
            <Ionicons name="document-text-outline" size={64} color={colors.surfaceAlt} />
            <Text style={[typography.h3, { color: colors.text, marginTop: spacing.md }]}>
              {t('history.noSessions')}
            </Text>
            <Text
              style={[
                typography.body,
                { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.sm },
              ]}
            >
              {t('history.noSessionsDesc')}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => navigation.navigate('SessionDetail', { sessionId: item.id })}
            activeOpacity={0.7}
          >
            <Card variant="outlined" style={{ marginBottom: spacing.sm }}>
              <View style={styles.cardHeader}>
                <Badge
                  text={isCompleted(item) ? t('history.completed') : t('history.active')}
                  variant={isCompleted(item) ? 'success' : 'warning'}
                  size="sm"
                />
                <Text style={[styles.dateText, { color: colors.textTertiary }]}>
                  {formatDate(item.startedAt)}
                </Text>
              </View>
              <View style={styles.statsRow}>
                <View style={styles.stat}>
                  <Ionicons name="mic-outline" size={16} color={colors.textSecondary} />
                  <Text style={[styles.statText, { color: colors.textSecondary }]}>
                    {t('history.peakDb')}: {Math.round(item.peakLevel || 0)}
                  </Text>
                </View>
                <View style={styles.stat}>
                  <Ionicons name="stats-chart-outline" size={16} color={colors.textSecondary} />
                  <Text style={[styles.statText, { color: colors.textSecondary }]}>
                    {t('history.avgDb')}: {Math.round(item.avgLevel || 0)}
                  </Text>
                </View>
                <View style={styles.stat}>
                  <Ionicons name="time-outline" size={16} color={colors.textSecondary} />
                  <Text style={[styles.statText, { color: colors.textSecondary }]}>
                    {formatDuration(item)}
                  </Text>
                </View>
              </View>
              <View style={styles.viewReport}>
                <Text style={[styles.viewReportText, { color: colors.primary }]}>
                  {t('history.sessionDetails')}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={colors.primary} />
              </View>
            </Card>
          </TouchableOpacity>
        )}
        ListFooterComponent={
          !hasFullHistory && sessions.length > 5 ? (
            <Card style={{ marginTop: spacing.md, alignItems: 'center' as const }}>
              <Ionicons name="lock-closed" size={24} color={colors.textTertiary} />
              <Text
                style={[
                  typography.caption,
                  { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.sm },
                ]}
              >
                {t('report.premiumRequired')}
              </Text>
              <Button
                title={t('profile.upgradeTitle')}
                onPress={() => navigation.navigate('Main', { screen: 'SettingsTab' })}
                variant="primary"
                size="sm"
              />
            </Card>
          ) : null
        }
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContent: {
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  dateText: {
    fontSize: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 16,
    flexWrap: 'wrap',
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 13,
  },
  viewReport: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 8,
    gap: 4,
  },
  viewReportText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
