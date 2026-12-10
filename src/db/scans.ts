import type { SQLiteDatabase } from 'expo-sqlite';

import type { ScanEvent } from '@/scan/scan-event';

// pending: aún no llega al backend · synced: el backend lo guardó ·
// rejected: el backend lo rechazó por datos inválidos y no se reintenta
export type SyncStatus = 'pending' | 'synced' | 'rejected';
export type ScanOutcome = 'TAKEN' | 'DUPLICATE_WARNING';

// Misma ventana que usa el backend para detectar la doble toma
export const DUPLICATE_WINDOW_MS = 60_000;

interface ScanRow {
  client_event_id: string;
  nfc_tag_id: string;
  medication_name: string;
  client_timestamp: string;
}

function toEvent(row: ScanRow): ScanEvent {
  return {
    clientEventId: row.client_event_id,
    nfcTagId: row.nfc_tag_id,
    medicationName: row.medication_name,
    clientTimestamp: row.client_timestamp,
  };
}

export async function insertScan(
  db: SQLiteDatabase,
  userId: string,
  event: ScanEvent,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO scans (client_event_id, user_id, nfc_tag_id, medication_name, client_timestamp)
     VALUES (?, ?, ?, ?, ?)`,
    event.clientEventId,
    userId,
    event.nfcTagId,
    event.medicationName,
    event.clientTimestamp,
  );
}

export async function markSynced(
  db: SQLiteDatabase,
  clientEventId: string,
  outcome: ScanOutcome,
): Promise<void> {
  await db.runAsync(
    `UPDATE scans SET sync_status = 'synced', outcome = ?, error = NULL
     WHERE client_event_id = ?`,
    outcome,
    clientEventId,
  );
}

export async function markRejected(
  db: SQLiteDatabase,
  clientEventId: string,
  error: string,
): Promise<void> {
  await db.runAsync(
    `UPDATE scans SET sync_status = 'rejected', error = ? WHERE client_event_id = ?`,
    error,
    clientEventId,
  );
}

// Resultado calculado en el teléfono mientras no hay conexión
export async function setLocalOutcome(
  db: SQLiteDatabase,
  clientEventId: string,
  outcome: ScanOutcome,
): Promise<void> {
  await db.runAsync(
    `UPDATE scans SET outcome = ? WHERE client_event_id = ? AND sync_status = 'pending'`,
    outcome,
    clientEventId,
  );
}

export async function pendingScans(
  db: SQLiteDatabase,
  userId: string,
): Promise<ScanEvent[]> {
  const rows = await db.getAllAsync<ScanRow>(
    `SELECT client_event_id, nfc_tag_id, medication_name, client_timestamp
     FROM scans WHERE user_id = ? AND sync_status = 'pending'
     ORDER BY client_timestamp`,
    userId,
  );
  return rows.map(toEvent);
}

export async function countPending(
  db: SQLiteDatabase,
  userId: string,
): Promise<number> {
  const row = await db.getFirstAsync<{ total: number }>(
    `SELECT COUNT(*) AS total FROM scans WHERE user_id = ? AND sync_status = 'pending'`,
    userId,
  );
  return row?.total ?? 0;
}

// Sin conexión, la doble toma se detecta con los escaneos guardados en el
// teléfono: la última toma válida del mismo medicamento en la ventana previa
export async function findRecentDose(
  db: SQLiteDatabase,
  userId: string,
  event: ScanEvent,
): Promise<ScanEvent | null> {
  const since = new Date(
    new Date(event.clientTimestamp).getTime() - DUPLICATE_WINDOW_MS,
  ).toISOString();
  const row = await db.getFirstAsync<ScanRow>(
    `SELECT client_event_id, nfc_tag_id, medication_name, client_timestamp
     FROM scans
     WHERE user_id = ? AND medication_name = ? AND client_event_id <> ?
       AND sync_status <> 'rejected'
       AND (outcome IS NULL OR outcome = 'TAKEN')
       AND client_timestamp >= ? AND client_timestamp <= ?
     ORDER BY client_timestamp DESC LIMIT 1`,
    userId,
    event.medicationName,
    event.clientEventId,
    since,
    event.clientTimestamp,
  );
  return row ? toEvent(row) : null;
}

// Tomas hechas sin conexión que aún no llegan al backend, desde una fecha.
// Las dobles tomas detectadas en el teléfono no cuentan como toma.
export async function pendingDosesSince(
  db: SQLiteDatabase,
  userId: string,
  sinceIso: string,
): Promise<ScanEvent[]> {
  const rows = await db.getAllAsync<ScanRow>(
    `SELECT client_event_id, nfc_tag_id, medication_name, client_timestamp
     FROM scans
     WHERE user_id = ? AND sync_status = 'pending'
       AND (outcome IS NULL OR outcome = 'TAKEN')
       AND client_timestamp >= ?
     ORDER BY client_timestamp`,
    userId,
    sinceIso,
  );
  return rows.map(toEvent);
}
