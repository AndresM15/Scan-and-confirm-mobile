import NetInfo from '@react-native-community/netinfo';
import { useSQLiteContext } from 'expo-sqlite';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { countPending } from '@/db/scans';

import { syncPendingScans } from './sync';

interface SyncContextValue {
  pendingCount: number;
  isSyncing: boolean;
  syncNow: () => Promise<void>;
  refreshPending: () => Promise<void>;
}

const SyncContext = createContext<SyncContextValue | null>(null);

export function SyncProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const { user, token } = useAuth();
  const userId = user?.id;
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  const refreshPending = useCallback(async () => {
    setPendingCount(userId ? await countPending(db, userId) : 0);
  }, [db, userId]);

  const syncNow = useCallback(async () => {
    if (!userId || !token) return;
    setIsSyncing(true);
    try {
      await syncPendingScans(db, userId, token);
    } finally {
      setIsSyncing(false);
      await refreshPending();
    }
  }, [db, userId, token, refreshPending]);

  // Se sincroniza al iniciar sesión, al volver la conexión y al volver a la app
  useEffect(() => {
    if (!userId) return;
    const network = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) {
        void syncNow();
      }
    });
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void syncNow();
    });
    return () => {
      network();
      appState.remove();
    };
  }, [userId, syncNow]);

  const value = useMemo(
    () => ({ pendingCount, isSyncing, syncNow, refreshPending }),
    [pendingCount, isSyncing, syncNow, refreshPending],
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync() {
  const context = useContext(SyncContext);
  if (!context) {
    throw new Error('useSync debe usarse dentro de <SyncProvider>.');
  }
  return context;
}
