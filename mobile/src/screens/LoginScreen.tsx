import { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../stores/authStore';
import { useAppTheme } from '../theme';
import { useTranslation } from '../i18n';
import { createPressAnimation } from '../theme/animations';

type Mode = 'login' | 'signup' | 'forgot';

export default function LoginScreen() {
  const { colors, typography: typo, spacing, radius, shadows } = useAppTheme();
  const { t, locale } = useTranslation();
  const { login, signUp, resetPassword, isLoading, error, clearError } = useAuthStore();
  const buttonScale = useRef(new Animated.Value(1)).current;
  const { pressIn, pressOut } = createPressAnimation(buttonScale);

  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const switchMode = (newMode: Mode) => {
    setMode(newMode);
    setLocalError('');
    setResetSent(false);
    clearError();
  };

  const validate = (): boolean => {
    if (!email.trim()) {
      setLocalError(locale === 'he' ? 'נא להזין כתובת אימייל' : 'Please enter your email');
      return false;
    }
    if (!/\S+@\S+\.\S+/.test(email.trim())) {
      setLocalError(locale === 'he' ? 'כתובת אימייל לא תקינה' : 'Please enter a valid email');
      return false;
    }
    if (mode !== 'forgot') {
      if (!password) {
        setLocalError(locale === 'he' ? 'נא להזין סיסמה' : 'Please enter your password');
        return false;
      }
      if (password.length < 6) {
        setLocalError(locale === 'he' ? 'הסיסמה חייבת להכיל לפחות 6 תווים' : 'Password must be at least 6 characters');
        return false;
      }
    }
    if (mode === 'signup' && !name.trim()) {
      setLocalError(locale === 'he' ? 'נא להזין שם' : 'Please enter your name');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    setLocalError('');
    clearError();
    if (!validate()) return;

    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else if (mode === 'signup') {
        await signUp(email.trim(), password, name.trim(), locale);
      } else {
        await resetPassword(email.trim());
        setResetSent(true);
      }
    } catch {
    }
  };

  const displayError = localError || error;

  const titles: Record<Mode, string> = {
    login: locale === 'he' ? 'ברוכים הבאים' : 'Welcome Back',
    signup: locale === 'he' ? 'יצירת חשבון' : 'Create Account',
    forgot: locale === 'he' ? 'איפוס סיסמה' : 'Reset Password',
  };

  const subtitles: Record<Mode, string> = {
    login: locale === 'he' ? 'התחברו לחשבון שלכם' : 'Sign in to your account',
    signup: locale === 'he' ? 'הצטרפו ל-Be Closer AI' : 'Join Be Closer AI',
    forgot: locale === 'he' ? 'נשלח לכם קישור לאיפוס הסיסמה' : "We'll send you a link to reset your password",
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={[styles.brandContainer]}>
            <View style={[styles.logoCircle, { backgroundColor: colors.primary, ...shadows.glow }]}>
              <Ionicons name="heart-half" size={36} color="#FFFFFF" />
            </View>
            <Text style={[styles.brandName, { color: colors.primary }]}>
              Be Closer
            </Text>
            <View style={[styles.aiBadge, { backgroundColor: colors.secondary + '20', borderColor: colors.secondary + '40' }]}>
              <Text style={[styles.aiText, { color: colors.secondary }]}>AI</Text>
            </View>
          </View>
          <Text style={[typo.h1, { color: colors.text, textAlign: 'center', marginTop: spacing.xl }]}>
            {titles[mode]}
          </Text>
          <Text style={[typo.body, { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xs }]}>
            {subtitles[mode]}
          </Text>
        </View>

        {resetSent ? (
          <View style={[styles.successBox, { backgroundColor: colors.successLight, borderRadius: radius.md }]}>
            <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            <Text style={[typo.body, { color: colors.success, marginLeft: spacing.sm, flex: 1 }]}>
              {locale === 'he'
                ? 'קישור לאיפוס נשלח לאימייל שלכם. בדקו את תיבת הדואר.'
                : 'Password reset link sent! Check your email inbox.'}
            </Text>
          </View>
        ) : null}

        <View style={styles.form}>
          {mode === 'signup' ? (
            <View style={styles.inputWrapper}>
              <Ionicons
                name="person-outline"
                size={20}
                color={colors.textTertiary}
                style={styles.inputIcon}
              />
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    color: colors.text,
                    borderColor: colors.border,
                    borderRadius: radius.lg,
                  },
                ]}
                placeholder={locale === 'he' ? 'שם מלא' : 'Full Name'}
                placeholderTextColor={colors.textTertiary}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                autoCorrect={false}
                accessibilityLabel={locale === 'he' ? 'שם מלא' : 'Full Name'}
              />
            </View>
          ) : null}

          <View style={styles.inputWrapper}>
            <Ionicons
              name="mail-outline"
              size={20}
              color={colors.textTertiary}
              style={styles.inputIcon}
            />
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  color: colors.text,
                  borderColor: colors.border,
                  borderRadius: radius.lg,
                },
              ]}
              placeholder={locale === 'he' ? 'אימייל' : 'Email'}
              placeholderTextColor={colors.textTertiary}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              accessibilityLabel={locale === 'he' ? 'אימייל' : 'Email'}
            />
          </View>

          {mode !== 'forgot' ? (
            <View style={styles.inputWrapper}>
              <Ionicons
                name="lock-closed-outline"
                size={20}
                color={colors.textTertiary}
                style={styles.inputIcon}
              />
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    color: colors.text,
                    borderColor: colors.border,
                    borderRadius: radius.lg,
                    paddingRight: 48,
                  },
                ]}
                placeholder={locale === 'he' ? 'סיסמה' : 'Password'}
                placeholderTextColor={colors.textTertiary}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                textContentType={mode === 'signup' ? 'newPassword' : 'password'}
                accessibilityLabel={locale === 'he' ? 'סיסמה' : 'Password'}
              />
              <TouchableOpacity
                style={styles.eyeIcon}
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                accessibilityRole="button"
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={colors.textTertiary}
                />
              </TouchableOpacity>
            </View>
          ) : null}

          {displayError ? (
            <View style={[styles.errorBox, { backgroundColor: colors.dangerLight, borderRadius: radius.sm }]}>
              <Ionicons name="alert-circle" size={18} color={colors.danger} />
              <Text style={[typo.caption, { color: colors.danger, marginLeft: spacing.xs, flex: 1 }]}>
                {displayError}
              </Text>
            </View>
          ) : null}

          {mode === 'login' ? (
            <TouchableOpacity
              onPress={() => switchMode('forgot')}
              style={styles.forgotLink}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={[typo.caption, { color: colors.primary }]}>
                {locale === 'he' ? 'שכחתם סיסמה?' : 'Forgot Password?'}
              </Text>
            </TouchableOpacity>
          ) : null}

          <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
            <TouchableOpacity
              style={[
                styles.button,
                {
                  backgroundColor: colors.primary,
                  opacity: isLoading ? 0.7 : 1,
                  borderRadius: radius.lg,
                  ...(!isLoading ? shadows.glow : {}),
                },
              ]}
              onPress={handleSubmit}
              onPressIn={pressIn}
              onPressOut={pressOut}
              disabled={isLoading}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={
                mode === 'login'
                  ? locale === 'he' ? 'התחברות' : 'Sign In'
                  : mode === 'signup'
                    ? locale === 'he' ? 'הרשמה' : 'Sign Up'
                    : locale === 'he' ? 'שלחו קישור' : 'Send Reset Link'
              }
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>
                  {mode === 'login'
                    ? locale === 'he' ? 'התחברות' : 'Sign In'
                    : mode === 'signup'
                      ? locale === 'he' ? 'הרשמה' : 'Sign Up'
                      : locale === 'he' ? 'שלחו קישור' : 'Send Reset Link'}
                </Text>
              )}
            </TouchableOpacity>
          </Animated.View>
        </View>

        <View style={styles.footer}>
          {mode === 'login' ? (
            <TouchableOpacity
              onPress={() => switchMode('signup')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={[typo.body, { color: colors.textSecondary, textAlign: 'center' }]}>
                {locale === 'he' ? 'אין לכם חשבון? ' : "Don't have an account? "}
                <Text style={{ color: colors.primary, fontWeight: '600' }}>
                  {locale === 'he' ? 'הרשמה' : 'Sign Up'}
                </Text>
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => switchMode('login')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={[typo.body, { color: colors.textSecondary, textAlign: 'center' }]}>
                {locale === 'he' ? 'יש לכם חשבון? ' : 'Already have an account? '}
                <Text style={{ color: colors.primary, fontWeight: '600' }}>
                  {locale === 'he' ? 'התחברות' : 'Sign In'}
                </Text>
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  header: {
    alignItems: 'center',
    marginBottom: 36,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandName: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  aiBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  aiText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
  },
  form: {
    width: '100%',
  },
  inputWrapper: {
    marginBottom: 16,
    position: 'relative',
  },
  inputIcon: {
    position: 'absolute',
    left: 16,
    top: 16,
    zIndex: 1,
  },
  input: {
    height: 52,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingLeft: 44,
    fontSize: 16,
  },
  eyeIcon: {
    position: 'absolute',
    right: 16,
    top: 16,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 8,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 24,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: 16,
  },
  button: {
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  footer: {
    marginTop: 32,
    alignItems: 'center',
  },
});
