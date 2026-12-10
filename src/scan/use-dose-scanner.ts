import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';

import { errorMessage } from '@/api/errors';
import { useAuth } from '@/auth/auth-context';
import { findTag } from '@/db/tags';

import { registerDose } from './submit';
import { useSync } from './sync-context';

// Lo que pasa al acercar un tag en «Tus Medicamentos»: si ya está vinculado se
// registra la toma; si es nuevo, se pide el nombre del medicamento.
export function useDoseScanner() {
  const db = useSQLiteContext();
  const { user, token } = useAuth();
  const { refreshPending } = useSync();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Un segundo tag mientras se procesa el primero se ignora
  const working = useRef(false);

  const handleTag = useCallback(
    async (nfcTagId: string) => {
      if (!user || !token || working.current) return;
      working.current = true;
      setError(null);
      try {
        const known = await findTag(db, user.id, nfcTagId);
        if (!known) {
          router.push({ pathname: '/scan', params: { nfcTagId, mode: 'dose' } });
          return;
        }
        setBusy(true);
        const params = await registerDose(db, user.id, token, nfcTagId, known.medicationName);
        await refreshPending();
        router.push({ pathname: '/scan-result', params });
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        working.current = false;
        setBusy(false);
      }
    },
    [db, user, token, refreshPending],
  );

  return { handleTag, busy, error };
}
