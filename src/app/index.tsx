import { useNetInfo } from '@react-native-community/netinfo';
import { router, useFocusEffect } from 'expo-router';
import { CloudUpload, Nfc, User, WifiOff } from 'lucide-react-native';
import { useCallback } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { BrandHeader } from '@/components/brand-header';
import { Button } from '@/components/button';
import { ErrorBanner } from '@/components/error-banner';
import { MedicationCard } from '@/components/medication-card';
import { Screen } from '@/components/screen';
import { StatusCard } from '@/components/status-card';
import { useMedications } from '@/medications/use-medications';
import { listenForTags, openNfcSettings, supportsTagListening } from '@/nfc/nfc';
import { useNfcAvailability } from '@/nfc/use-nfc-availability';
import { useDoseScanner } from '@/scan/use-dose-scanner';
import { useSync } from '@/scan/sync-context';
import { colors, ICON_STROKE } from '@/theme';

// Tags de prueba para el emulador, que no tiene NFC. Solo existen en desarrollo.
const SIMULATED_TAGS = ['04A224B2C35A80', '04B7719A2C6E81', '04C9F1D2E3A482'];

export default function MedicationsScreen() {
  const medications = useMedications();
  const nfc = useNfcAvailability();
  const { handleTag, busy, error } = useDoseScanner();
  const { pendingCount, isSyncing, syncNow } = useSync();
  const { isConnected } = useNetInfo();
  const offline = isConnected === false;

  // Android: mientras esta pantalla está abierta, acercar un tag registra la toma
  useFocusEffect(
    useCallback(() => {
      if (nfc !== 'ready' || !supportsTagListening) return;
      return listenForTags((nfcTagId) => void handleTag(nfcTagId));
    }, [nfc, handleTag]),
  );

  return (
    <Screen
      footer={
        <Button title="+ Añadir nuevo medicamento" onPress={() => router.push('/scan')} />
      }
    >
      <BrandHeader />

      <View className="flex-row items-center justify-between pt-4">
        <Text
          accessibilityRole="header"
          className="font-inter-bold text-[28px] leading-[34px] tracking-[-1px] text-white"
        >
          Tus Medicamentos
        </Text>
        <Pressable
          onPress={() => router.push('/history')}
          accessibilityRole="button"
          accessibilityLabel="Perfil e historial de tomas"
          hitSlop={12}
          className="rounded-full p-1 active:bg-cyan/10"
        >
          <User size={24} color={colors.cyan} strokeWidth={ICON_STROKE} />
        </Pressable>
      </View>

      <View className="gap-4 pt-7">
        <ErrorBanner message={error} />

        {offline && (
          <StatusCard
            icon={WifiOff}
            text="Sin conexión. Puedes seguir registrando tomas: se enviarán al volver la red."
          />
        )}

        {pendingCount > 0 && (
          <StatusCard
            icon={CloudUpload}
            text={
              pendingCount === 1
                ? '1 toma guardada sin conexión, pendiente de enviar.'
                : `${pendingCount} tomas guardadas sin conexión, pendientes de enviar.`
            }
          >
            {!offline && (
              <Button
                title="Enviar ahora"
                variant="secondary"
                loading={isSyncing}
                onPress={() => void syncNow()}
              />
            )}
          </StatusCard>
        )}

        <NfcHint availability={nfc} hasMedications={(medications?.length ?? 0) > 0} />

        {medications === null ? (
          <ActivityIndicator color={colors.cyan} />
        ) : (
          medications.map((medication, index) => (
            <MedicationCard
              key={medication.nfcTagId}
              name={medication.medicationName}
              nfcTagId={medication.nfcTagId}
              icon={index % 2 === 0 ? 'bottle' : 'blister'}
            />
          ))
        )}

        {__DEV__ && (
          <View className="gap-3 rounded-2xl border border-dashed border-field p-4">
            <Text className="font-inter text-xs leading-[18px] text-placeholder">
              Modo desarrollo: simula acercar un tag (el emulador no tiene NFC).
            </Text>
            {SIMULATED_TAGS.map((tagId) => (
              <Button
                key={tagId}
                title={`Simular tag ${tagId}`}
                variant="secondary"
                onPress={() => void handleTag(tagId)}
              />
            ))}
          </View>
        )}
      </View>

      {busy && (
        <View className="absolute inset-0 items-center justify-center gap-4 bg-bg/90">
          <ActivityIndicator size="large" color={colors.cyan} />
          <Text className="font-inter text-sm text-muted">Registrando la toma…</Text>
        </View>
      )}
    </Screen>
  );
}

function NfcHint({
  availability,
  hasMedications,
}: {
  availability: ReturnType<typeof useNfcAvailability>;
  hasMedications: boolean;
}) {
  if (availability === null) return null;
  if (availability === 'unsupported') {
    return <StatusCard icon={Nfc} text="Este dispositivo no tiene NFC: no podrá leer los tags." />;
  }
  if (availability === 'disabled') {
    return (
      <StatusCard icon={Nfc} text="El NFC está apagado. Actívalo para registrar tus tomas.">
        <Button title="Activar NFC" variant="secondary" onPress={() => void openNfcSettings()} />
      </StatusCard>
    );
  }
  if (!hasMedications) {
    return (
      <StatusCard
        icon={Nfc}
        text="Aún no tienes medicamentos. Toca «Añadir nuevo medicamento» y acerca el tag de su envase."
      />
    );
  }
  return (
    <StatusCard
      icon={Nfc}
      text={
        supportsTagListening
          ? 'Acerca el teléfono al tag de un medicamento para registrar la toma.'
          : 'Toca «Añadir nuevo medicamento» y acerca el tag para registrar la toma.'
      }
    />
  );
}
