import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Alert,
  ActivityIndicator,
  Switch,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppTheme } from '../theme';
import { useTranslation } from '../i18n';
import { useAuthStore } from '../stores/authStore';
import { ScreenWrapper, Card, Button } from '../components/ui';
import {
  getCouple,
  sendTherapistInvite,
  cancelTherapistInvite,
  revokeTherapist,
  updateTherapistPermissions,
} from '../firestore/helpers';
import type { LinkedTherapist, ShareLevel } from '../firestore/schema';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

export default function TherapistCollaborationScreen({ navigation }: Props) {
  const { colors, spacing, typography, radius } = useAppTheme();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);

  const [therapistData, setTherapistData] = useState<LinkedTherapist | null>(null);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const couple = await getCouple(user.uid);
      setTherapistData(couple?.linkedTherapist ?? null);
    } catch {
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const status = therapistData?.status || 'none';

  const handleSendInvite = async () => {
    if (!user) return;
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      Alert.alert(t('common.error'), t('therapist.invalidEmail'));
      return;
    }
    setSending(true);
    try {
      await sendTherapistInvite(user.uid, trimmed);
      Alert.alert(t('therapist.inviteSent'));
      await loadData();
      setEmail('');
    } catch (e: any) {
      Alert.alert(t('common.error'), t('therapist.inviteFailed'));
    } finally {
      setSending(false);
    }
  };

  const handleCancel = async () => {
    if (!user) return;
    setSending(true);
    try {
      await cancelTherapistInvite(user.uid);
      await loadData();
    } catch {
      Alert.alert(t('common.error'));
    } finally {
      setSending(false);
    }
  };

  const handleRevoke = () => {
    Alert.alert(
      t('therapist.revokeAccess'),
      t('therapist.revokeConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('therapist.revokeAccess'),
          style: 'destructive',
          onPress: async () => {
            if (!user) return;
            setSending(true);
            try {
              await revokeTherapist(user.uid);
              await loadData();
            } catch {
              Alert.alert(t('common.error'), t('therapist.revokeFailed'));
            } finally {
              setSending(false);
            }
          },
        },
      ],
    );
  };

  const handleShareLevelChange = async (level: ShareLevel) => {
    if (!user) return;
    try {
      await updateTherapistPermissions(user.uid, { shareLevel: level });
      await loadData();
    } catch {
      Alert.alert(t('common.error'));
    }
  };

  const handleNotesToggle = async (value: boolean) => {
    if (!user) return;
    try {
      await updateTherapistPermissions(user.uid, { allowTherapistNotes: value });
      await loadData();
    } catch {
      Alert.alert(t('common.error'));
    }
  };

  const statusColor =
    status === 'linked' ? colors.success :
    status === 'pending' ? colors.warning :
    status === 'revoked' ? colors.danger :
    colors.textTertiary;

  const statusLabel =
    status === 'linked' ? t('therapist.linked') :
    status === 'pending' ? t('therapist.invitePending') :
    status === 'revoked' ? t('therapist.revoked') :
    '';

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
    <ScreenWrapper scroll>
      <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.xs }]}>
        {t('therapist.title')}
      </Text>
      <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.lg }]}>
        {t('therapist.subtitle')}
      </Text>

      <Card style={{ marginBottom: spacing.md, padding: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <Ionicons name="shield-checkmark-outline" size={20} color={colors.textSecondary} style={{ marginRight: spacing.sm, marginTop: 2 }} />
          <Text style={[typography.caption, { color: colors.textSecondary, flex: 1 }]}>
            {t('therapist.safetyDisclaimer')}
          </Text>
        </View>
      </Card>

      {status === 'none' || status === 'revoked' ? (
        <Card style={{ marginBottom: spacing.md, padding: spacing.md }}>
          <Text style={[typography.bodyBold, { color: colors.text, marginBottom: spacing.sm }]}>
            {t('therapist.addTherapist')}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.md }]}>
            {t('therapist.enterEmail')}
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                borderColor: colors.border,
                color: colors.text,
                backgroundColor: colors.surfaceAlt,
                borderRadius: radius.md,
                padding: spacing.sm,
                marginBottom: spacing.md,
              },
            ]}
            value={email}
            onChangeText={setEmail}
            placeholder={t('therapist.emailPlaceholder')}
            placeholderTextColor={colors.textTertiary}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Button
            title={t('therapist.sendInvite')}
            onPress={handleSendInvite}
            variant="primary"
            fullWidth
            icon="mail-outline"
            loading={sending}
          />
        </Card>
      ) : null}

      {status === 'pending' ? (
        <Card style={{ marginBottom: spacing.md, padding: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm }}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[typography.bodyBold, { color: colors.text, marginLeft: spacing.sm }]}>
              {statusLabel}
            </Text>
          </View>
          <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.sm }]}>
            {therapistData?.therapistEmail}
          </Text>
          <Button
            title={t('therapist.cancelInvite')}
            onPress={handleCancel}
            variant="outline"
            fullWidth
            loading={sending}
          />
        </Card>
      ) : null}

      {status === 'linked' ? (
        <>
          <Card style={{ marginBottom: spacing.md, padding: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md }}>
              <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
              <Text style={[typography.bodyBold, { color: colors.text, marginLeft: spacing.sm }]}>
                {statusLabel}
              </Text>
            </View>
            <View style={[styles.infoRow, { borderBottomColor: colors.border }]}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {t('therapist.therapistEmail')}
              </Text>
              <Text style={[typography.body, { color: colors.text }]}>
                {therapistData?.therapistEmail}
              </Text>
            </View>
          </Card>

          <Card style={{ marginBottom: spacing.md, padding: spacing.md }}>
            <Text style={[typography.bodyBold, { color: colors.text, marginBottom: spacing.md }]}>
              {t('therapist.shareLevel')}
            </Text>

            <ShareLevelOption
              selected={therapistData?.permissions?.shareLevel === 1}
              label={t('therapist.level1')}
              description={t('therapist.level1Desc')}
              onPress={() => handleShareLevelChange(1)}
              recommended
              colors={colors}
              spacing={spacing}
              typography={typography}
              radius={radius}
              t={t}
            />
            <ShareLevelOption
              selected={therapistData?.permissions?.shareLevel === 2}
              label={t('therapist.level2')}
              description={t('therapist.level2Desc')}
              onPress={() => handleShareLevelChange(2)}
              colors={colors}
              spacing={spacing}
              typography={typography}
              radius={radius}
              t={t}
            />

            <View style={[styles.notesRow, { borderTopColor: colors.border, marginTop: spacing.md, paddingTop: spacing.md }]}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.body, { color: colors.text }]}>
                  {t('therapist.allowNotes')}
                </Text>
                <Text style={[typography.caption, { color: colors.textTertiary }]}>
                  {t('therapist.level3Desc')}
                </Text>
              </View>
              <Switch
                value={therapistData?.permissions?.allowTherapistNotes ?? false}
                onValueChange={handleNotesToggle}
                trackColor={{ false: colors.surfaceAlt, true: colors.primary }}
                thumbColor={colors.onPrimary}
              />
            </View>
          </Card>

          <Button
            title={t('therapist.revokeAccess')}
            onPress={handleRevoke}
            variant="danger"
            fullWidth
            icon="close-circle-outline"
            loading={sending}
          />
        </>
      ) : null}

      <View style={{ height: spacing.xl }} />
    </ScreenWrapper>
  );
}

function ShareLevelOption({
  selected,
  label,
  description,
  onPress,
  recommended,
  colors,
  spacing,
  typography,
  radius,
  t,
}: {
  selected: boolean;
  label: string;
  description: string;
  onPress: () => void;
  recommended?: boolean;
  colors: any;
  spacing: any;
  typography: any;
  radius: any;
  t: (key: string) => string;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.sm,
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.md,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: selected ? colors.primary : 'transparent',
      }}
    >
      <Ionicons
        name={selected ? 'radio-button-on' : 'radio-button-off'}
        size={20}
        color={selected ? colors.onPrimary : colors.textSecondary}
      />
      <View style={{ marginLeft: spacing.sm, flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <Text style={[typography.bodyBold, { color: selected ? colors.onPrimary : colors.text }]}>
            {label}
          </Text>
          {recommended && (
            <View style={{
              backgroundColor: selected ? 'rgba(255,255,255,0.2)' : colors.primary + '20',
              paddingHorizontal: 6,
              paddingVertical: 2,
              borderRadius: radius.xs,
            }}>
              <Text style={{ fontSize: 10, color: selected ? colors.onPrimary : colors.primary, fontWeight: '600' }}>
                {t('therapist.recommended')}
              </Text>
            </View>
          )}
        </View>
        <Text style={[typography.caption, { color: selected ? 'rgba(255,255,255,0.8)' : colors.textSecondary }]}>
          {description}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  input: {
    borderWidth: 1,
    fontSize: 16,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  infoRow: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 8,
  },
  notesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
