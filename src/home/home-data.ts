import type { LastDose, TodaySummary } from '@/api/types';
import type { ScanEvent } from '@/scan/scan-event';

export interface HomeDose {
  timestamp: string;
  // Guardada sin conexión, todavía no está en el backend
  pending: boolean;
}

export interface HomeMedication {
  medicationName: string;
  doses: HomeDose[];
}

export interface HomeData {
  // false si el backend nunca respondió: no se sabe si hay tomas anteriores
  serverLoaded: boolean;
  last: { medicationName: string; timestamp: string; pending: boolean } | null;
  today: HomeMedication[];
}

export function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Bogota';
}

// Inicio del día en el teléfono, para buscar las tomas pendientes de hoy
export function startOfToday(now = new Date()): string {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return start.toISOString();
}

// Junta lo que dice el backend con las tomas que siguen en la cola offline.
// Sin conexión, today y last llegan vacíos y solo se ven las pendientes.
export function buildHomeData(
  today: TodaySummary | null,
  last: LastDose | null,
  pending: ScanEvent[],
): HomeData {
  const medications = new Map<string, HomeMedication>();
  for (const medication of today?.medications ?? []) {
    medications.set(medication.medicationName, {
      medicationName: medication.medicationName,
      doses: medication.doses.map((dose) => ({
        timestamp: dose.timestamp,
        pending: false,
      })),
    });
  }
  for (const scan of pending) {
    const medication = medications.get(scan.medicationName) ?? {
      medicationName: scan.medicationName,
      doses: [],
    };
    medication.doses.push({ timestamp: scan.clientTimestamp, pending: true });
    medications.set(scan.medicationName, medication);
  }

  const byTime = (a: { timestamp: string }, b: { timestamp: string }) =>
    new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
  for (const medication of medications.values()) medication.doses.sort(byTime);

  // Medicamentos en el orden de su primera toma del día
  const todayList = [...medications.values()].sort((a, b) =>
    byTime(a.doses[0], b.doses[0]),
  );

  const lastPending = pending.at(-1);
  let lastDose: HomeData['last'] = last
    ? { medicationName: last.medicationName, timestamp: last.timestamp, pending: false }
    : null;
  if (
    lastPending &&
    (!lastDose || byTime(lastDose, { timestamp: lastPending.clientTimestamp }) < 0)
  ) {
    lastDose = {
      medicationName: lastPending.medicationName,
      timestamp: lastPending.clientTimestamp,
      pending: true,
    };
  }

  return { serverLoaded: today !== null, last: lastDose, today: todayList };
}
