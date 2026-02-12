import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, View, Platform } from 'react-native';
import { useAuthStore } from './src/stores/authStore';
import { useThemeStore } from './src/stores/themeStore';
import { useTranslation } from './src/i18n';
import { lightColors, darkColors } from './src/theme';

import LoginScreen from './src/screens/LoginScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import CoupleOnboardingScreen from './src/screens/CoupleOnboardingScreen';
import HomeScreen from './src/screens/HomeScreen';
import ConflictSessionScreen from './src/screens/ConflictSessionScreen';
import QuestionFlowScreen from './src/screens/QuestionFlowScreen';
import SessionSummaryScreen from './src/screens/SessionSummaryScreen';
import BreakScreen from './src/screens/BreakScreen';
import ReportScreen from './src/screens/ReportScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import SessionDetailScreen from './src/screens/SessionDetailScreen';
import TrainingScreen from './src/screens/TrainingScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import KnowledgeScreen from './src/screens/KnowledgeScreen';
import PrivacyScreen from './src/screens/PrivacyScreen';
import DevDiagnosticsScreen from './src/screens/DevDiagnosticsScreen';
import SessionSetupScreen from './src/screens/SessionSetupScreen';
import TherapistCollaborationScreen from './src/screens/TherapistCollaborationScreen';
import DisclaimerScreen from './src/screens/DisclaimerScreen';
import TermsScreen from './src/screens/TermsScreen';

import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_ICONS: Record<string, { active: IoniconsName; inactive: IoniconsName }> = {
  HomeTab: { active: 'home', inactive: 'home-outline' },
  HistoryTab: { active: 'time', inactive: 'time-outline' },
  TrainingTab: { active: 'fitness', inactive: 'fitness-outline' },
  KnowledgeTab: { active: 'book', inactive: 'book-outline' },
  SettingsTab: { active: 'settings', inactive: 'settings-outline' },
};

function HomeTabs() {
  const isDark = useThemeStore((s) => s.isDark);
  const colors = isDark ? darkColors : lightColors;
  const { t } = useTranslation();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.tabBarBorder,
          borderTopWidth: 0.5,
          height: Platform.OS === 'ios' ? 88 : 64,
          paddingBottom: Platform.OS === 'ios' ? 28 : 8,
          paddingTop: 8,
          ...(Platform.OS === 'ios' ? {
            position: 'absolute' as const,
            shadowColor: '#0F1226',
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: 0.06,
            shadowRadius: 12,
          } : {
            elevation: 8,
          }),
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600' as const,
          letterSpacing: 0.2,
        },
        headerStyle: {
          backgroundColor: colors.surface,
          ...(Platform.OS === 'ios' ? {
            shadowColor: 'transparent',
          } : {
            elevation: 0,
          }),
        },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerTitleStyle: {
          fontWeight: '700' as const,
          fontSize: 18,
          letterSpacing: -0.2,
        },
        tabBarIcon: ({ focused, color, size }) => {
          const icons = TAB_ICONS[route.name];
          return (
            <Ionicons
              name={focused ? icons.active : icons.inactive}
              size={22}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          title: t('common.home'),
          headerShown: false,
        }}
      />
      <Tab.Screen
        name="HistoryTab"
        component={HistoryScreen}
        options={{
          title: t('common.history'),
        }}
      />
      <Tab.Screen
        name="TrainingTab"
        component={TrainingScreen}
        options={{
          title: t('training.title'),
        }}
      />
      <Tab.Screen
        name="KnowledgeTab"
        component={KnowledgeScreen}
        options={{
          title: t('knowledge.title'),
          headerShown: false,
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{
          title: t('common.settings'),
        }}
      />
    </Tab.Navigator>
  );
}

function AppNavigator() {
  const user = useAuthStore((s) => s.user);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const initializeAuth = useAuthStore((s) => s.initializeAuth);
  const justSignedUp = useAuthStore((s) => s.justSignedUp);
  const clearJustSignedUp = useAuthStore((s) => s.clearJustSignedUp);
  const refreshUser = useAuthStore((s) => s.refreshUser);
  const isDark = useThemeStore((s) => s.isDark);
  const colors = isDark ? darkColors : lightColors;
  const { t } = useTranslation();
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  const [showQuestionnaire, setShowQuestionnaire] = useState(false);
  const [disclaimerAccepted, setDisclaimerAccepted] = useState<boolean | null>(null);

  useEffect(() => {
    const unsubscribe = initializeAuth();
    return unsubscribe;
  }, []);

  useEffect(() => {
    AsyncStorage.getItem('onboarded').then((val: string | null) => {
      setOnboarded(val === 'true');
    });
    AsyncStorage.getItem('disclaimerAccepted').then((val: string | null) => {
      setDisclaimerAccepted(val === 'true');
    });
  }, []);

  useEffect(() => {
    if (justSignedUp && user) {
      setShowQuestionnaire(true);
    }
  }, [justSignedUp, user]);

  const completeOnboarding = () => {
    setOnboarded(true);
    AsyncStorage.setItem('onboarded', 'true');
  };

  const handleDisclaimerAccept = () => {
    setDisclaimerAccepted(true);
    AsyncStorage.setItem('disclaimerAccepted', 'true');
  };

  const handleQuestionnaireComplete = async () => {
    setShowQuestionnaire(false);
    clearJustSignedUp();
    await refreshUser();
  };

  if (!isInitialized || onboarded === null || disclaimerAccepted === null) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!user && !onboarded) {
    return (
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Onboarding">
            {(props) => (
              <OnboardingScreen {...props} onComplete={completeOnboarding} />
            )}
          </Stack.Screen>
        </Stack.Navigator>
        <StatusBar style={isDark ? 'light' : 'dark'} />
      </NavigationContainer>
    );
  }

  if (!user) {
    return (
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Login" component={LoginScreen} />
        </Stack.Navigator>
        <StatusBar style={isDark ? 'light' : 'dark'} />
      </NavigationContainer>
    );
  }

  if (!disclaimerAccepted) {
    return (
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Disclaimer">
            {() => <DisclaimerScreen onAccept={handleDisclaimerAccept} />}
          </Stack.Screen>
        </Stack.Navigator>
        <StatusBar style={isDark ? 'light' : 'dark'} />
      </NavigationContainer>
    );
  }

  if (showQuestionnaire) {
    return (
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Questionnaire">
            {() => (
              <CoupleOnboardingScreen
                mode="create"
                onComplete={handleQuestionnaireComplete}
              />
            )}
          </Stack.Screen>
        </Stack.Navigator>
        <StatusBar style={isDark ? 'light' : 'dark'} />
      </NavigationContainer>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.surface,
          },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
          headerTitleStyle: {
            fontWeight: '700',
            fontSize: 18,
            letterSpacing: -0.2,
          },
        }}
      >
        <Stack.Screen
          name="Main"
          component={HomeTabs}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="SessionSetup"
          component={SessionSetupScreen}
          options={{ title: t('sessionSetup.title') }}
        />
        <Stack.Screen
          name="ConflictSession"
          component={ConflictSessionScreen}
          options={{ title: t('conflict.sessionTitle') }}
        />
        <Stack.Screen
          name="QuestionFlow"
          component={QuestionFlowScreen}
          options={{ title: t('flow.standard_name') }}
        />
        <Stack.Screen
          name="SessionSummary"
          component={SessionSummaryScreen}
          options={{ title: t('report.title') }}
        />
        <Stack.Screen
          name="Break"
          component={BreakScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Report"
          component={ReportScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="SessionDetail"
          options={{ title: t('history.sessionDetails') }}
        >
          {(props: any) => <SessionDetailScreen {...props} />}
        </Stack.Screen>
        <Stack.Screen
          name="Privacy"
          component={PrivacyScreen}
          options={{ title: t('privacy.title') }}
        />
        <Stack.Screen
          name="Terms"
          component={TermsScreen}
          options={{ title: t('legal.termsTitle') }}
        />
        <Stack.Screen
          name="DevDiagnostics"
          component={DevDiagnosticsScreen}
          options={{ title: 'Dev Diagnostics' }}
        />
        <Stack.Screen
          name="TherapistCollaboration"
          component={TherapistCollaborationScreen}
          options={{ title: t('therapist.title') }}
        />
        <Stack.Screen
          name="EditQuestionnaire"
          options={{ title: t('settings.editQuestionnaire') }}
        >
          {(props) => (
            <CoupleOnboardingScreen
              mode="edit"
              onComplete={() => props.navigation.goBack()}
            />
          )}
        </Stack.Screen>
      </Stack.Navigator>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppNavigator />
    </SafeAreaProvider>
  );
}
