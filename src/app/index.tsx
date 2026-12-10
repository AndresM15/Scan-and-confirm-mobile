import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { checkBackend, type BackendStatus } from '@/api/health';
import { env } from '@/config/env';

// Pantalla temporal: confirma que la app arranca y llega al backend. Se
// reemplazará por el login y el inicio en las siguientes fases.
export default function Index() {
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
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-1 items-center justify-center gap-4 px-6">
        <Text className="text-3xl font-bold text-slate-900">Scan & Confirm</Text>
        <Text className="text-center text-slate-500">{env.apiUrl}</Text>

        {status === null ? (
          <ActivityIndicator />
        ) : status.ok ? (
          <Text className="text-lg font-semibold text-green-700">
            Conectado al backend
          </Text>
        ) : (
          <Text className="text-center text-lg font-semibold text-red-700">
            {status.reason}
          </Text>
        )}

        <Pressable
          onPress={retry}
          className="rounded-xl bg-slate-900 px-5 py-3 active:opacity-80"
        >
          <Text className="font-semibold text-white">Probar de nuevo</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
