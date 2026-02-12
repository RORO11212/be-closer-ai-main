import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Modal,
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { useAppTheme } from '../theme';
import { useTranslation } from '../i18n';
import { useSessionStore } from '../stores/sessionStore';
import { useAuthStore } from '../stores/authStore';
import { useI18nStore } from '../stores/i18nStore';
import { Button, ScreenWrapper, Card } from '../components/ui';
import {
  getCouple,
} from '../firestore/helpers';
import type { LinkedTherapist } from '../firestore/schema';
import { auth } from '../firebase';

type Props = {
  navigation: NativeStackNavigationProp<any>;
  route: RouteProp<any>;
};

export default function SessionSummaryScreen({ navigation, route }: Props) {
  const { colors, spacing, typography, radius } = useAppTheme();
  const { t } = useTranslation();
  const locale = useI18nStore((s) => s.locale);
  const user = useAuthStore((s) => s.user);
  const { decibelReadings, activeSession, endSession } = useSessionStore();

  const params = route.params as {
    answers?: Record<string, string>;
    questionTexts?: Record<string, string>;
    flowId?: string;
  } | undefined;

  const answersData = params?.answers ?? {};
  const questionTexts = params?.questionTexts ?? {};

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [showShareModal, setShowShareModal] = useState(false);
  const [therapistData, setTherapistData] = useState<LinkedTherapist | null>(null);
  const [shareFields, setShareFields] = useState({
    topic: true,
    decibels: true,
    needs: true,
    closure: true,
  });
  const [sharing, setSharing] = useState(false);

  const peakDb = decibelReadings.length > 0 ? Math.max(...decibelReadings) : 0;
  const avgDb =
    decibelReadings.length > 0
      ? Math.round(decibelReadings.reduce((s, r) => s + r, 0) / decibelReadings.length)
      : 0;

  useEffect(() => {
    if (!user) return;
    getCouple(user.uid).then((couple) => {
      setTherapistData(couple?.linkedTherapist ?? null);
    }).catch(() => {});
  }, [user]);

  const isLinked = therapistData?.status === 'linked';

  const handleGenerateReport = async () => {
    setLoading(true);
    setError('');
    try {
      const endReport = await endSession();
      if (endReport) {
        navigation.navigate('Report', { report: endReport });
      } else {
        navigation.navigate('Main');
      }
    } catch (e: any) {
      setError(e.message || t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    if (!user || !activeSession || !therapistData?.therapistId) return;
    setSharing(true);
    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) throw new Error('Not authenticated');

      const lang = (locale === 'he' ? 'he' : 'en') as 'he' | 'en';
      const functionsBaseUrl = 'https://us-central1-couple-conflict-coach.cloudfunctions.net';

      const response = await fetch(`${functionsBaseUrl}/shareSummary`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          sessionId: activeSession,
          shareLevel: therapistData.permissions?.shareLevel || 1,
          selectedFields: shareFields,
          language: lang,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.message || 'Share failed');
      }

      setShowShareModal(false);
      Alert.alert(t('therapist.shareSuccess'));
    } catch {
      Alert.alert(t('common.error'), t('therapist.shareFailed'));
    } finally {
      setSharing(false);
    }
  };

  const questionIds = Object.keys(answersData);

  if (loading) {
    return (
      <ScreenWrapper>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text
            style={[
              typography.body,
              { color: colors.textSecondary, marginTop: spacing.lg, textAlign: 'center' },
            ]}
          >
            {t('report.generating')}
          </Text>
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper scroll>
      <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.sm }]}>
        {t('report.title')}
      </Text>
      <Text
        style={[
          typography.body,
          { color: colors.textSecondary, marginBottom: spacing.lg },
        ]}
      >
        {t('report.subtitle')}
      </Text>

      <Card style={{ marginBottom: spacing.md }}>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Ionicons name="mic-outline" size={24} color={colors.primary} />
            <Text style={[typography.h3, { color: colors.text }]}>{peakDb}</Text>
            <Text style={[styles.statLabel, { color: colors.textTertiary }]}>
              {t('history.peakDb')}
            </Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statItem}>
            <Ionicons name="stats-chart-outline" size={24} color={colors.secondary} />
            <Text style={[typography.h3, { color: colors.text }]}>{avgDb}</Text>
            <Text style={[styles.statLabel, { color: colors.textTertiary }]}>
              {t('history.avgDb')}
            </Text>
          </View>
        </View>
      </Card>

      {questionIds.length > 0 && (
        <Card style={{ marginBottom: spacing.lg }}>
          {questionIds.map((qId, idx) => (
            <View
              key={qId}
              style={[
                styles.qaItem,
                idx < questionIds.length - 1 && {
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                  paddingBottom: spacing.md,
                  marginBottom: spacing.md,
                },
              ]}
            >
              <Text
                style={[
                  typography.caption,
                  { color: colors.textTertiary, marginBottom: spacing.xs },
                ]}
              >
                {questionTexts[qId] || qId}
              </Text>
              <Text style={[typography.body, { color: colors.text }]}>
                {answersData[qId]}
              </Text>
            </View>
          ))}
        </Card>
      )}

      {error ? (
        <Text
          style={[
            typography.caption,
            { color: colors.danger, textAlign: 'center', marginBottom: spacing.md },
          ]}
        >
          {error}
        </Text>
      ) : null}

      <Button
        title={t('report.viewFull')}
        onPress={handleGenerateReport}
        variant="primary"
        fullWidth
        icon="sparkles"
        loading={loading}
      />

      {isLinked ? (
        <Button
          title={t('therapist.shareWithTherapist')}
          onPress={() => setShowShareModal(true)}
          variant="outline"
          fullWidth
          icon="share-outline"
          style={{ marginTop: spacing.sm }}
        />
      ) : null}

      <Modal
        visible={showShareModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowShareModal(false)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderRadius: radius.lg }]}>
            <Text style={[typography.h3, { color: colors.text, marginBottom: spacing.xs }]}>
              {t('therapist.shareTitle')}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.lg }]}>
              {t('therapist.shareSubtitle')}
            </Text>

            <ShareFieldToggle
              label={t('therapist.shareTopic')}
              value={shareFields.topic}
              onToggle={(v) => setShareFields((p) => ({ ...p, topic: v }))}
              colors={colors}
              spacing={spacing}
              typography={typography}
            />
            <ShareFieldToggle
              label={t('therapist.shareDecibels')}
              value={shareFields.decibels}
              onToggle={(v) => setShareFields((p) => ({ ...p, decibels: v }))}
              colors={colors}
              spacing={spacing}
              typography={typography}
            />
            <ShareFieldToggle
              label={t('therapist.shareNeeds')}
              value={shareFields.needs}
              onToggle={(v) => setShareFields((p) => ({ ...p, needs: v }))}
              colors={colors}
              spacing={spacing}
              typography={typography}
            />
            <ShareFieldToggle
              label={t('therapist.shareClosure')}
              value={shareFields.closure}
              onToggle={(v) => setShareFields((p) => ({ ...p, closure: v }))}
              colors={colors}
              spacing={spacing}
              typography={typography}
            />

            <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
              <Button
                title={t('therapist.confirmShare')}
                onPress={handleShare}
                variant="primary"
                fullWidth
                icon="paper-plane-outline"
                loading={sharing}
              />
              <Button
                title={t('common.cancel')}
                onPress={() => setShowShareModal(false)}
                variant="outline"
                fullWidth
              />
            </View>
          </View>
        </View>
      </Modal>

      <View style={{ height: spacing.xl }} />
    </ScreenWrapper>
  );
}

function ShareFieldToggle({
  label,
  value,
  onToggle,
  colors,
  spacing,
  typography,
}: {
  label: string;
  value: boolean;
  onToggle: (v: boolean) => void;
  colors: any;
  spacing: any;
  typography: any;
}) {
  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: spacing.sm,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    }}>
      <Text style={[typography.body, { color: colors.text }]}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: colors.surfaceAlt, true: colors.primary }}
        thumbColor={colors.onPrimary}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statDivider: {
    width: 1,
    height: 60,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  qaItem: {},
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    padding: 24,
    paddingBottom: 40,
  },
});
