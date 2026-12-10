import { ApiError, NetworkError } from '@/api/errors';

import { isRetryable } from '../submit';

const apiError = (status: number) => new ApiError(status, undefined, 'error', null);

describe('isRetryable', () => {
  it('sin conexión, el escaneo queda en la cola', () => {
    expect(isRetryable(new NetworkError())).toBe(true);
  });

  it('errores del servidor y sesión vencida se reintentan', () => {
    expect(isRetryable(apiError(500))).toBe(true);
    expect(isRetryable(apiError(503))).toBe(true);
    expect(isRetryable(apiError(401))).toBe(true);
  });

  it('datos rechazados por el backend no se reintentan', () => {
    expect(isRetryable(apiError(400))).toBe(false);
    expect(isRetryable(apiError(422))).toBe(false);
  });

  it('errores desconocidos no se reintentan', () => {
    expect(isRetryable(new Error('raro'))).toBe(false);
  });
});
