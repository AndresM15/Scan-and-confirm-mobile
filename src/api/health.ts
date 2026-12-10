import { apiRequest } from './client';
import { errorMessage } from './errors';

export type BackendStatus = { ok: true } | { ok: false; reason: string };

// Comprueba que el celular llega al backend (GET /, sin autenticación)
export async function checkBackend(): Promise<BackendStatus> {
  try {
    await apiRequest<string>('/');
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: errorMessage(error) };
  }
}
