import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { useAuth } from '@/auth/auth-context';
import { listTags, type KnownTag } from '@/db/tags';

// Medicamentos guardados en el teléfono; se recarga al volver a la pantalla
export function useMedications() {
  const db = useSQLiteContext();
  const { user } = useAuth();
  const [medications, setMedications] = useState<KnownTag[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      let active = true;
      listTags(db, user.id).then((tags) => {
        if (active) setMedications(tags);
      });
      return () => {
        active = false;
      };
    }, [db, user]),
  );

  return medications;
}
