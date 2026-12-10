import { apiRequest } from './client';
import { ApiError } from './errors';
import type { ScanDuplicate, ScanRequest, ScanSuccess } from './types';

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
