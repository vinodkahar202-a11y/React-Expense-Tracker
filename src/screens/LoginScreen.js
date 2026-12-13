import React, { useState } from 'react';
import {
  View,
  Text,
  Alert,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Field, Button } from '../components/UI';
import { login } from '../services/auth';
import { getErrorMessage } from '../services/api';
import { COLORS, RADIUS, SHADOWS } from '../theme/tokens';

export default function LoginScreen({ navigation, onLoggedIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const cleanEmail = email.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return Alert.alert('Validation', 'Please enter a valid email address.');
    }
    if (!password) {
      return Alert.alert('Validation', 'Please enter your password.');
    }

    setLoading(true);
    try {
      const result = await login(cleanEmail, password);
      if (result?.offline) {
        Alert.alert(
          'Offline Mode',
          result.message || 'Signed in offline. Data will sync automatically when server is reachable.',
        );
      }
      onLoggedIn();
    } catch (e) {
      Alert.alert('Login Failed', await getErrorMessage(e, 'Unable to login.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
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
          {/* BRAND HEADER */}
          <View style={styles.brandBlock}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoSymbol}>₹</Text>
            </View>
            <Text style={styles.brandEyebrow}>SMART EXPENSE TRACKER</Text>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>
              Sign in to manage and sync your expenses across devices.
            </Text>
          </View>

          {/* LOGIN CARD */}
          <View style={styles.card}>
            <Field
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="you@example.com"
            />

            <View style={styles.passwordWrapper}>
              <Field
                label="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholder="Enter your password"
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

            <Button title="Sign In" onPress={handleSubmit} loading={loading} />

            <View style={styles.offlineHintBox}>
              <View style={styles.offlineDot} />
              <Text style={styles.offlineHintText}>
                Offline-first: Previously signed-in accounts work without internet.
              </Text>
            </View>
          </View>

          {/* REGISTER LINK */}
          <TouchableOpacity
            onPress={() => navigation.navigate('Register')}
            activeOpacity={0.75}
            style={styles.footerLink}
          >
            <Text style={styles.footerText}>
              Don&apos;t have an account?{' '}
              <Text style={styles.footerTextAccent}>Create Account</Text>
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
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 28,
  },
  brandBlock: {
    marginBottom: 24,
  },
  logoBadge: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: COLORS.heroBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    ...SHADOWS.hero,
  },
  logoSymbol: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.accent,
  },
  brandEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: COLORS.accentDark,
    marginBottom: 6,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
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
  offlineHintBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 16,
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  offlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.accent,
    marginRight: 8,
  },
  offlineHintText: {
    flex: 1,
    fontSize: 11,
    color: COLORS.textSecondary,
    lineHeight: 16,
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