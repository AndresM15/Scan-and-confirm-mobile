import type { SQLiteDatabase } from 'expo-sqlite';

import { pendingScans } from '@/db/scans';

import { isRetryable, sendQueuedScan } from './submit';

let running: Promise<void> | null = null;

// Envía la cola en orden cronológico. Si un envío falla por red o por el
// servidor, se detiene y lo intenta en la próxima sincronización; el
// clientEventId evita que un reenvío cree una toma repetida en el backend.
export function syncPendingScans(
  db: SQLiteDatabase,
  userId: string,
  token: string,
): Promise<void> {
  // Una sola sincronización a la vez, aunque la pidan varias pantallas
  running ??= (async () => {
    try {
      for (const event of await pendingScans(db, userId)) {
        try {
          await sendQueuedScan(db, event, token);
        } catch (error) {
          if (isRetryable(error)) return;
          // Rechazado por datos inválidos: ya quedó marcado, sigue con el resto
        }
      }
    } finally {
      running = null;
    }
  })();
  return running;
}
