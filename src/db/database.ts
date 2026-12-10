import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'scan-and-confirm.db';

// Cada migración se aplica una sola vez, en orden; PRAGMA user_version guarda la
// última aplicada. Para cambiar la base se agrega una migración nueva al final.
const MIGRATIONS: string[] = [
  // 1: tags NFC que el usuario ya asoció a un medicamento
  `CREATE TABLE tags (
     user_id TEXT NOT NULL,
     nfc_tag_id TEXT NOT NULL,
     medication_name TEXT NOT NULL,
     created_at TEXT NOT NULL,
     PRIMARY KEY (user_id, nfc_tag_id)
   );`,
  // 2: escaneos hechos en este teléfono; los pendientes forman la cola offline
  `CREATE TABLE scans (
     client_event_id TEXT PRIMARY KEY NOT NULL,
     user_id TEXT NOT NULL,
     nfc_tag_id TEXT NOT NULL,
     medication_name TEXT NOT NULL,
     client_timestamp TEXT NOT NULL,
     sync_status TEXT NOT NULL DEFAULT 'pending',
     outcome TEXT,
     error TEXT
   );
   CREATE INDEX scans_user_status ON scans (user_id, sync_status, client_timestamp);
   CREATE INDEX scans_user_medication ON scans (user_id, medication_name, client_timestamp);`,
];

export async function migrate(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  const row = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version',
  );
  const current = row?.user_version ?? 0;

  for (let version = current + 1; version <= MIGRATIONS.length; version++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[version - 1]);
      await db.execAsync(`PRAGMA user_version = ${version}`);
    });
  }
}
