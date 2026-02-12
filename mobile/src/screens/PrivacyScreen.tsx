import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppTheme } from '../theme';
import { useTranslation } from '../i18n';
import { ScreenWrapper, Card, Button } from '../components/ui';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

interface PrivacySection {
  icon: IoniconsName;
  titleKey: string;
  textKey: string;
  color: string;
}

export default function PrivacyScreen({ navigation }: Props) {
  const { colors, spacing, typography, radius, shadows } = useAppTheme();
  const { t } = useTranslation();

  const sections: PrivacySection[] = [
    {
      icon: 'mic-off',
      titleKey: 'privacy.noAudioStorageTitle',
      textKey: 'privacy.noAudioStorage',
      color: colors.success,
    },
    {
      icon: 'pulse',
      titleKey: 'privacy.metricsOnlyTitle',
      textKey: 'privacy.metricsOnly',
      color: colors.primary,
    },
    {
      icon: 'lock-closed',
      titleKey: 'privacy.dataControlTitle',
      textKey: 'privacy.dataControl',
      color: colors.secondary,
    },
    {
      icon: 'trash',
      titleKey: 'privacy.deleteAnytimeTitle',
      textKey: 'privacy.deleteAnytime',
      color: colors.danger,
    },
    {
      icon: 'cloud-done',
      titleKey: 'privacy.secureStorageTitle',
      textKey: 'privacy.secureStorage',
      color: colors.primary,
    },
    {
      icon: 'eye-off',
      titleKey: 'privacy.aiProcessingTitle',
      textKey: 'privacy.aiProcessing',
      color: colors.secondary,
    },
  ];

  const therapistSections: PrivacySection[] = [
    {
      icon: 'shield-half',
      titleKey: 'privacy.therapistSanitizedTitle',
      textKey: 'privacy.therapistSanitized',
      color: colors.primary,
    },
    {
      icon: 'hand-left',
      titleKey: 'privacy.therapistNoLiveTitle',
      textKey: 'privacy.therapistNoLive',
      color: colors.warning,
    },
    {
      icon: 'toggle',
      titleKey: 'privacy.therapistControlTitle',
      textKey: 'privacy.therapistControl',
      color: colors.success,
    },
  ];

  return (
    <ScreenWrapper scroll>
      <View style={[styles.header, { marginBottom: spacing.lg }]}>
        <View style={[styles.iconCircle, { backgroundColor: colors.primary + '15' }]}>
          <Ionicons name="shield-checkmark" size={48} color={colors.primary} />
        </View>
        <Text style={[typography.h2, { color: colors.text, marginTop: spacing.md }]}>
          {t('privacy.title')}
        </Text>
        <Text
          style={[
            typography.body,
            { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.sm },
          ]}
        >
          {t('privacy.description')}
        </Text>
      </View>

      <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
        {t('privacy.dataProtectionSection')}
      </Text>

      {sections.map((section, idx) => (
        <Card key={idx} variant="outlined" style={{ marginBottom: spacing.sm }}>
          <View style={styles.pointRow}>
            <View
              style={[
                styles.pointIcon,
                { backgroundColor: section.color + '15', borderRadius: radius.md },
              ]}
            >
              <Ionicons name={section.icon} size={22} color={section.color} />
            </View>
            <View style={styles.pointContent}>
              <Text
                style={[
                  typography.bodyBold,
                  { color: colors.text, marginBottom: 2 },
                ]}
              >
                {t(section.titleKey)}
              </Text>
              <Text
                style={[
                  typography.caption,
                  { color: colors.textSecondary, lineHeight: 20 },
                ]}
              >
                {t(section.textKey)}
              </Text>
            </View>
          </View>
        </Card>
      ))}

      <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginTop: spacing.lg }]}>
        {t('privacy.therapistSharingSection')}
      </Text>

      {therapistSections.map((section, idx) => (
        <Card key={`t-${idx}`} variant="outlined" style={{ marginBottom: spacing.sm }}>
          <View style={styles.pointRow}>
            <View
              style={[
                styles.pointIcon,
                { backgroundColor: section.color + '15', borderRadius: radius.md },
              ]}
            >
              <Ionicons name={section.icon} size={22} color={section.color} />
            </View>
            <View style={styles.pointContent}>
              <Text
                style={[
                  typography.bodyBold,
                  { color: colors.text, marginBottom: 2 },
                ]}
              >
                {t(section.titleKey)}
              </Text>
              <Text
                style={[
                  typography.caption,
                  { color: colors.textSecondary, lineHeight: 20 },
                ]}
              >
                {t(section.textKey)}
              </Text>
            </View>
          </View>
        </Card>
      ))}

      <Card variant="default" style={{ marginTop: spacing.md, backgroundColor: colors.calmLight }}>
        <View style={styles.summaryRow}>
          <Ionicons name="information-circle" size={20} color={colors.primary} />
          <Text style={[typography.caption, { color: colors.text, flex: 1, marginLeft: spacing.sm, lineHeight: 20 }]}>
            {t('privacy.summaryNote')}
          </Text>
        </View>
      </Card>

      <View style={{ marginTop: spacing.xl }}>
        <Button
          title={t('common.done')}
          onPress={() => navigation.goBack()}
          variant="primary"
          fullWidth
          testID="button-privacy-done"
        />
      </View>

      <View style={{ height: spacing.xl }} />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    paddingTop: 8,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 10,
    marginLeft: 4,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  pointIcon: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  pointContent: {
    flex: 1,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
});
