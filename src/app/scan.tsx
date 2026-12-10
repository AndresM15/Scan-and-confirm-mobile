import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Link, Nfc } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { errorMessage } from '@/api/errors';
import { useAuth } from '@/auth/auth-context';
import { BackLink } from '@/components/back-link';
import { BrandHeader } from '@/components/brand-header';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ErrorBanner } from '@/components/error-banner';
import { Screen } from '@/components/screen';
import { ScreenTitle } from '@/components/screen-title';
import { TextField } from '@/components/text-field';
import { findTag, normalizeMedicationName, saveTag, type KnownTag } from '@/db/tags';
import { cancelTagRead, NfcReadCancelled, openNfcSettings, readTagId } from '@/nfc/nfc';
import { useNfcAvailability } from '@/nfc/use-nfc-availability';
import { registerDose } from '@/scan/submit';
import { useSync } from '@/scan/sync-context';
import { colors, ICON_STROKE } from '@/theme';

// Tags de prueba para el emulador, que no tiene NFC. Solo existen en desarrollo.
const SIMULATED_TAGS = ['04D17A3B9C2E83', '04E5A0C4B1F784'];

type Step =
  | { name: 'idle' }
  | { name: 'reading' }
  | { name: 'naming'; nfcTagId: string }
  | { name: 'known'; tag: KnownTag }
  | { name: 'sending' };

// add: «Añadir nuevo medicamento» (vincula el tag sin registrar toma)
// dose: se acercó un tag desconocido en la lista (se vincula y se registra la toma)
type Mode = 'add' | 'dose';

export default function ScanScreen() {
  const params = useLocalSearchParams<{ nfcTagId?: string; mode?: Mode }>();
  const mode: Mode = params.mode === 'dose' ? 'dose' : 'add';
  const db = useSQLiteContext();
  const { user, token } = useAuth();
  const { refreshPending } = useSync();
  const nfc = useNfcAvailability();
  const [step, setStep] = useState<Step>(
    params.nfcTagId ? { name: 'naming', nfcTagId: params.nfcTagId } : { name: 'idle' },
  );
  const [medicationName, setMedicationName] = useState('');
  const [nameError, setNameError] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      void cancelTagRead();
    };
  }, []);

  async function handleTag(nfcTagId: string) {
    if (!user) return;
    const known = await findTag(db, user.id, nfcTagId);
    if (!mounted.current) return;
    setMedicationName('');
    setNameError(undefined);
    setStep(known ? { name: 'known', tag: known } : { name: 'naming', nfcTagId });
  }

  async function read() {
    setError(null);
    setStep({ name: 'reading' });
    try {
      await handleTag(await readTagId());
    } catch (err) {
      if (!mounted.current) return;
      if (!(err instanceof NfcReadCancelled)) setError(errorMessage(err));
      setStep({ name: 'idle' });
    }
  }

  async function takeDose(tag: KnownTag) {
    if (!user || !token) return;
    setStep({ name: 'sending' });
    try {
      const result = await registerDose(db, user.id, token, tag.nfcTagId, tag.medicationName);
      await refreshPending();
      if (mounted.current) router.replace({ pathname: '/scan-result', params: result });
    } catch (err) {
      if (!mounted.current) return;
      setError(errorMessage(err));
      setStep({ name: 'known', tag });
    }
  }

  async function saveMedication(nfcTagId: string) {
    const name = normalizeMedicationName(medicationName);
    if (!name) {
      setNameError('Escribe el nombre del medicamento.');
      return;
    }
    if (!user) return;
    const tag = { nfcTagId, medicationName: name };
    await saveTag(db, user.id, tag);
    if (mode === 'dose') {
      await takeDose(tag);
    } else if (mounted.current) {
      router.back();
    }
  }

  return (
    <Screen keyboard>
      <BrandHeader />
      <BackLink />

      <View className="gap-[26px] pt-4">
        <ScreenTitle
          title={mode === 'dose' ? 'Nuevo medicamento' : 'Añadir medicamento'}
          description={
            mode === 'dose'
              ? 'Es la primera vez que acercas este tag. Ponle nombre y registramos la toma.'
              : 'Acerca el tag NFC del envase para vincularlo a un medicamento.'
          }
        />

        <ErrorBanner message={error} />

        {step.name === 'idle' && (
          <View className="gap-4">
            <Card className="items-center gap-4 py-8">
              <View className="h-20 w-20 items-center justify-center rounded-full border border-cyan/[0.22] bg-bg">
                <Nfc size={34} color={colors.cyan} strokeWidth={ICON_STROKE} />
              </View>
              <Text className="text-center font-inter text-sm leading-5 text-muted">
                {nfc === 'unsupported'
                  ? 'Este dispositivo no tiene NFC.'
                  : nfc === 'disabled'
                    ? 'El NFC está apagado. Actívalo para leer el tag.'
                    : 'Toca «Escanear tag» y acerca la parte trasera del teléfono al tag.'}
              </Text>
            </Card>
            {nfc === 'ready' && <Button title="Escanear tag" onPress={read} />}
            {nfc === 'disabled' && (
              <Button title="Activar NFC" onPress={() => void openNfcSettings()} />
            )}
            {__DEV__ && (
              <View className="gap-3 rounded-2xl border border-dashed border-field p-4">
                <Text className="font-inter text-xs leading-[18px] text-placeholder">
                  Modo desarrollo: simula un tag nuevo (el emulador no tiene NFC).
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
        )}

        {step.name === 'reading' && (
          <Card className="items-center gap-4 py-8">
            <ActivityIndicator size="large" color={colors.cyan} />
            <Text className="text-center font-inter text-sm leading-5 text-muted">
              Acerca el teléfono al tag del medicamento.
            </Text>
            <View className="self-stretch">
              <Button title="Cancelar" variant="secondary" onPress={() => void cancelTagRead()} />
            </View>
          </Card>
        )}

        {step.name === 'naming' && (
          <Card className="gap-3.5">
            <TagLine nfcTagId={step.nfcTagId} />
            <TextField
              label="Nombre del medicamento"
              value={medicationName}
              onChangeText={(value) => {
                setMedicationName(value);
                setNameError(undefined);
              }}
              error={nameError}
              placeholder="Ej: Losartán (50mg)"
              autoFocus
              onSubmitEditing={() => void saveMedication(step.nfcTagId)}
            />
            <View className="gap-3 pt-1.5">
              <Button
                title={mode === 'dose' ? 'Guardar y registrar toma' : 'Guardar medicamento'}
                onPress={() => void saveMedication(step.nfcTagId)}
              />
              <Button title="Cancelar" variant="secondary" onPress={() => router.back()} />
            </View>
          </Card>
        )}

        {step.name === 'known' && (
          <Card className="gap-3.5">
            <TagLine nfcTagId={step.tag.nfcTagId} />
            <Text className="font-inter text-sm leading-5 text-muted">
              Este tag ya está vinculado a{' '}
              <Text className="font-inter-semibold text-white">{step.tag.medicationName}</Text>.
            </Text>
            <View className="gap-3 pt-1.5">
              <Button title="Registrar toma ahora" onPress={() => void takeDose(step.tag)} />
              <Button
                title="Escanear otro tag"
                variant="secondary"
                onPress={() => setStep({ name: 'idle' })}
              />
            </View>
          </Card>
        )}

        {step.name === 'sending' && (
          <View className="items-center gap-4 pt-8">
            <ActivityIndicator size="large" color={colors.cyan} />
            <Text className="font-inter text-sm text-muted">Registrando la toma…</Text>
          </View>
        )}
      </View>
    </Screen>
  );
}

function TagLine({ nfcTagId }: { nfcTagId: string }) {
  return (
    <View className="flex-row items-center gap-1.5">
      <Link size={12} color={colors.cyan} strokeWidth={ICON_STROKE} />
      <Text className="font-inter text-xs leading-[18px] text-cyan">Tag NFC: {nfcTagId}</Text>
    </View>
  );
}
