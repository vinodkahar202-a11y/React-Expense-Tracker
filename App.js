import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  AppState,
} from 'react-native';
import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ErrorBoundary from './src/core/components/ErrorBoundary';
import { setSessionExpiredHandler } from './src/core/api/apiClient';
import { COLORS, RADIUS } from './src/theme/tokens';

import { getToken } from './src/services/session';
import { getDB } from './src/db/database';
import { syncExpenses, startAutoSyncListener } from './src/services/sync';

import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import ExpenseFormScreen from './src/screens/ExpenseFormScreen';
import ExpenseListScreen from './src/screens/ExpenseListScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import {
  initMonitoring,
  wrapRootApp,
  setMonitoringUser,
} from './src/core/monitoring/sentry';

initMonitoring();

const Stack = createNativeStackNavigator();

// Global ref for push notifications & deep-link navigation
export const navigationRef = createNavigationContainerRef();

const SYNC_COOLDOWN_MS = 30 * 1000;

/* =========================================================
   BRANDED SPLASH & BOOT ERROR VIEWS
========================================================= */

const SplashView = () => (
  <View style={styles.splashContainer}>
    <StatusBar barStyle="light-content" backgroundColor={COLORS.heroBg} />

    <View style={styles.splashLogoBox}>
      <Text style={styles.splashLogoSymbol}>₹</Text>
    </View>

    <Text style={styles.splashTitle}>Smart Expense</Text>
    <Text style={styles.splashSubtitle}>OFFLINE-FIRST EXPENSE MANAGER</Text>

    <ActivityIndicator
      color={COLORS.accent}
      size="small"
      style={styles.splashLoader}
    />
  </View>
);

const BootErrorView = ({ message, onRetry }) => (
  <View style={styles.errorContainer}>
    <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

    <View style={styles.errorIconCircle}>
      <Text style={styles.errorIconText}>!</Text>
    </View>

    <Text style={styles.errorTitle}>Unable to start app</Text>
    <Text style={styles.errorSubtitle}>
      {message || 'Local storage could not be initialized. Please retry.'}
    </Text>

    <TouchableOpacity
      style={styles.retryButton}
      activeOpacity={0.8}
      onPress={onRetry}
    >
      <Text style={styles.retryButtonText}>Try Again</Text>
    </TouchableOpacity>
  </View>
);

/* =========================================================
   ROOT APP
========================================================= */

function App() {
  const [bootState, setBootState] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [bootError, setBootError] = useState('');
  const [loggedIn, setLoggedIn] = useState(false);
  const [refresh, setRefresh] = useState(0);

  const lastSyncRef = useRef(0);
  const appStateRef = useRef(AppState.currentState);

  const handleChanged = useCallback(() => {
    setRefresh(prev => prev + 1);
  }, []);

  const triggerSilentSync = useCallback(
    (force = false) => {
      const now = Date.now();
      if (!force && now - lastSyncRef.current < SYNC_COOLDOWN_MS) {
        return;
      }
      lastSyncRef.current = now;
      syncExpenses({ silent: true })
        .then(count => {
          if (count > 0) {
            handleChanged();
          }
        })
        .catch(() => {
          // Offline ya temporary network issue — user ka local data safe hai
        });
    },
    [handleChanged],
  );

  const bootstrapApp = useCallback(async () => {
    setBootState('loading');
    setBootError('');

    try {
      await getDB();
      const token = await getToken();
      const hasSession = Boolean(token);

      setLoggedIn(hasSession);
      setBootState('ready');

      if (hasSession) {
        triggerSilentSync(true);
      }
    } catch (e) {
      setBootError(e?.message || 'Database initialization failed.');
      setBootState('error');
    }
  }, [triggerSilentSync]);

  // Initial App Boot + Global 401 Session Expiry Listener
  useEffect(() => {
    bootstrapApp();

    setSessionExpiredHandler(() => {
      setMonitoringUser(null);
      setLoggedIn(false);
    });

    return () => {
      setSessionExpiredHandler(null);
    };
  }, [bootstrapApp]);

  // Internet offline -> online aate hi pending expenses auto-sync honge
  useEffect(() => {
    if (!loggedIn) return undefined;

    const unsubscribeNetInfo = startAutoSyncListener(() => {
      handleChanged();
    });

    return () => unsubscribeNetInfo();
  }, [loggedIn, handleChanged]);

  // Auto silent sync when app returns to foreground
  useEffect(() => {
    if (!loggedIn) return undefined;

    const subscription = AppState.addEventListener('change', nextState => {
      const wasBackground =
        appStateRef.current === 'background' ||
        appStateRef.current === 'inactive';

      if (wasBackground && nextState === 'active') {
        triggerSilentSync(false);
      }
      appStateRef.current = nextState;
    });

    return () => subscription.remove();
  }, [loggedIn, triggerSilentSync]);

  const handleLoggedIn = useCallback(() => {
    setLoggedIn(true);
    triggerSilentSync(true);
  }, [triggerSilentSync]);

  const handleLogout = useCallback(() => {
    lastSyncRef.current = 0;
    setMonitoringUser(null);
    setLoggedIn(false);
  }, []);

  return (
    <SafeAreaProvider>
      <ErrorBoundary onReset={bootstrapApp}>
        {bootState === 'loading' ? (
          <SplashView />
        ) : bootState === 'error' ? (
          <BootErrorView message={bootError} onRetry={bootstrapApp} />
        ) : (
          <>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

            <NavigationContainer ref={navigationRef}>
              <Stack.Navigator
                screenOptions={{
                  headerStyle: { backgroundColor: COLORS.bg },
                  headerTintColor: COLORS.textPrimary,
                  headerShadowVisible: false,
                  headerBackTitleVisible: false,
                  headerTitleStyle: {
                    fontSize: 17,
                    fontWeight: '700',
                    color: COLORS.textPrimary,
                  },
                  contentStyle: { backgroundColor: COLORS.bg },
                  animation: 'slide_from_right',
                }}
              >
                {!loggedIn ? (
                  <>
                    <Stack.Screen
                      name="Login"
                      options={{ headerShown: false }}
                    >
                      {props => (
                        <LoginScreen {...props} onLoggedIn={handleLoggedIn} />
                      )}
                    </Stack.Screen>

                    <Stack.Screen
                      name="Register"
                      options={{ title: 'Create Account' }}
                      component={RegisterScreen}
                    />
                  </>
                ) : (
                  <>
                    <Stack.Screen
                      name="Dashboard"
                      options={{ headerShown: false }}
                    >
                      {props => (
                        <DashboardScreen
                          {...props}
                          refreshKey={refresh}
                          onLogout={handleLogout}
                          onChanged={handleChanged}
                        />
                      )}
                    </Stack.Screen>

                    <Stack.Screen
                      name="ExpenseForm"
                      options={{ title: 'Expense' }}
                    >
                      {props => (
                        <ExpenseFormScreen
                          {...props}
                          onChanged={handleChanged}
                        />
                      )}
                    </Stack.Screen>

                    <Stack.Screen
                      name="ExpenseList"
                      options={{ title: 'All Expenses' }}
                    >
                      {props => (
                        <ExpenseListScreen
                          {...props}
                          refreshKey={refresh}
                          onChanged={handleChanged}
                        />
                      )}
                    </Stack.Screen>

                    <Stack.Screen
                      name="Profile"
                      options={{ title: 'User Profile' }}
                      component={ProfileScreen}
                    />
                  </>
                )}
              </Stack.Navigator>
            </NavigationContainer>
          </>
        )}
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

/* =========================================================
   STYLES
========================================================= */

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.heroBg,
    paddingHorizontal: 24,
  },
  splashLogoBox: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  splashLogoSymbol: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.accent,
  },
  splashTitle: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: '#FFFFFF',
  },
  splashSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
    color: '#94A3B8',
    marginTop: 6,
  },
  splashLoader: {
    marginTop: 28,
  },

  /* BOOT ERROR */
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.bg,
    paddingHorizontal: 28,
  },
  errorIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  errorIconText: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.dangerText,
  },
  errorTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  errorSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: COLORS.heroBg,
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default wrapRootApp(App);