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

// "  ibuprofeno   400 " -> "ibuprofeno 400": el backend compara el nombre exacto
// para detectar la doble toma, así que se guarda siempre igual
export function normalizeMedicationName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}
