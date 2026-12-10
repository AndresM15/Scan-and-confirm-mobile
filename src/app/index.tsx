import { useNetInfo } from '@react-native-community/netinfo';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/auth-context';
import { Button } from '@/components/button';
import { useNow } from '@/hooks/use-now';
import { ErrorBanner } from '@/components/error-banner';
import type { HomeData, HomeMedication } from '@/home/home-data';
import { useHomeData } from '@/home/use-home-data';
import { formatElapsed, formatTime } from '@/scan/format';
import { useSync } from '@/scan/sync-context';

const NOT_LOADED =
  'No se pudo cargar tu historial. Desliza hacia abajo para reintentar.';

export default function HomeScreen() {
  const { user, signOut } = useAuth();
  const { pendingCount, isSyncing, syncNow } = useSync();
  const { isConnected } = useNetInfo();
  const { data, error, refreshing, reload } = useHomeData();
  const offline = isConnected === false;

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <ScrollView
        contentContainerClassName="gap-5 px-6 pb-10 pt-6"
        refreshControl={
          <RefreshControl refreshing={refreshing && data !== null} onRefresh={reload} />
        }
      >
        <View className="flex-row items-start justify-between">
          <View className="flex-1 gap-0.5">
            <Text className="text-base text-slate-500">Hola,</Text>
            <Text className="text-2xl font-bold text-slate-900">
              {user?.name ?? user?.email}
            </Text>
          </View>
          <Pressable
            onPress={signOut}
            accessibilityRole="button"
            className="rounded-lg px-3 py-2 active:bg-slate-200"
          >
            <Text className="font-medium text-slate-600">Cerrar sesión</Text>
          </Pressable>
        </View>

        {offline && (
          <View className="rounded-xl bg-slate-800 px-4 py-3">
            <Text className="text-white">
              Sin conexión. Puedes seguir registrando tomas: se enviarán al volver la red.
            </Text>
          </View>
        )}
        {!offline && error && <ErrorBanner message={error} />}

        {pendingCount > 0 && (
          <View className="gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4">
            <Text className="text-amber-900">
              {pendingCount === 1
                ? '1 toma guardada sin conexión, pendiente de enviar.'
                : `${pendingCount} tomas guardadas sin conexión, pendientes de enviar.`}
            </Text>
            {!offline && (
              <Button
                title="Enviar ahora"
                variant="secondary"
                loading={isSyncing}
                onPress={() => void syncNow()}
              />
            )}
          </View>
        )}

        <Button title="Registrar toma" onPress={() => router.push('/scan')} />

        {data === null ? (
          <ActivityIndicator className="mt-6" />
        ) : (
          <>
            <LastDoseCard last={data.last} serverLoaded={data.serverLoaded} />
            <TodayList today={data.today} serverLoaded={data.serverLoaded} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function LastDoseCard({
  last,
  serverLoaded,
}: {
  last: HomeData['last'];
  serverLoaded: boolean;
}) {
  const now = useNow(30000);
  return (
    <View className="gap-1 rounded-2xl bg-white p-5 shadow-sm">
      <Text className="text-sm font-semibold uppercase tracking-wide text-slate-500">
        Última toma
      </Text>
      {last ? (
        <>
          <Text className="text-2xl font-bold text-slate-900">{last.medicationName}</Text>
          <Text className="text-base text-slate-600">
            {`${formatTime(last.timestamp)} · ${formatElapsed(last.timestamp, now)}${
              last.pending ? ' · pendiente de enviar' : ''
            }`}
          </Text>
        </>
      ) : (
        <Text className="text-base text-slate-600">
          {serverLoaded
            ? 'Todavía no has registrado tomas. Escanea el tag de tu medicamento para empezar.'
            : NOT_LOADED}
        </Text>
      )}
    </View>
  );
}

function TodayList({
  today,
  serverLoaded,
}: {
  today: HomeMedication[];
  serverLoaded: boolean;
}) {
  return (
    <View className="gap-3">
      <Text className="text-lg font-bold text-slate-900">Hoy</Text>
      {today.length === 0 ? (
        <Text className="text-base text-slate-500">
          {serverLoaded ? 'Aún no hay tomas registradas hoy.' : NOT_LOADED}
        </Text>
      ) : (
        today.map((medication) => (
          <View
            key={medication.medicationName}
            className="gap-2 rounded-2xl bg-white p-4 shadow-sm"
          >
            <View className="flex-row items-center justify-between">
              <Text className="flex-1 text-base font-semibold text-slate-900">
                {medication.medicationName}
              </Text>
              <Text className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">
                {medication.doses.length === 1 ? '1 toma' : `${medication.doses.length} tomas`}
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-2">
              {medication.doses.map((dose) => (
                // La key cambia al enviarse: así se vuelve a crear y no queda en blanco
                <Text
                  key={`${dose.timestamp}-${dose.pending ? 'pendiente' : 'enviada'}`}
                  className={`rounded-lg px-2.5 py-1 text-sm ${
                    dose.pending
                      ? 'border border-dashed border-amber-400 bg-amber-50 text-amber-900'
                      : 'bg-green-50 text-green-800'
                  }`}
                >
                  {dose.pending
                    ? `${formatTime(dose.timestamp)} · pendiente`
                    : formatTime(dose.timestamp)}
                </Text>
              ))}
            </View>
          </View>
        ))
      )}
    </View>
  );
}
