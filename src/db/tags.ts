import type { SQLiteDatabase } from 'expo-sqlite';

export interface KnownTag {
  nfcTagId: string;
  medicationName: string;
}

// Los tags se guardan por usuario: si otra persona inicia sesión en el mismo
// teléfono, no hereda los nombres de medicamentos del anterior.
export async function findTag(
  db: SQLiteDatabase,
  userId: string,
  nfcTagId: string,
): Promise<KnownTag | null> {
  const row = await db.getFirstAsync<{ medication_name: string }>(
    'SELECT medication_name FROM tags WHERE user_id = ? AND nfc_tag_id = ?',
    userId,
    nfcTagId,
  );
  return row ? { nfcTagId, medicationName: row.medication_name } : null;
}

export async function saveTag(
  db: SQLiteDatabase,
  userId: string,
  tag: KnownTag,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO tags (user_id, nfc_tag_id, medication_name, created_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT (user_id, nfc_tag_id)
     DO UPDATE SET medication_name = excluded.medication_name`,
    userId,
    tag.nfcTagId,
    tag.medicationName,
    new Date().toISOString(),
  );
}

// Medicamentos del usuario: los tags que ya vinculó, del más antiguo al más nuevo
export async function listTags(db: SQLiteDatabase, userId: string): Promise<KnownTag[]> {
  const rows = await db.getAllAsync<{ nfc_tag_id: string; medication_name: string }>(
    'SELECT nfc_tag_id, medication_name FROM tags WHERE user_id = ? ORDER BY created_at',
    userId,
  );
  return rows.map((row) => ({ nfcTagId: row.nfc_tag_id, medicationName: row.medication_name }));
}

// "  ibuprofeno   400 " -> "ibuprofeno 400": el backend compara el nombre exacto
// para detectar la doble toma, así que se guarda siempre igual
export function normalizeMedicationName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}
