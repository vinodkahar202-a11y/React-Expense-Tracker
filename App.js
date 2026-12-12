
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  StatusBar,
} from 'react-native';

import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { getToken } from './src/services/session';
import { getDB } from './src/db/database';

import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import ExpenseFormScreen from './src/screens/ExpenseFormScreen';
import ExpenseListScreen from './src/screens/ExpenseListScreen';
import ProfileScreen from './src/screens/ProfileScreen';

import { syncExpenses } from './src/services/sync';

const Stack = createNativeStackNavigator();

export default function App() {
  const [ready, setReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        await getDB();

        await new Promise(resolve => setTimeout(resolve, 2000));

        const token = await getToken();

        setLoggedIn(!!token);

        if (token) {
          syncExpenses().catch(() => {});
        }
      } catch (e) {
        console.warn('App initialization:', e);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const changed = () => setRefresh(x => x + 1);

  return (
    <SafeAreaProvider>

      <StatusBar
        barStyle="dark-content"
        backgroundColor="#F3F7F4"
      />

      {!ready ? (
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#F3F7F4',
          }}
        >
          <Text
            style={{
              fontSize: 28,
              fontWeight: '900',
              color: '#14532D',
            }}
          >
            Smart Expense
          </Text>

          <ActivityIndicator
            color="#15803D"
            size="large"
            style={{ marginTop: 18 }}
          />
        </View>
      ) : (
        <NavigationContainer>

          <Stack.Navigator
            screenOptions={{
              headerStyle: {
                backgroundColor: '#F3F7F4',
              },
              headerTintColor: '#14532D',
              headerTitleStyle: {
                fontWeight: '800',
              },
              contentStyle: {
                backgroundColor: '#F3F7F4',
              },
            }}
          >

            {!loggedIn ? (
              <>
                <Stack.Screen
                  name="Login"
                  options={{ headerShown: false }}
                >
                  {p => (
                    <LoginScreen
                      {...p}
                      onLoggedIn={() => setLoggedIn(true)}
                    />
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
                  {p => (
                    <DashboardScreen
                      {...p}
                      onLogout={() => setLoggedIn(false)}
                      onChanged={changed}
                    />
                  )}
                </Stack.Screen>

                <Stack.Screen
                  name="ExpenseForm"
                  options={{ title: 'Expense' }}
                >
                  {p => (
                    <ExpenseFormScreen
                      {...p}
                      onChanged={changed}
                    />
                  )}
                </Stack.Screen>

                <Stack.Screen
                  name="ExpenseList"
                  options={{ title: 'All Expenses' }}
                >
                  {p => (
                    <ExpenseListScreen
                      {...p}
                      onChanged={changed}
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
      )}

    </SafeAreaProvider>
  );
}
