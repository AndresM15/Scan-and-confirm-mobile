import '../../global.css';

import {
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';

import { AuthProvider, useAuth } from '@/auth/auth-context';
import { DATABASE_NAME, migrate } from '@/db/database';
import { SyncProvider } from '@/scan/sync-context';
import { colors } from '@/theme';

function Loading() {
  return (
    <View className="flex-1 items-center justify-center bg-bg">
      <ActivityIndicator color={colors.cyan} />
    </View>
  );
}

function RootNavigator() {
  const { isLoading, isSignedIn } = useAuth();

  // Mientras se lee la sesión guardada no se decide qué pantalla mostrar
  if (isLoading) return <Loading />;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
        animation: 'fade',
      }}
    >
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="history" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="scan" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="scan-result" />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  // Sin la fuente se usa la del sistema: mejor eso que dejar la app en blanco
  if (!fontsLoaded && !fontError) return <Loading />;

  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrate}>
      <AuthProvider>
        <SyncProvider>
          <RootNavigator />
        </SyncProvider>
        <StatusBar style="light" />
      </AuthProvider>
    </SQLiteProvider>
  );
}
