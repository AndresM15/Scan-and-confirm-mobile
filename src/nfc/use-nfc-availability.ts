import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { getNfcAvailability, type NfcAvailability } from './nfc';

// Estado del NFC; se vuelve a revisar al volver a la app (p. ej. tras activarlo
// en los ajustes)
export function useNfcAvailability(): NfcAvailability | null {
  const [availability, setAvailability] = useState<NfcAvailability | null>(null);

  const check = useCallback(() => {
    let active = true;
    getNfcAvailability().then((value) => {
      if (active) setAvailability(value);
    });
    return () => {
      active = false;
    };
  }, []);

  useFocusEffect(check);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => subscription.remove();
  }, [check]);

  return availability;
}
