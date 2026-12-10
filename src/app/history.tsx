import { useNetInfo } from '@react-native-community/netinfo';
import { CloudUpload, WifiOff } from 'lucide-react-native';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/auth-context';
import { BackLink } from '@/components/back-link';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ErrorBanner } from '@/components/error-banner';
import { ScreenTitle } from '@/components/screen-title';
import { StatusCard } from '@/components/status-card';
import type { HomeData, HomeMedication } from '@/home/home-data';
import { useHomeData } from '@/home/use-home-data';
import { useNow } from '@/hooks/use-now';
import { formatElapsed, formatTime } from '@/scan/format';
import { useSync } from '@/scan/sync-context';
import { colors } from '@/theme';

const NOT_LOADED = 'No se pudo cargar tu historial. Desliza hacia abajo para reintentar.';

// Perfil e historial: última toma y tomas de hoy (con las pendientes de enviar)
export default function HistoryScreen() {
  const { user, signOut } = useAuth();
  const { pendingCount } = useSync();
  const { isConnected } = useNetInfo();
  const { data, error, refreshing, reload } = useHomeData();
  const offline = isConnected === false;

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ScrollView
        contentContainerClassName="flex-grow gap-6 px-6 pb-6 pt-2"
        refreshControl={
          <RefreshControl
            refreshing={refreshing && data !== null}
            onRefresh={reload}
            tintColor={colors.cyan}
            colors={[colors.cyan]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        <BackLink />

        <ScreenTitle
          title="Historial de tomas"
          description={user?.name ? `${user.name} · ${user.email}` : user?.email}
        />

        {offline && (
          <StatusCard icon={WifiOff} text="Sin conexión: ves lo último que se cargó." />
        )}
        {!offline && error && <ErrorBanner message={error} />}
        {pendingCount > 0 && (
          <StatusCard
            icon={CloudUpload}
            text={
              pendingCount === 1
                ? '1 toma pendiente de enviar.'
                : `${pendingCount} tomas pendientes de enviar.`
            }
          />
        )}

        {data === null ? (
          <ActivityIndicator color={colors.cyan} />
        ) : (
          <>
            <LastDoseCard last={data.last} serverLoaded={data.serverLoaded} />
            <TodayList today={data.today} serverLoaded={data.serverLoaded} />
          </>
        )}

        <View className="mt-auto pt-4">
          <Button title="Cerrar sesión" variant="secondary" onPress={signOut} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <Text className="font-inter-semibold text-xs uppercase tracking-[1.3px] text-muted">
      {children}
    </Text>
  );
}

function LastDoseCard({ last, serverLoaded }: { last: HomeData['last']; serverLoaded: boolean }) {
  const now = useNow(30000);
  return (
    <Card className="gap-2">
      <SectionLabel>Última toma</SectionLabel>
      {last ? (
        <>
          <Text className="font-inter-semibold text-lg leading-[22.5px] tracking-[-0.35px] text-white">
            {last.medicationName}
          </Text>
          <Text className="font-inter text-sm leading-5 text-muted">
            {`${formatTime(last.timestamp)} · ${formatElapsed(last.timestamp, now)}${
              last.pending ? ' · pendiente de enviar' : ''
            }`}
          </Text>
        </>
      ) : (
        <Text className="font-inter text-sm leading-5 text-muted">
          {serverLoaded
            ? 'Todavía no has registrado tomas. Acerca el tag de tu medicamento para empezar.'
            : NOT_LOADED}
        </Text>
      )}
    </Card>
  );
}

function TodayList({ today, serverLoaded }: { today: HomeMedication[]; serverLoaded: boolean }) {
  return (
    <View className="gap-3">
      <SectionLabel>Hoy</SectionLabel>
      {today.length === 0 ? (
        <Text className="font-inter text-sm leading-5 text-muted">
          {serverLoaded ? 'Aún no hay tomas registradas hoy.' : NOT_LOADED}
        </Text>
      ) : (
        today.map((medication) => (
          <Card key={medication.medicationName} className="gap-3">
            <View className="flex-row items-center justify-between gap-3">
              <Text className="flex-1 font-inter-semibold text-base leading-5 text-white">
                {medication.medicationName}
              </Text>
              <Text className="font-inter-semibold text-xs text-cyan">
                {medication.doses.length === 1 ? '1 toma' : `${medication.doses.length} tomas`}
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-2">
              {medication.doses.map((dose) => (
                // La key cambia al enviarse: así se vuelve a crear y no queda en blanco
                <Text
                  key={`${dose.timestamp}-${dose.pending ? 'pendiente' : 'enviada'}`}
                  className={`rounded-lg border px-2.5 py-1 font-inter text-[13px] ${
                    dose.pending
                      ? 'border-dashed border-field text-muted'
                      : 'border-cyan/[0.22] text-white'
                  }`}
                >
                  {dose.pending
                    ? `${formatTime(dose.timestamp)} · pendiente`
                    : formatTime(dose.timestamp)}
                </Text>
              ))}
            </View>
          </Card>
        ))
      )}
    </View>
  );
}
