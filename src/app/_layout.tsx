import '../../global.css';

import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';

import { AuthProvider, useAuth } from '@/auth/auth-context';
import { DATABASE_NAME, migrate } from '@/db/database';
import { SyncProvider } from '@/scan/sync-context';

function RootNavigator() {
  const { isLoading, isSignedIn } = useAuth();

  // Mientras se lee la sesión guardada no se decide qué pantalla mostrar
  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="scan" />
        <Stack.Screen name="scan-result" options={{ gestureEnabled: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrate}>
      <AuthProvider>
        <SyncProvider>
          <RootNavigator />
        </SyncProvider>
        <StatusBar style="dark" />
      </AuthProvider>
    </SQLiteProvider>
  );
}
