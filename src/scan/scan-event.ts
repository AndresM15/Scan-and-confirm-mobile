import { randomUUID } from 'expo-crypto';

import type { ScanRequest } from '@/api/types';

export type ScanEvent = Required<ScanRequest>;

// Se crea en el momento del escaneo, una sola vez: la hora y el identificador
// se reenvían iguales en cada reintento (ver README del backend, RF-04)
export function createScanEvent(
  nfcTagId: string,
  medicationName: string,
): ScanEvent {
  return {
    nfcTagId,
    medicationName,
    clientEventId: randomUUID(),
    clientTimestamp: new Date().toISOString(),
  };
}
