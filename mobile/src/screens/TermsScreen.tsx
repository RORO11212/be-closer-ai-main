import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme';
import { useTranslation } from '../i18n';
import { ScreenWrapper, Card } from '../components/ui';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

interface Section {
  icon: IoniconsName;
  titleKey: string;
  contentKey: string;
}

export default function TermsScreen() {
  const { colors, typography, spacing, radius, shadows } = useAppTheme();
  const { t, locale } = useTranslation();

  const sections: Section[] = [
    {
      icon: 'shield-half',
      titleKey: 'legal.liabilityTitle',
      contentKey: 'legal.liabilityContent',
    },
    {
      icon: 'sparkles',
      titleKey: 'legal.aiTransparencyTitle',
      contentKey: 'legal.aiTransparencyContent',
    },
    {
      icon: 'warning',
      titleKey: 'legal.noGuaranteeTitle',
      contentKey: 'legal.noGuaranteeContent',
    },
    {
      icon: 'person',
      titleKey: 'legal.userResponsibilityTitle',
      contentKey: 'legal.userResponsibilityContent',
    },
    {
      icon: 'lock-closed',
      titleKey: 'legal.dataUsageTitle',
      contentKey: 'legal.dataUsageContent',
    },
    {
      icon: 'medkit',
      titleKey: 'legal.therapistLimitTitle',
      contentKey: 'legal.therapistLimitContent',
    },
  ];

  return (
    <ScreenWrapper scroll>
      <View style={styles.header}>
        <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.sm }]}>
          {t('legal.termsTitle')}
        </Text>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {locale === 'he' ? 'עודכן לאחרונה: פברואר 2026' : 'Last updated: February 2026'}
        </Text>
      </View>

      {sections.map((section, index) => (
        <Card key={index} variant="outlined" style={{ marginBottom: spacing.md }}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIcon, { backgroundColor: colors.primary + '15' }]}>
              <Ionicons name={section.icon} size={20} color={colors.primary} />
            </View>
            <Text style={[typography.bodyBold, { color: colors.text, flex: 1 }]}>
              {t(section.titleKey)}
            </Text>
          </View>
          <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.sm, lineHeight: 22 }]}>
            {t(section.contentKey)}
          </Text>
        </Card>
      ))}

      <View style={styles.footer}>
        <Text style={[typography.small, { color: colors.textTertiary, textAlign: 'center' }]}>
          {locale === 'he'
            ? 'Be Closer AI - כלי הנחיה לתקשורת זוגית'
            : 'Be Closer AI - Relationship Communication Guidance Tool'}
        </Text>
      </View>

      <View style={{ height: spacing.xl }} />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    marginTop: 16,
    paddingVertical: 16,
  },
});
