import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../theme';
import { useTranslation } from '../i18n';
import { Button } from '../components/ui';

interface DisclaimerScreenProps {
  onAccept: () => void;
}

export default function DisclaimerScreen({ onAccept }: DisclaimerScreenProps) {
  const { colors, typography, spacing, radius, shadows } = useAppTheme();
  const { t, locale } = useTranslation();
  const [accepted, setAccepted] = useState(false);

  const disclaimerPoints = locale === 'he'
    ? [
        'אפליקציה זו אינה טיפול פסיכולוגי או ייעוץ מקצועי.',
        'אפליקציה זו אינה שירות חירום או תמיכה במשבר.',
        'אפליקציה זו אינה טיפול רפואי או בריאות הנפש.',
        'האפליקציה מספקת כלי הנחיה עצמית וחינוכיים בלבד.',
        'המשתמשים נושאים באחריות מלאה על החלטותיהם ופעולותיהם.',
        'האפליקציה אינה מחליפה מטפל מקצועי מורשה.',
        'תוכן שנוצר על ידי AI עשוי לא תמיד להיות מדויק או מתאים למצבכם.',
      ]
    : [
        'This app is NOT therapy or professional counseling.',
        'This app is NOT emergency support or crisis intervention.',
        'This app is NOT medical or mental health treatment.',
        'This app provides educational and self-guidance tools only.',
        'Users remain fully responsible for their decisions and actions.',
        'This app does not replace licensed professional therapists.',
        'AI-generated content may not always be accurate or suitable for your situation.',
      ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={[styles.iconContainer, { backgroundColor: colors.primary + '15' }]}>
            <Ionicons name="shield-checkmark" size={48} color={colors.primary} />
          </View>
          <Text style={[typography.h1, { color: colors.text, textAlign: 'center', marginTop: spacing.lg }]}>
            {locale === 'he' ? 'הצהרה חשובה' : 'Important Disclaimer'}
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.sm }]}>
            {locale === 'he'
              ? 'אנא קראו בעיון לפני השימוש באפליקציה'
              : 'Please read carefully before using the app'}
          </Text>
        </View>

        <View style={[styles.disclaimerCard, { backgroundColor: colors.surface, borderRadius: radius.xl, ...shadows.card }]}>
          {disclaimerPoints.map((point, index) => (
            <View
              key={index}
              style={[
                styles.pointRow,
                index < disclaimerPoints.length - 1 && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: colors.border,
                },
              ]}
            >
              <View style={[styles.pointIcon, { backgroundColor: colors.dangerLight }]}>
                <Ionicons name="alert-circle" size={18} color={colors.danger} />
              </View>
              <Text style={[typography.body, { color: colors.text, flex: 1 }]}>
                {point}
              </Text>
            </View>
          ))}
        </View>

        <View style={[styles.safetyCard, { backgroundColor: colors.calmLight, borderRadius: radius.xl }]}>
          <Ionicons name="heart" size={22} color={colors.calm} />
          <Text style={[typography.caption, { color: colors.text, flex: 1, marginLeft: spacing.sm }]}>
            {locale === 'he'
              ? 'אם אתם או מישהו שאתם מכירים נמצאים במצב מסוכן, אנא פנו לשירותי חירום או למוקד סיוע מקצועי מיידית.'
              : 'If you or someone you know is in danger, please contact emergency services or a professional crisis helpline immediately.'}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.checkboxRow}
          onPress={() => setAccepted(!accepted)}
          activeOpacity={0.7}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: accepted }}
          accessibilityLabel={locale === 'he' ? 'קראתי והבנתי את ההצהרה' : 'I have read and understood the disclaimer'}
        >
          <View
            style={[
              styles.checkbox,
              {
                borderColor: accepted ? colors.primary : colors.border,
                backgroundColor: accepted ? colors.primary : 'transparent',
                borderRadius: radius.xs,
              },
            ]}
          >
            {accepted && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
          </View>
          <Text style={[typography.body, { color: colors.text, flex: 1, marginLeft: spacing.sm }]}>
            {locale === 'he'
              ? 'קראתי, הבנתי ואני מקבל/ת את התנאים שלעיל'
              : 'I have read, understood, and accept the terms above'}
          </Text>
        </TouchableOpacity>

        <View style={styles.buttonContainer}>
          <Button
            title={locale === 'he' ? 'אני מסכים/ה, המשך' : 'I Agree, Continue'}
            onPress={onAccept}
            variant="primary"
            size="lg"
            fullWidth
            disabled={!accepted}
            icon="arrow-forward"
            testID="button-accept-disclaimer"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    padding: 24,
    paddingBottom: 48,
  },
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disclaimerCard: {
    padding: 4,
    marginBottom: 20,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  pointIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  safetyCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    marginBottom: 24,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    minHeight: 48,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonContainer: {
    marginBottom: 16,
  },
});
