import React from 'react';
import { NavigationContainer, type Theme as NavTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { LoadingState } from '../components/LoadingState';
import { colors } from '../theme';
import type { AppStackParamList, AuthStackParamList } from './types';

import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { VerifyScreen } from '../screens/VerifyScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { TaskSelectionScreen } from '../screens/TaskSelectionScreen';
import { HomeScreen } from '../screens/HomeScreen';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();

const navTheme: NavTheme = {
  dark: false,
  colors: {
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    notification: colors.primary,
  },
};

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }} initialRouteName="Login">
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
      <AuthStack.Screen name="Verify" component={VerifyScreen} />
    </AuthStack.Navigator>
  );
}

function AppNavigator({ profileComplete }: { profileComplete: boolean }) {
  return (
    <AppStack.Navigator
      screenOptions={{ headerShown: false }}
      initialRouteName={profileComplete ? 'Home' : 'Profile'}
    >
      <AppStack.Screen name="Profile" component={ProfileScreen} />
      <AppStack.Screen name="TaskSelection" component={TaskSelectionScreen} />
      <AppStack.Screen name="Home" component={HomeScreen} />
    </AppStack.Navigator>
  );
}

export function RootNavigator() {
  const { token, isBootstrapping, profileComplete } = useAuth();

  if (isBootstrapping) {
    return <LoadingState message="Getting things ready…" />;
  }

  return (
    <NavigationContainer theme={navTheme}>
      {token ? <AppNavigator profileComplete={profileComplete} /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
