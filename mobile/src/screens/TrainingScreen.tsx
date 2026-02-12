import { View, Text, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAppTheme } from '../theme';
import { useTranslation } from '../i18n';
import { useSubscriptionStore } from '../stores/subscriptionStore';
import { ScreenWrapper, Card, Button } from '../components/ui';
import { loadRepairTasks, RepairTask } from '../engine/contentLoader';

type Props = {
  navigation: NativeStackNavigationProp<any>;
};

export default function TrainingScreen({ navigation }: Props) {
  const { colors, spacing, typography, radius } = useAppTheme();
  const { t } = useTranslation();
  const checkEntitlement = useSubscriptionStore((s) => s.checkEntitlement);

  const repairTasks = loadRepairTasks();

  const handleExercisePress = (task: RepairTask) => {
    if (task.premium && !checkEntitlement('advanced_exercises')) {
      Alert.alert(
        t('profile.upgradeTitle'),
        t('training.premiumFeature'),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('subscription.upgrade'),
            onPress: () => navigation.navigate('Main', { screen: 'SettingsTab' }),
          },
        ],
      );
      return;
    }
  };

  const renderSection = (title: string, tasks: RepairTask[]) => (
    <View style={{ marginBottom: spacing.lg }}>
      <Text
        style={[
          typography.h3,
          { color: colors.text, marginBottom: spacing.sm },
        ]}
      >
        {title}
      </Text>
      {tasks.map((task) => {
        const isLocked = task.premium && !checkEntitlement('advanced_exercises');
        return (
          <Card
            key={task.id}
            variant="outlined"
            style={{ marginBottom: spacing.sm, opacity: isLocked ? 0.7 : 1 }}
          >
            <View style={styles.exerciseRow}>
              <View style={styles.exerciseContent}>
                <View style={styles.titleRow}>
                  <Text style={[typography.bodyBold, { color: colors.text, flex: 1 }]}>
                    {t(task.title_key)}
                  </Text>
                  {isLocked && (
                    <Ionicons name="lock-closed" size={16} color={colors.textTertiary} />
                  )}
                </View>
                <Text
                  style={[
                    typography.caption,
                    { color: colors.textSecondary, marginTop: 2 },
                  ]}
                >
                  {t(task.desc_key)}
                </Text>
                <View style={[styles.metaRow, { marginTop: spacing.sm }]}>
                  <Ionicons name="time-outline" size={14} color={colors.textTertiary} />
                  <Text style={[styles.metaText, { color: colors.textTertiary }]}>
                    {task.duration_minutes} min
                  </Text>
                </View>
              </View>
            </View>
            <Button
              title={isLocked ? t('training.locked') : t('training.startExercise')}
              onPress={() => handleExercisePress(task)}
              variant={isLocked ? 'ghost' : 'outline'}
              size="sm"
              icon={isLocked ? 'lock-closed' : 'play'}
              fullWidth
            />
          </Card>
        );
      })}
    </View>
  );

  return (
    <ScreenWrapper scroll>
      <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.xs }]}>
        {t('training.title')}
      </Text>
      <Text
        style={[
          typography.body,
          { color: colors.textSecondary, marginBottom: spacing.lg },
        ]}
      >
        {t('training.subtitle')}
      </Text>

      {renderSection(t('training.dailyPractice'), repairTasks.daily)}
      {renderSection(t('training.weeklyCheckin'), repairTasks.weekly)}
      {renderSection(t('training.monthlyReflection'), repairTasks.monthly)}

      <View style={{ height: spacing.xl }} />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  exerciseRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  exerciseContent: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '500',
  },
});
