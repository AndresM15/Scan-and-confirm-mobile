import { apiRequest } from './client';
import { ApiError } from './errors';
import type {
  LastDose,
  ScanDuplicate,
  ScanRequest,
  ScanSuccess,
  TodaySummary,
} from './types';

export type ScanResult =
  | { kind: 'saved'; dose: ScanSuccess }
  | { kind: 'duplicate'; warning: ScanDuplicate };

// El 409 no es un fallo: es la alerta de doble toma (RF-03)
export async function scanDose(
  request: ScanRequest,
  token: string,
): Promise<ScanResult> {
  try {
    const dose = await apiRequest<ScanSuccess>('/doses/scan', {
      method: 'POST',
      body: request,
      token,
    });
    return { kind: 'saved', dose };
  } catch (error) {
    if (error instanceof ApiError && error.code === 'DUPLICATE_WARNING') {
      return { kind: 'duplicate', warning: error.body as ScanDuplicate };
    }
    throw error;
  }
}

// GET /doses/today: tomas válidas del día en la zona horaria del teléfono
export function getToday(token: string, timeZone: string) {
  return apiRequest<TodaySummary>('/doses/today', { token, query: { timeZone } });
}

// GET /doses/last: null si el usuario aún no tiene tomas (404 NO_DOSES)
export async function getLast(token: string): Promise<LastDose | null> {
  try {
    return await apiRequest<LastDose>('/doses/last', { token });
  } catch (error) {
    if (error instanceof ApiError && error.code === 'NO_DOSES') return null;
    throw error;
  }
}
