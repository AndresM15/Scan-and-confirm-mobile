import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Text, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { formatElapsed, formatTime, type ScanResultParams } from '@/scan/format';

// Una vibración corta confirma; tres largas alertan aunque no se mire la pantalla
const VIBRATION = {
  saved: 150,
  duplicate: [0, 400, 200, 400, 200, 400],
};

export default function ScanResultScreen() {
  const { kind, medicationName, timestamp, offline } =
    useLocalSearchParams<ScanResultParams>();
  const duplicate = kind === 'duplicate';
  const now = useNow(duplicate ? 15000 : null);

  useEffect(() => {
    Vibration.vibrate(VIBRATION[duplicate ? 'duplicate' : 'saved']);
    AccessibilityInfo.announceForAccessibility(
      duplicate
        ? `Alerta: ya tomaste ${medicationName} a las ${formatTime(timestamp)}. No lo tomes de nuevo.`
        : `Toma registrada: ${medicationName} a las ${formatTime(timestamp)}.`,
    );
    return () => Vibration.cancel();
  }, [duplicate, medicationName, timestamp]);

  return (
    <SafeAreaView className={`flex-1 ${duplicate ? 'bg-red-600' : 'bg-green-600'}`}>
      <View className="flex-1 justify-between px-6 py-10">
        <View className="flex-1 items-center justify-center gap-6">
          <View className="h-28 w-28 items-center justify-center rounded-full bg-white/20">
            <Text className="text-6xl font-bold text-white">{duplicate ? '!' : '✓'}</Text>
          </View>

          <Text
            accessibilityRole="header"
            className="text-center text-4xl font-bold text-white"
          >
            {duplicate ? '¡Alto! Ya la tomaste' : 'Toma registrada'}
          </Text>

          <Text className="text-center text-2xl font-semibold text-white">
            {medicationName}
          </Text>

          {duplicate ? (
            <View className="items-center gap-2">
              <Text className="text-center text-lg text-white">
                Última toma a las {formatTime(timestamp)}
              </Text>
              <Text className="text-center text-lg text-white/90">
                ({formatElapsed(timestamp, now)})
              </Text>
              <View className="mt-4 rounded-2xl bg-white px-5 py-4">
                <Text className="text-center text-lg font-semibold text-red-700">
                  No tomes otra dosis. Si tienes dudas, consulta a tu médico.
                </Text>
              </View>
            </View>
          ) : (
            <Text className="text-center text-lg text-white">
              a las {formatTime(timestamp)}
            </Text>
          )}
        </View>

        <View className="gap-3">
          {offline === '1' && (
            <View className="rounded-2xl bg-black/20 px-4 py-3">
              <Text className="text-center text-base text-white">
                Guardado sin conexión. Se enviará solo cuando vuelva la conexión.
              </Text>
            </View>
          )}
          <ResultButton title="Listo" onPress={() => router.dismissTo('/')} />
          <ResultButton
            title="Escanear otro"
            variant="outline"
            onPress={() => router.replace('/scan')}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

// El tiempo transcurrido se actualiza solo mientras la alerta está abierta
function useNow(intervalMs: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (intervalMs === null) return;
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

function ResultButton({
  title,
  onPress,
  variant = 'solid',
}: {
  title: string;
  onPress: () => void;
  variant?: 'solid' | 'outline';
}) {
  const solid = variant === 'solid';
  return (
    <Button
      title={title}
      onPress={onPress}
      className={solid ? 'bg-white' : 'border-2 border-white bg-transparent'}
      textClassName={solid ? 'text-slate-900' : 'text-white'}
    />
  );
}
