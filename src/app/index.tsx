import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { checkBackend, type BackendStatus } from '@/api/health';
import { useAuth } from '@/auth/auth-context';
import { Button } from '@/components/button';

// Inicio temporal: se reemplazará por el estado del día en la fase 6
export default function HomeScreen() {
  const { user, signOut } = useAuth();
  const [status, setStatus] = useState<BackendStatus | null>(null);

  useEffect(() => {
    let active = true;
    checkBackend().then((result) => {
      if (active) setStatus(result);
    });
    return () => {
      active = false;
    };
  }, []);

  const retry = useCallback(async () => {
    setStatus(null);
    setStatus(await checkBackend());
  }, []);

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <View className="flex-1 justify-center gap-6 px-6">
        <View className="gap-1">
          <Text className="text-base text-slate-500">Hola,</Text>
          <Text className="text-3xl font-bold text-slate-900">
            {user?.name ?? user?.email}
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          {status === null ? (
            <ActivityIndicator />
          ) : (
            <Text
              className={`font-semibold ${status.ok ? 'text-green-700' : 'text-red-700'}`}
            >
              {status.ok ? 'Conectado al backend' : status.reason}
            </Text>
          )}
        </View>

        <View className="gap-3">
          <Button title="Registrar toma" onPress={() => router.push('/scan')} />
          <Button title="Probar conexión" onPress={retry} variant="secondary" />
          <Button title="Cerrar sesión" onPress={signOut} variant="secondary" />
        </View>
      </View>
    </SafeAreaView>
  );
}
