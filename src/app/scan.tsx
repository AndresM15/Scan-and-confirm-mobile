import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { scanDose, type ScanResult } from '@/api/doses';
import { errorMessage } from '@/api/errors';
import { useAuth } from '@/auth/auth-context';
import { Button } from '@/components/button';
import { ErrorBanner } from '@/components/error-banner';
import { TextField } from '@/components/text-field';
import { findTag, normalizeMedicationName, saveTag } from '@/db/tags';
import {
  cancelTagRead,
  getNfcAvailability,
  NfcReadCancelled,
  openNfcSettings,
  readTagId,
  type NfcAvailability,
} from '@/nfc/nfc';
import { createScanEvent } from '@/scan/scan-event';

// Tags de prueba para el emulador, que no tiene NFC. Solo existen en desarrollo.
const SIMULATED_TAGS = ['04A224B2C35A80', '04B7719A2C6E81'];

type Step =
  | { name: 'idle' }
  | { name: 'reading' }
  | { name: 'naming'; nfcTagId: string }
  | { name: 'sending' }
  | { name: 'done'; result: ScanResult };

export default function ScanScreen() {
  const db = useSQLiteContext();
  const { user, token } = useAuth();
  const [nfc, setNfc] = useState<NfcAvailability | null>(null);
  const [step, setStep] = useState<Step>({ name: 'idle' });
  const [medicationName, setMedicationName] = useState('');
  const [nameError, setNameError] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    getNfcAvailability().then((value) => {
      if (mounted.current) setNfc(value);
    });
    return () => {
      mounted.current = false;
      void cancelTagRead();
    };
  }, []);

  const send = useCallback(
    async (nfcTagId: string, name: string) => {
      if (!token) return;
      setStep({ name: 'sending' });
      try {
        const result = await scanDose(createScanEvent(nfcTagId, name), token);
        if (mounted.current) setStep({ name: 'done', result });
      } catch (err) {
        // Sin conexión, el escaneo se pierde por ahora; la cola offline llega en la fase 5
        if (mounted.current) {
          setError(errorMessage(err));
          setStep({ name: 'idle' });
        }
      }
    },
    [token],
  );

  const handleTag = useCallback(
    async (nfcTagId: string) => {
      if (!user) return;
      const known = await findTag(db, user.id, nfcTagId);
      if (!mounted.current) return;
      if (known) {
        await send(nfcTagId, known.medicationName);
      } else {
        setMedicationName('');
        setNameError(undefined);
        setStep({ name: 'naming', nfcTagId });
      }
    },
    [db, user, send],
  );

  async function read() {
    setError(null);
    setStep({ name: 'reading' });
    try {
      const nfcTagId = await readTagId();
      await handleTag(nfcTagId);
    } catch (err) {
      if (!mounted.current) return;
      if (!(err instanceof NfcReadCancelled)) setError(errorMessage(err));
      setStep({ name: 'idle' });
    }
  }

  async function simulate(nfcTagId: string) {
    setError(null);
    await handleTag(nfcTagId);
  }

  async function confirmName(nfcTagId: string) {
    const name = normalizeMedicationName(medicationName);
    if (!name) {
      setNameError('Escribe el nombre del medicamento.');
      return;
    }
    if (!user) return;
    await saveTag(db, user.id, { nfcTagId, medicationName: name });
    await send(nfcTagId, name);
  }

  function reset() {
    setError(null);
    setStep({ name: 'idle' });
  }

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <ScrollView
        contentContainerClassName="flex-grow justify-center gap-6 px-6 py-10"
        keyboardShouldPersistTaps="handled"
      >
        <Text className="text-3xl font-bold text-slate-900">Registrar toma</Text>

        <ErrorBanner message={error} />

        {step.name === 'idle' && (
          <View className="gap-4">
            <NfcStatus availability={nfc} />
            {nfc === 'ready' && <Button title="Escanear tag" onPress={read} />}
            {nfc === 'disabled' && (
              <Button title="Activar NFC" onPress={() => void openNfcSettings()} />
            )}
            {__DEV__ && (
              <View className="gap-3 rounded-xl border border-dashed border-slate-300 p-4">
                <Text className="text-sm text-slate-500">
                  Modo desarrollo: simula un escaneo sin NFC.
                </Text>
                {SIMULATED_TAGS.map((tagId) => (
                  <Button
                    key={tagId}
                    title={`Simular tag ${tagId}`}
                    variant="secondary"
                    onPress={() => void simulate(tagId)}
                  />
                ))}
              </View>
            )}
          </View>
        )}

        {step.name === 'reading' && (
          <View className="items-center gap-4">
            <ActivityIndicator size="large" />
            <Text className="text-center text-base text-slate-600">
              Acerca el teléfono al tag del medicamento.
            </Text>
            <Button
              title="Cancelar"
              variant="secondary"
              onPress={() => void cancelTagRead()}
            />
          </View>
        )}

        {step.name === 'naming' && (
          <View className="gap-4">
            <Text className="text-base text-slate-600">
              Es la primera vez que escaneas este tag. ¿Qué medicamento tiene?
            </Text>
            <TextField
              label="Medicamento"
              value={medicationName}
              onChangeText={(value) => {
                setMedicationName(value);
                setNameError(undefined);
              }}
              error={nameError}
              placeholder="Ej: Ibuprofeno 400 mg"
              autoFocus
              onSubmitEditing={() => void confirmName(step.nfcTagId)}
            />
            <Button
              title="Guardar y registrar toma"
              onPress={() => void confirmName(step.nfcTagId)}
            />
            <Button title="Cancelar" variant="secondary" onPress={reset} />
          </View>
        )}

        {step.name === 'sending' && (
          <View className="items-center gap-4">
            <ActivityIndicator size="large" />
            <Text className="text-base text-slate-600">Registrando la toma…</Text>
          </View>
        )}

        {step.name === 'done' && (
          <View className="gap-4">
            <ScanOutcome result={step.result} />
            <Button title="Escanear otro" variant="secondary" onPress={reset} />
          </View>
        )}

        <Button title="Volver" variant="secondary" onPress={() => router.back()} />
      </ScrollView>
    </SafeAreaView>
  );
}

function NfcStatus({ availability }: { availability: NfcAvailability | null }) {
  if (availability === null) return <ActivityIndicator />;
  const text = {
    ready: 'NFC listo. Toca el botón y acerca el tag.',
    disabled: 'El NFC está apagado. Actívalo para escanear.',
    unsupported: 'Este dispositivo no tiene NFC.',
  }[availability];
  return <Text className="text-base text-slate-600">{text}</Text>;
}

// Resultado básico; las pantallas de confirmación y alerta llegan en la fase 4
function ScanOutcome({ result }: { result: ScanResult }) {
  const time = (iso: string) =>
    new Date(iso).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });

  if (result.kind === 'saved') {
    return (
      <View className="gap-1 rounded-xl border border-green-200 bg-green-50 p-4">
        <Text className="text-lg font-semibold text-green-800">Toma registrada</Text>
        <Text className="text-green-800">
          {result.dose.medicationName} a las {time(result.dose.timestamp)}
        </Text>
      </View>
    );
  }
  return (
    <View
      accessibilityRole="alert"
      className="gap-1 rounded-xl border border-red-300 bg-red-50 p-4"
    >
      <Text className="text-lg font-semibold text-red-800">Posible doble toma</Text>
      <Text className="text-red-800">{result.warning.message}</Text>
    </View>
  );
}
