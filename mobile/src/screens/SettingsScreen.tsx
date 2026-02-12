import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Switch, ActivityIndicator, Platform, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppTheme } from '../theme';
import { useTranslation } from '../i18n';
import { useThemeStore } from '../stores/themeStore';
import { useAuthStore } from '../stores/authStore';
import { useSubscriptionStore } from '../stores/subscriptionStore';
import { deleteAllUserData } from '../firestore/helpers';
import { forceRefreshContent } from '../contentEngine';
import { ScreenWrapper, Card, Button } from '../components/ui';
import { SKIP_SETUP_KEY } from '../constants/sessionSetup';
import { PremiumBadge, TrialCountdown } from '../components/PremiumGate';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

export default function SettingsScreen({ navigation }: Props) {
  const { colors, spacing, typography, radius } = useAppTheme();
  const { t, locale, setLocale } = useTranslation();
  const isDark = useThemeStore((s) => s.isDark);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const deleteAccount = useAuthStore((s) => s.deleteAccount);
  const { isPremium, restore, isTrialActive, status } = useSubscriptionStore();

  const [deletingData, setDeletingData] = useState(false);
  const [restoringPurchases, setRestoringPurchases] = useState(false);
  const [refreshingContent, setRefreshingContent] = useState(false);
  const [skipSetup, setSkipSetup] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(SKIP_SETUP_KEY).then((val) => setSkipSetup(val === 'true'));
  }, []);

  const handleToggleSkipSetup = (value: boolean) => {
    setSkipSetup(value);
    AsyncStorage.setItem(SKIP_SETUP_KEY, value ? 'true' : 'false');
  };

  const openManageSubscription = () => {
    if (Platform.OS === 'ios') {
      Linking.openURL('https://apps.apple.com/account/subscriptions');
    } else {
      Linking.openURL('https://play.google.com/store/account/subscriptions');
    }
  };

  const handleDeleteAllData = () => {
    Alert.alert(
      t('settings.deleteAllData'),
      t('settings.deleteAllDataConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('settings.deleteAllData'),
          style: 'destructive',
          onPress: async () => {
            if (!user) return;
            setDeletingData(true);
            try {
              await deleteAllUserData(user.uid);
              Alert.alert(t('settings.dataDeleted'));
            } catch (err: any) {
              Alert.alert(t('common.error'), err.message);
            } finally {
              setDeletingData(false);
            }
          },
        },
      ],
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      t('settings.deleteAccount'),
      t('settings.deleteConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('settings.deleteAccount'),
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAccount();
            } catch (err: any) {
              Alert.alert(t('common.error'), err.message);
            }
          },
        },
      ],
    );
  };

  const handleLogout = () => {
    Alert.alert(
      t('common.logout'),
      t('profile.logoutConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.logout'),
          style: 'destructive',
          onPress: async () => {
            await logout();
          },
        },
      ],
    );
  };

  const renderRow = (
    icon: IoniconsName,
    label: string,
    right: React.ReactNode,
    onPress?: () => void,
  ) => (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: colors.border }]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress}
    >
      <View style={styles.rowLeft}>
        <Ionicons name={icon} size={22} color={colors.textSecondary} />
        <Text style={[typography.body, { color: colors.text, marginLeft: spacing.sm }]}>
          {label}
        </Text>
      </View>
      {right}
    </TouchableOpacity>
  );

  return (
    <ScreenWrapper scroll>
      <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.lg }]}>
        {t('settings.title')}
      </Text>

      {user ? (
        <Card variant="outlined" style={{ marginBottom: spacing.md }}>
          <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <View style={styles.rowLeft}>
              <Ionicons name="person-circle" size={22} color={colors.primary} />
              <View style={{ marginLeft: spacing.sm }}>
                <Text style={[typography.bodyBold, { color: colors.text }]}>
                  {user.displayName || user.email}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  {user.email}
                </Text>
              </View>
            </View>
          </View>
        </Card>
      ) : null}

      <Card variant="outlined" style={{ marginBottom: spacing.md }}>
        {renderRow(
          'language',
          t('settings.language'),
          <View style={styles.langToggle}>
            <TouchableOpacity
              style={[
                styles.langOption,
                {
                  backgroundColor: locale === 'en' ? colors.primary : colors.surfaceAlt,
                  borderRadius: radius.sm,
                },
              ]}
              onPress={() => setLocale('en')}
            >
              <Text
                style={[
                  styles.langText,
                  { color: locale === 'en' ? colors.onPrimary : colors.textSecondary },
                ]}
              >
                English
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.langOption,
                {
                  backgroundColor: locale === 'he' ? colors.primary : colors.surfaceAlt,
                  borderRadius: radius.sm,
                },
              ]}
              onPress={() => setLocale('he')}
            >
              <Text
                style={[
                  styles.langText,
                  { color: locale === 'he' ? colors.onPrimary : colors.textSecondary },
                ]}
              >
                עברית
              </Text>
            </TouchableOpacity>
          </View>,
        )}

        {renderRow(
          'moon',
          t('profile.darkMode'),
          <Switch
            value={isDark}
            onValueChange={toggleTheme}
            trackColor={{ false: colors.surfaceAlt, true: colors.primary }}
            thumbColor={colors.onPrimary}
          />,
        )}
      </Card>

      <Card variant="outlined" style={{ marginBottom: spacing.md }}>
        {renderRow(
          'diamond',
          t('profile.subscription'),
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {isPremium() ? <PremiumBadge /> : (
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {t('subscription.freeTitle')}
              </Text>
            )}
            <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
          </View>,
          () => isPremium() ? openManageSubscription() : navigation.navigate('Paywall', { trigger: 'settings' }),
        )}

        {isTrialActive() && (
          <View style={{ paddingHorizontal: 12, paddingBottom: 12 }}>
            <TrialCountdown />
          </View>
        )}

        {renderRow(
          'refresh-circle-outline' as IoniconsName,
          t('paywall.restorePurchases'),
          restoringPurchases
            ? <ActivityIndicator size="small" color={colors.primary} />
            : <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />,
          restoringPurchases ? undefined : async () => {
            if (!user) return;
            setRestoringPurchases(true);
            try {
              const success = await restore(user.uid);
              if (success) {
                Alert.alert(t('common.done'), t('paywall.restorePurchases'));
              } else {
                Alert.alert(t('common.error'), t('premium.premiumRequired'));
              }
            } catch {
              Alert.alert(t('common.error'));
            } finally {
              setRestoringPurchases(false);
            }
          },
        )}

        {renderRow(
          'shield-checkmark',
          t('settings.privacy'),
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />,
          () => navigation.navigate('Privacy'),
        )}

        {renderRow(
          'document-text' as IoniconsName,
          t('legal.termsTitle'),
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />,
          () => navigation.navigate('Terms'),
        )}
      </Card>

      <Card variant="outlined" style={{ marginBottom: spacing.md }}>
        {renderRow(
          'people',
          t('settings.editQuestionnaire'),
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />,
          () => navigation.navigate('EditQuestionnaire'),
        )}

        {renderRow(
          'medkit-outline' as IoniconsName,
          t('therapist.title'),
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />,
          () => navigation.navigate('TherapistCollaboration'),
        )}

        {renderRow(
          'play-skip-forward-outline' as IoniconsName,
          t('sessionSetup.skipSetupToggle'),
          <Switch
            value={skipSetup}
            onValueChange={handleToggleSkipSetup}
            trackColor={{ false: colors.surfaceAlt, true: colors.primary }}
            thumbColor={colors.onPrimary}
          />,
        )}

        {renderRow(
          'refresh-outline' as IoniconsName,
          t('contentEngine.forceRefresh'),
          refreshingContent
            ? <ActivityIndicator size="small" color={colors.primary} />
            : <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />,
          refreshingContent ? undefined : async () => {
            setRefreshingContent(true);
            try {
              await forceRefreshContent();
              Alert.alert(t('contentEngine.refreshed'));
            } catch {
              Alert.alert(t('common.error'), t('contentEngine.refreshFailed'));
            } finally {
              setRefreshingContent(false);
            }
          },
        )}
      </Card>

      {__DEV__ && (
        <Card variant="outlined" style={{ marginBottom: spacing.md }}>
          {renderRow(
            'construct',
            'Dev Diagnostics',
            <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />,
            () => navigation.navigate('DevDiagnostics'),
          )}
        </Card>
      )}

      <Card variant="outlined" style={{ marginBottom: spacing.md }}>
        {renderRow(
          'trash-bin-outline',
          t('settings.deleteAllData'),
          deletingData
            ? <ActivityIndicator size="small" color={colors.danger} />
            : <Ionicons name="chevron-forward" size={18} color={colors.danger} />,
          deletingData ? undefined : handleDeleteAllData,
        )}

        {renderRow(
          'trash',
          t('settings.deleteAccount'),
          <Ionicons name="chevron-forward" size={18} color={colors.danger} />,
          handleDeleteAccount,
        )}
      </Card>

      <Button
        title={t('common.logout')}
        onPress={handleLogout}
        variant="danger"
        fullWidth
        icon="log-out"
      />

      <Text
        style={[
          typography.small,
          {
            color: colors.textTertiary,
            textAlign: 'center',
            marginTop: spacing.xl,
          },
        ]}
      >
        Be Closer AI v1.0.0
      </Text>

      <View style={{ height: spacing.xl }} />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  langToggle: {
    flexDirection: 'row',
    gap: 4,
  },
  langOption: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  langText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
