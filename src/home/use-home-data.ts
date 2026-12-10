import NetInfo, { useNetInfo } from '@react-native-community/netinfo';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getLast, getToday } from '@/api/doses';
import { errorMessage } from '@/api/errors';
import type { LastDose, TodaySummary } from '@/api/types';
import { useAuth } from '@/auth/auth-context';
import { pendingDosesSince } from '@/db/scans';
import { useSync } from '@/scan/sync-context';

import {
  buildHomeData,
  deviceTimeZone,
  startOfToday,
  type HomeData,
} from './home-data';

interface HomeState {
  data: HomeData | null;
  // Error al consultar el backend; los datos locales se muestran igual
  error: string | null;
  refreshing: boolean;
}

export function useHomeData() {
  const db = useSQLiteContext();
  const { user, token } = useAuth();
  const { pendingCount } = useSync();
  const { isConnected } = useNetInfo();
  const [state, setState] = useState<HomeState>({
    data: null,
    error: null,
    refreshing: false,
  });
  const loading = useRef(false);
  // Última respuesta del backend: sin conexión se sigue mostrando
  const server = useRef<{ today: TodaySummary | null; last: LastDose | null }>({
    today: null,
    last: null,
  });

  const load = useCallback(async () => {
    if (!user || !token || loading.current) return;
    loading.current = true;
    setState((current) => ({ ...current, refreshing: true }));

    let error: string | null = null;
    // Sin red no se espera a que la petición se venza: se muestra lo local de una vez
    const network = await NetInfo.fetch();
    if (network.isConnected === false) {
      error = 'Sin conexión.';
    } else {
      try {
        const [today, last] = await Promise.all([
          getToday(token, deviceTimeZone()),
          getLast(token),
        ]);
        server.current = { today, last };
      } catch (err) {
        error = errorMessage(err);
      }
    }
    const pending = await pendingDosesSince(db, user.id, startOfToday());

    setState({
      data: buildHomeData(server.current.today, server.current.last, pending),
      error,
      refreshing: false,
    });
    loading.current = false;
  }, [db, user, token]);

  // Al entrar a la pantalla (también al volver de un escaneo)
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  // Cuando vuelve la red o se envía la cola, se pide de nuevo al backend
  useEffect(() => {
    if (isConnected !== false) void load();
  }, [isConnected, pendingCount, load]);

  return { ...state, reload: load };
}
