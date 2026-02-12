import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme';
import { useAuthStore } from '../stores/authStore';
import { useCoupleStore } from '../stores/coupleStore';
import {
  getUser,
  getCouple,
  createSession,
  getSession,
  listSessionsByUser,
  saveReport,
  getReportBySession,
  getLatestContentConfig,
} from '../firestore';
import type { GuidancePayload } from '../firestore/schema';
import { auth } from '../firebase';
import { Button, ScreenWrapper, Card } from '../components/ui';

type CheckResult = {
  label: string;
  status: 'pass' | 'fail' | 'pending' | 'skipped';
  detail?: string;
};

export default function DevDiagnosticsScreen() {
  const { colors, spacing, typography } = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const couple = useCoupleStore((s) => s.couple);
  const [results, setResults] = useState<CheckResult[]>([]);
  const [running, setRunning] = useState(false);

  const addResult = (r: CheckResult) => {
    setResults((prev) => [...prev, r]);
  };

  const runChecks = useCallback(async () => {
    setResults([]);
    setRunning(true);

    const uid = auth.currentUser?.uid;
    if (!uid) {
      addResult({ label: 'Auth UID', status: 'fail', detail: 'Not authenticated' });
      setRunning(false);
      return;
    }
    addResult({ label: 'Auth UID', status: 'pass', detail: uid });

    try {
      const userDoc = await getUser(uid);
      if (userDoc) {
        addResult({ label: 'User doc exists', status: 'pass', detail: `email: ${userDoc.email}` });
      } else {
        addResult({ label: 'User doc exists', status: 'fail', detail: 'Not found in Firestore' });
      }
    } catch (e: any) {
      addResult({ label: 'User doc exists', status: 'fail', detail: e.message });
    }

    try {
      const coupleDoc = await getCouple(uid);
      if (coupleDoc) {
        addResult({
          label: 'Couple doc exists',
          status: 'pass',
          detail: `${coupleDoc.partnerA?.name || '?'} & ${coupleDoc.partnerB?.name || '?'}`,
        });
      } else {
        addResult({ label: 'Couple doc exists', status: 'fail', detail: 'Not found' });
      }
    } catch (e: any) {
      addResult({ label: 'Couple doc exists', status: 'fail', detail: e.message });
    }

    let testSessionId: string | null = null;
    try {
      testSessionId = await createSession(uid, 'en');
      addResult({ label: 'Create test session', status: 'pass', detail: `ID: ${testSessionId}` });
    } catch (e: any) {
      addResult({ label: 'Create test session', status: 'fail', detail: e.message });
    }

    if (testSessionId) {
      try {
        const sess = await getSession(testSessionId);
        if (sess) {
          addResult({ label: 'Read test session', status: 'pass', detail: `heatState: ${sess.heatState}` });
        } else {
          addResult({ label: 'Read test session', status: 'fail', detail: 'Not found' });
        }
      } catch (e: any) {
        addResult({ label: 'Read test session', status: 'fail', detail: e.message });
      }
    }

    try {
      const sessions = await listSessionsByUser(uid, 5);
      addResult({ label: 'Query sessions list', status: 'pass', detail: `${sessions.length} sessions found` });
    } catch (e: any) {
      addResult({ label: 'Query sessions list', status: 'fail', detail: e.message });
    }

    if (testSessionId) {
      try {
        const testPayload: GuidancePayload = {
          title: 'Test Report',
          situation_summary: 'Diagnostic test',
          what_to_do_now: [{ step: 'Breathe', reason: 'Test' }],
          questions_to_ask_next: ['How do you feel?'],
          micro_script: 'I hear you.',
          repair_suggestion: 'Take a break together.',
          risk_flag: 'none',
          language: 'en',
        };
        const reportId = await saveReport(uid, testSessionId, 'end_report', 'en', testPayload);
        addResult({ label: 'Save test report', status: 'pass', detail: `ID: ${reportId}` });

        const report = await getReportBySession(testSessionId, uid);
        if (report) {
          addResult({ label: 'Read test report', status: 'pass', detail: `mode: ${report.mode}` });
        } else {
          addResult({ label: 'Read test report', status: 'fail', detail: 'Not found' });
        }
      } catch (e: any) {
        addResult({ label: 'Save/read report', status: 'fail', detail: e.message });
      }
    }

    try {
      const config = await getLatestContentConfig('app_config');
      if (config) {
        addResult({ label: 'Read contentConfigs', status: 'pass', detail: `v${config.version}` });
      } else {
        addResult({ label: 'Read contentConfigs', status: 'skipped', detail: 'No app_config doc found (optional)' });
      }
    } catch (e: any) {
      addResult({ label: 'Read contentConfigs', status: 'fail', detail: e.message });
    }

    setRunning(false);
  }, []);

  const statusIcon = (s: CheckResult['status']) => {
    switch (s) {
      case 'pass': return <Ionicons name="checkmark-circle" size={20} color={colors.success} />;
      case 'fail': return <Ionicons name="close-circle" size={20} color={colors.danger} />;
      case 'pending': return <ActivityIndicator size="small" color={colors.primary} />;
      case 'skipped': return <Ionicons name="remove-circle-outline" size={20} color={colors.textTertiary} />;
    }
  };

  return (
    <ScreenWrapper scroll>
      <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.sm }]}>
        Dev Diagnostics
      </Text>
      <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.lg }]}>
        Verify Firestore collections, security rules, and data integrity.
      </Text>

      <Card style={{ marginBottom: spacing.md }}>
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.textTertiary }]}>Auth UID</Text>
          <Text style={[styles.infoValue, { color: colors.text }]}>
            {auth.currentUser?.uid || 'Not signed in'}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.textTertiary }]}>User doc</Text>
          <Text style={[styles.infoValue, { color: colors.text }]}>
            {user ? user.displayName || user.email : 'None'}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: colors.textTertiary }]}>Couple doc</Text>
          <Text style={[styles.infoValue, { color: colors.text }]}>
            {couple ? `${couple.partnerA?.name} & ${couple.partnerB?.name}` : 'None'}
          </Text>
        </View>
      </Card>

      <Button
        title={running ? 'Running...' : 'Run All Checks'}
        onPress={runChecks}
        variant="primary"
        fullWidth
        loading={running}
        icon="play"
      />

      {results.length > 0 && (
        <Card style={{ marginTop: spacing.md }}>
          {results.map((r, i) => (
            <View
              key={i}
              style={[
                styles.resultRow,
                i < results.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
              ]}
            >
              {statusIcon(r.status)}
              <View style={styles.resultText}>
                <Text style={[styles.resultLabel, { color: colors.text }]}>{r.label}</Text>
                {r.detail && (
                  <Text
                    style={[styles.resultDetail, { color: r.status === 'fail' ? colors.danger : colors.textTertiary }]}
                    numberOfLines={2}
                  >
                    {r.detail}
                  </Text>
                )}
              </View>
            </View>
          ))}
        </Card>
      )}

      <View style={{ height: spacing.xl }} />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
    maxWidth: '60%',
    textAlign: 'right',
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  resultText: {
    flex: 1,
  },
  resultLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  resultDetail: {
    fontSize: 12,
    marginTop: 2,
  },
});
