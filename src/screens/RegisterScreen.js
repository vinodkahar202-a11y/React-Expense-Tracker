import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  Alert,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Field, Button } from '../components/UI';
import { register } from '../services/auth';
import { getErrorMessage } from '../services/api';
import { COLORS, RADIUS, SHADOWS } from '../theme/tokens';

export default function RegisterScreen({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const passwordValid = password.length >= 8;
  const passwordsMatch = useMemo(
    () => confirm.length > 0 && password === confirm,
    [password, confirm],
  );

  const handleSubmit = async () => {
    const cleanName = name.trim();
    const cleanEmail = email.trim();

    if (cleanName.length < 5) {
      return Alert.alert('Validation', 'Name must be at least 5 characters.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return Alert.alert('Validation', 'Please enter a valid email address.');
    }
    if (password.length < 8) {
      return Alert.alert(
        'Validation',
        'Password must be at least 8 characters.',
      );
    }
    if (password !== confirm) {
      return Alert.alert('Validation', 'Passwords do not match.');
    }

    setLoading(true);
    try {
      const data = await register(cleanName, cleanEmail, password);
      Alert.alert(
        data?.offline ? 'Account Saved Offline' : 'Account Created',
        data?.message ||
          (data?.offline
            ? 'Your account is saved on this device and will sync automatically when the server is available.'
            : 'Registration successful. You can now sign in.'),
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (e) {
      Alert.alert(
        'Registration Failed',
        await getErrorMessage(e, 'Unable to register.'),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* HEADER */}
          <View style={styles.header}>
            <Text style={styles.eyebrow}>NEW ACCOUNT</Text>
            <Text style={styles.title}>Create your account</Text>
            <Text style={styles.subtitle}>
              Track expenses offline and sync securely whenever you&apos;re online.
            </Text>
          </View>

          {/* FORM CARD */}
          <View style={styles.card}>
            <Field
              label="Full Name *"
              value={name}
              onChangeText={setName}
              placeholder="Minimum 5 characters"
              autoCapitalize="words"
            />

            <Field
              label="Email Address *"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              placeholder="you@example.com"
            />

            <View style={styles.passwordWrapper}>
              <Field
                label="Password *"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholder="Minimum 8 characters"
                style={styles.passwordInput}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(prev => !prev)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.toggleBtn}
              >
                <Text style={styles.toggleText}>
                  {showPassword ? 'Hide' : 'Show'}
                </Text>
              </TouchableOpacity>
            </View>

            <Field
              label="Confirm Password *"
              value={confirm}
              onChangeText={setConfirm}
              secureTextEntry={!showPassword}
              placeholder="Re-enter your password"
            />

            {/* LIVE PASSWORD CHECKLIST */}
            {(password.length > 0 || confirm.length > 0) && (
              <View style={styles.checklist}>
                <Text
                  style={[
                    styles.checkItem,
                    passwordValid && styles.checkItemPassed,
                  ]}
                >
                  {passwordValid ? '✓' : '•'} At least 8 characters
                </Text>
                {confirm.length > 0 && (
                  <Text
                    style={[
                      styles.checkItem,
                      passwordsMatch
                        ? styles.checkItemPassed
                        : styles.checkItemError,
                    ]}
                  >
                    {passwordsMatch ? '✓ Passwords match' : '✕ Passwords do not match'}
                  </Text>
                )}
              </View>
            )}

            <Button
              title="Create Account"
              onPress={handleSubmit}
              loading={loading}
            />
          </View>

          {/* BACK TO LOGIN */}
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            activeOpacity={0.75}
            style={styles.footerLink}
          >
            <Text style={styles.footerText}>
              Already have an account?{' '}
              <Text style={styles.footerTextAccent}>Sign In</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 32,
  },
  header: {
    marginBottom: 20,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: COLORS.accentDark,
    marginBottom: 6,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 6,
    lineHeight: 20,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  passwordWrapper: {
    position: 'relative',
  },
  passwordInput: {
    paddingRight: 60,
  },
  toggleBtn: {
    position: 'absolute',
    right: 14,
    top: 39,
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.accentDark,
  },
  checklist: {
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    gap: 4,
  },
  checkItem: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  checkItemPassed: {
    color: COLORS.successText,
  },
  checkItemError: {
    color: COLORS.dangerText,
  },
  footerLink: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  footerTextAccent: {
    fontWeight: '700',
    color: COLORS.accentDark,
  },
});