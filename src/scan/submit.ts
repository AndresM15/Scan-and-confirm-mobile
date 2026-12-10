import type { SQLiteDatabase } from 'expo-sqlite';

import { scanDose, type ScanResult } from '@/api/doses';
import { ApiError, NetworkError, errorMessage } from '@/api/errors';
import {
  findRecentDose,
  markRejected,
  markSynced,
  setLocalOutcome,
} from '@/db/scans';

import type { ScanEvent } from './scan-event';

// Sin respuesta útil del backend: el escaneo se queda en la cola y se reintenta
export function isRetryable(error: unknown): boolean {
  if (error instanceof NetworkError) return true;
  if (error instanceof ApiError) {
    return error.httpStatus === 401 || error.httpStatus >= 500;
  }
  return false;
}

// Envía un escaneo ya guardado en la cola y actualiza su estado local.
// Devuelve el resultado del backend, o lanza el error si no se pudo enviar.
export async function sendQueuedScan(
  db: SQLiteDatabase,
  event: ScanEvent,
  token: string,
): Promise<ScanResult> {
  try {
    const result = await scanDose(event, token);
    await markSynced(
      db,
      event.clientEventId,
      result.kind === 'saved' ? 'TAKEN' : 'DUPLICATE_WARNING',
    );
    return result;
  } catch (error) {
    if (!isRetryable(error)) {
      await markRejected(db, event.clientEventId, errorMessage(error));
    }
    throw error;
  }
}

export type OfflineResult =
  | { kind: 'saved' }
  | { kind: 'duplicate'; previous: ScanEvent };

// Resultado provisional mientras no hay conexión
export async function resolveOffline(
  db: SQLiteDatabase,
  userId: string,
  event: ScanEvent,
): Promise<OfflineResult> {
  const previous = await findRecentDose(db, userId, event);
  await setLocalOutcome(
    db,
    event.clientEventId,
    previous ? 'DUPLICATE_WARNING' : 'TAKEN',
  );
  return previous ? { kind: 'duplicate', previous } : { kind: 'saved' };
}
