import { env } from '@/config/env';

const TIMEOUT_MS = 5000;

export type BackendStatus =
  | { ok: true }
  | { ok: false; reason: string };

// Comprueba que el celular llega al backend (GET /, sin autenticación)
export async function checkBackend(): Promise<BackendStatus> {
  try {
    const response = await fetch(`${env.apiUrl}/`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok
      ? { ok: true }
      : { ok: false, reason: `El backend respondió ${response.status}.` };
  } catch {
    return {
      ok: false,
      reason: `No se pudo conectar con ${env.apiUrl}.`,
    };
  }
}
