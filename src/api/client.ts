import { env } from '@/config/env';

import { ApiError, NetworkError } from './errors';

const TIMEOUT_MS = 10000;

type Method = 'GET' | 'POST';

interface RequestOptions {
  method?: Method;
  body?: unknown;
  token?: string | null;
  query?: Record<string, string | undefined>;
}

// Se llama cuando el backend responde 401 con un token: la sesión ya no sirve
let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

function buildUrl(path: string, query?: RequestOptions['query']) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) params.append(key, value);
  }
  const search = params.toString();
  return `${env.apiUrl}${path}${search ? `?${search}` : ''}`;
}

// El backend envía `message` como texto o, en errores de validación, como lista
function readMessage(body: unknown, fallback: string): string {
  const message = (body as { message?: unknown } | null)?.message;
  if (Array.isArray(message)) return message.join('\n');
  return typeof message === 'string' ? message : fallback;
}

export async function apiRequest<T>(
  path: string,
  { method = 'GET', body, token, query }: RequestOptions = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new NetworkError();
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && token) {
      onUnauthorized?.();
    }
    const code = (data as { status?: unknown } | null)?.status;
    throw new ApiError(
      response.status,
      typeof code === 'string' ? code : undefined,
      readMessage(data, `El servidor respondió ${response.status}.`),
      data,
    );
  }

  return data as T;
}
