import { router, useLocalSearchParams } from 'expo-router';
import { Check, ShieldX } from 'lucide-react-native';
import { useEffect } from 'react';
import { AccessibilityInfo, Text, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Notice } from '@/components/notice';
import { formatTime, type ScanResultParams } from '@/scan/format';
import { colors } from '@/theme';

// Una vibración corta confirma; tres largas alertan aunque no se mire la pantalla
const VIBRATION = {
  saved: 150,
  duplicate: [0, 400, 200, 400, 200, 400],
};

// Cierra el resultado (y la pantalla de escaneo, si se vino de ahí) y vuelve al inicio
function goHome() {
  router.dismissTo('/');
}

export default function ScanResultScreen() {
  const { kind, medicationName, timestamp, offline } = useLocalSearchParams<ScanResultParams>();
  const duplicate = kind === 'duplicate';
  const savedOffline = offline === '1';

  useEffect(() => {
    Vibration.vibrate(VIBRATION[duplicate ? 'duplicate' : 'saved']);
    AccessibilityInfo.announceForAccessibility(
      duplicate
        ? `Escaneo duplicado: ${medicationName} ya se registró a las ${formatTime(timestamp)}. No se guardó una toma nueva.`
        : `Dosis registrada: ${medicationName} a las ${formatTime(timestamp)}.`,
    );
    return () => Vibration.cancel();
  }, [duplicate, medicationName, timestamp]);

  return (
    <SafeAreaView className="flex-1 bg-bg">
      {duplicate ? (
        <Notice
          tone="danger"
          title="Escaneo Duplicado"
          description="Esta dosis ya fue registrada hace menos de un minuto. No se guardó una toma nueva."
        />
      ) : (
        <Notice
          tone="success"
          title={savedOffline ? 'Dosis guardada sin conexión' : 'Dosis registrada con éxito'}
          description={
            savedOffline
              ? 'Se enviará a tu historial en cuanto vuelva la conexión.'
              : 'La toma se guardó correctamente en tu historial.'
          }
        />
      )}

      <View className="flex-1 items-center justify-center px-6">
        {duplicate ? <Blocked medicationName={medicationName} /> : (
          <Registered medicationName={medicationName} timestamp={timestamp} />
        )}
      </View>

      <View className="gap-3 px-6 pb-4">
        {!duplicate && (
          <Button title="Ver historial de tomas" onPress={() => router.replace('/history')} />
        )}
        <Button
          title="Volver a mis medicamentos"
          variant={duplicate ? 'primary' : 'secondary'}
          onPress={goHome}
        />
      </View>
    </SafeAreaView>
  );
}

function Registered({ medicationName, timestamp }: { medicationName: string; timestamp: string }) {
  return (
    <View className="items-center">
      <View
        className="h-40 w-40 items-center justify-center rounded-full border-[3px] border-neon bg-surface"
        style={{ boxShadow: `0px 0px 26px ${colors.neon}26` }}
      >
        <Check size={72} color={colors.neon} strokeWidth={5} />
      </View>
      <Text
        accessibilityRole="header"
        className="mt-9 text-center font-inter-bold text-[31px] leading-[37.2px] tracking-[-1px] text-white"
      >
        ¡Dosis Registrada!
      </Text>
      <Text className="mt-3 text-center font-inter text-sm leading-5 text-muted">
        {medicationName} · guardado exitosamente a las {formatTime(timestamp)}
      </Text>
    </View>
  );
}

function Blocked({ medicationName }: { medicationName: string }) {
  return (
    <View className="items-center">
      <View
        className="h-[136px] w-[136px] items-center justify-center rounded-full bg-surface"
        accessibilityLabel="Escudo con una X: acción bloqueada"
      >
        <ShieldX size={56} color={colors.danger} strokeWidth={2.5} />
      </View>
      <Text
        accessibilityRole="header"
        className="mt-7 text-center font-inter-semibold text-[25px] leading-[31.25px] tracking-[-0.6px] text-muted"
      >
        Acción Bloqueada
      </Text>
      <Text className="mt-2 text-center font-inter text-sm leading-5 text-placeholder">
        {medicationName}
      </Text>
    </View>
  );
}
