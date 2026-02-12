import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Linking,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '../stores/themeStore';
import { useI18nStore } from '../stores/i18nStore';

const CRISIS_RESOURCES = {
  en: [
    { name: 'National Domestic Violence Hotline', phone: '1-800-799-7233', url: 'https://www.thehotline.org' },
    { name: 'Crisis Text Line', phone: 'Text HOME to 741741', url: 'https://www.crisistextline.org' },
    { name: 'National Suicide Prevention Lifeline', phone: '988', url: 'https://988lifeline.org' },
  ],
  he: [
    { name: 'ער"ן - עזרה ראשונה נפשית', phone: '1201', url: 'https://www.eran.org.il' },
    { name: 'קו חירום לנשים מוכות', phone: '1-800-353-300', url: '' },
    { name: 'עמותת נט"ל', phone: '*6195', url: 'https://natal.org.il' },
  ],
};

interface SafetyEscalationModalProps {
  visible: boolean;
  onPause: () => void;
  onDismiss: () => void;
  riskLevel: 'warning' | 'critical';
}

export default function SafetyEscalationModal({
  visible,
  onPause,
  onDismiss,
  riskLevel,
}: SafetyEscalationModalProps) {
  const colors = useThemeStore((s) => s.colors);
  const { t, language } = useI18nStore();
  const isRTL = language === 'he';

  const resources = CRISIS_RESOURCES[language] || CRISIS_RESOURCES.en;
  const isCritical = riskLevel === 'critical';

  const handleCallResource = (phone: string) => {
    const cleaned = phone.replace(/[^0-9*#]/g, '');
    if (cleaned) {
      Linking.openURL(`tel:${cleaned}`);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <View style={[styles.modal, { backgroundColor: colors.surface }]}>
          <View style={[styles.header, { backgroundColor: isCritical ? colors.danger + '15' : colors.warning + '15' }]}>
            <Ionicons
              name={isCritical ? 'alert-circle' : 'warning'}
              size={32}
              color={isCritical ? colors.danger : colors.warning}
            />
            <Text style={[styles.title, { color: isCritical ? colors.danger : colors.text }]}>
              {t('legal.safetyTitle')}
            </Text>
          </View>

          <Text style={[styles.message, { color: colors.textSecondary }, isRTL && styles.textRTL]}>
            {t('legal.safetyMessage')}
          </Text>

          {isCritical && (
            <View style={[styles.resourcesSection, { borderColor: colors.border }]}>
              <Text style={[styles.resourcesTitle, { color: colors.text }, isRTL && styles.textRTL]}>
                {t('safety.crisisResources')}
              </Text>
              {resources.map((resource, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[styles.resourceRow, isRTL && styles.resourceRowRTL]}
                  onPress={() => handleCallResource(resource.phone)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="call-outline" size={18} color={colors.primary} />
                  <View style={[styles.resourceInfo, isRTL && { alignItems: 'flex-end' }]}>
                    <Text style={[styles.resourceName, { color: colors.text }]}>
                      {resource.name}
                    </Text>
                    <Text style={[styles.resourcePhone, { color: colors.primary }]}>
                      {resource.phone}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <TouchableOpacity
            style={[styles.pauseButton, { backgroundColor: isCritical ? colors.danger : colors.warning }]}
            onPress={onPause}
            activeOpacity={0.8}
          >
            <Ionicons name="pause-circle" size={20} color="#FFFFFF" />
            <Text style={styles.pauseText}>
              {t('legal.safetyPause')}
            </Text>
          </TouchableOpacity>

          {!isCritical && (
            <TouchableOpacity
              style={styles.dismissButton}
              onPress={onDismiss}
              activeOpacity={0.7}
            >
              <Text style={[styles.dismissText, { color: colors.textSecondary }]}>
                {t('legal.safetyDismiss')}
              </Text>
            </TouchableOpacity>
          )}

          {isCritical && (
            <Text style={[styles.criticalNote, { color: colors.textTertiary }]}>
              {t('safety.criticalNote')}
            </Text>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modal: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 20,
    overflow: 'hidden',
  },
  header: {
    alignItems: 'center',
    padding: 20,
    gap: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
    paddingHorizontal: 20,
    paddingVertical: 16,
    textAlign: 'center',
  },
  textRTL: {
    textAlign: 'right',
  },
  resourcesSection: {
    marginHorizontal: 20,
    marginBottom: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  resourcesTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  resourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  resourceRowRTL: {
    flexDirection: 'row-reverse',
  },
  resourceInfo: {
    flex: 1,
  },
  resourceName: {
    fontSize: 13,
    fontWeight: '600',
  },
  resourcePhone: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  pauseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: 20,
    marginBottom: 12,
    paddingVertical: 14,
    borderRadius: 12,
  },
  pauseText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  dismissButton: {
    alignItems: 'center',
    paddingVertical: 12,
    marginBottom: 8,
  },
  dismissText: {
    fontSize: 14,
    fontWeight: '500',
  },
  criticalNote: {
    fontSize: 11,
    textAlign: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    lineHeight: 16,
  },
});
