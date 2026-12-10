import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { errorMessage } from '@/api/errors';
import { useAuth } from '@/auth/auth-context';
import { Button } from '@/components/button';
import { ErrorBanner } from '@/components/error-banner';
import { TextField } from '@/components/text-field';
import { insertScan } from '@/db/scans';
import { findTag, normalizeMedicationName, saveTag } from '@/db/tags';
import {
  cancelTagRead,
  getNfcAvailability,
  NfcReadCancelled,
  openNfcSettings,
  readTagId,
  type NfcAvailability,
} from '@/nfc/nfc';
import type { ScanResultParams } from '@/scan/format';
import { createScanEvent } from '@/scan/scan-event';
import { isRetryable, resolveOffline, sendQueuedScan } from '@/scan/submit';
import { useSync } from '@/scan/sync-context';

// Tags de prueba para el emulador, que no tiene NFC. Solo existen en desarrollo.
const SIMULATED_TAGS = ['04A224B2C35A80', '04B7719A2C6E81'];

type Step =
  | { name: 'idle' }
  | { name: 'reading' }
  | { name: 'naming'; nfcTagId: string }
  | { name: 'sending' };

export default function ScanScreen() {
  const db = useSQLiteContext();
  const { user, token } = useAuth();
  const { refreshPending } = useSync();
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
      if (!user || !token) return;
      setStep({ name: 'sending' });
      // Primero se guarda en el teléfono: así no se pierde aunque falle el envío
      const event = createScanEvent(nfcTagId, name);
      await insertScan(db, user.id, event);

      let params: ScanResultParams;
      try {
        const result = await sendQueuedScan(db, event, token);
        params =
          result.kind === 'saved'
            ? {
                kind: 'saved',
                medicationName: result.dose.medicationName,
                timestamp: result.dose.timestamp,
              }
            : {
                kind: 'duplicate',
                medicationName: result.warning.medicationName,
                timestamp: result.warning.lastDoseTimestamp,
              };
      } catch (err) {
        if (!isRetryable(err)) {
          if (mounted.current) {
            setError(errorMessage(err));
            setStep({ name: 'idle' });
          }
          return;
        }
        // Sin conexión: queda en la cola y se envía cuando vuelva la red
        const offline = await resolveOffline(db, user.id, event);
        await refreshPending();
        params =
          offline.kind === 'saved'
            ? {
                kind: 'saved',
                medicationName: name,
                timestamp: event.clientTimestamp,
                offline: '1',
              }
            : {
                kind: 'duplicate',
                medicationName: name,
                timestamp: offline.previous.clientTimestamp,
                offline: '1',
              };
      }
      if (mounted.current) {
        router.replace({ pathname: '/scan-result', params });
      }
    },
    [db, user, token, refreshPending],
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

