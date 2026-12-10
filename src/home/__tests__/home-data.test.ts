import type { LastDose, TodaySummary } from '@/api/types';
import type { ScanEvent } from '@/scan/scan-event';

import { buildHomeData, startOfToday } from '../home-data';

const today: TodaySummary = {
  date: '2026-12-10',
  timeZone: 'America/Bogota',
  medications: [
    {
      medicationName: 'Losartan 50 mg',
      count: 2,
      doses: [
        { timestamp: '2026-12-10T13:00:00.000Z', status: 'TAKEN' },
        { timestamp: '2026-12-10T20:00:00.000Z', status: 'TAKEN' },
      ],
    },
  ],
};

const last: LastDose = {
  medicationName: 'Losartan 50 mg',
  timestamp: '2026-12-10T20:00:00.000Z',
  status: 'TAKEN',
};

function pendingScan(medicationName: string, clientTimestamp: string): ScanEvent {
  return {
    clientEventId: `id-${clientTimestamp}`,
    nfcTagId: '04A224B2C35A80',
    medicationName,
    clientTimestamp,
  };
}

describe('buildHomeData', () => {
  it('muestra lo que responde el backend', () => {
    const data = buildHomeData(today, last, []);

    expect(data.serverLoaded).toBe(true);
    expect(data.last).toEqual({
      medicationName: 'Losartan 50 mg',
      timestamp: '2026-12-10T20:00:00.000Z',
      pending: false,
    });
    expect(data.today).toEqual([
      {
        medicationName: 'Losartan 50 mg',
        doses: [
          { timestamp: '2026-12-10T13:00:00.000Z', pending: false },
          { timestamp: '2026-12-10T20:00:00.000Z', pending: false },
        ],
      },
    ]);
  });

  it('agrega las tomas pendientes al medicamento y en orden de hora', () => {
    const data = buildHomeData(today, last, [
      pendingScan('Losartan 50 mg', '2026-12-10T15:00:00.000Z'),
    ]);

    expect(data.today[0].doses.map((dose) => dose.timestamp)).toEqual([
      '2026-12-10T13:00:00.000Z',
      '2026-12-10T15:00:00.000Z',
      '2026-12-10T20:00:00.000Z',
    ]);
    expect(data.today[0].doses[1].pending).toBe(true);
  });

  it('ordena los medicamentos por su primera toma del día', () => {
    const data = buildHomeData(today, last, [
      pendingScan('Ibuprofeno 400 mg', '2026-12-10T11:00:00.000Z'),
    ]);

    expect(data.today.map((medication) => medication.medicationName)).toEqual([
      'Ibuprofeno 400 mg',
      'Losartan 50 mg',
    ]);
  });

  it('usa la toma pendiente como última si es más reciente', () => {
    const data = buildHomeData(today, last, [
      pendingScan('Ibuprofeno 400 mg', '2026-12-10T21:00:00.000Z'),
    ]);

    expect(data.last).toEqual({
      medicationName: 'Ibuprofeno 400 mg',
      timestamp: '2026-12-10T21:00:00.000Z',
      pending: true,
    });
  });

  it('conserva la última del backend si la pendiente es anterior', () => {
    const data = buildHomeData(today, last, [
      pendingScan('Ibuprofeno 400 mg', '2026-12-10T18:00:00.000Z'),
    ]);

    expect(data.last?.pending).toBe(false);
    expect(data.last?.medicationName).toBe('Losartan 50 mg');
  });

  it('sin respuesta del backend muestra solo las pendientes', () => {
    const data = buildHomeData(null, null, [
      pendingScan('Losartan 50 mg', '2026-12-10T15:00:00.000Z'),
    ]);

    expect(data.serverLoaded).toBe(false);
    expect(data.last?.pending).toBe(true);
    expect(data.today).toHaveLength(1);
  });

  it('sin tomas en ningún lado no hay última toma', () => {
    const data = buildHomeData({ ...today, medications: [] }, null, []);

    expect(data.serverLoaded).toBe(true);
    expect(data.last).toBeNull();
    expect(data.today).toEqual([]);
  });
});

describe('startOfToday', () => {
  it('devuelve la medianoche local del mismo día', () => {
    const start = new Date(startOfToday(new Date(2026, 11, 10, 15, 30)));

    expect(start.getFullYear()).toBe(2026);
    expect(start.getMonth()).toBe(11);
    expect(start.getDate()).toBe(10);
    expect(start.getHours()).toBe(0);
    expect(start.getMinutes()).toBe(0);
  });
});
