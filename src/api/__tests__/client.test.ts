import { apiRequest, setUnauthorizedHandler } from '../client';
import { getLast, scanDose } from '../doses';
import { ApiError, NetworkError, errorMessage } from '../errors';

function respond(status: number, body?: unknown) {
  return Promise.resolve(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
}

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  globalThis.fetch = fetchMock;
  setUnauthorizedHandler(null);
});

describe('apiRequest', () => {
  it('arma la URL, envía el token y devuelve el JSON', async () => {
    fetchMock.mockReturnValue(respond(200, { ok: true }));

    const data = await apiRequest('/doses/today', {
      token: 'abc',
      query: { timeZone: 'America/Bogota', other: undefined },
    });

    expect(data).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://backend.test/doses/today?timeZone=America%2FBogota');
    expect(init.headers.Authorization).toBe('Bearer abc');
  });

  it('convierte el error del backend en ApiError con su código', async () => {
    fetchMock.mockReturnValue(
      respond(401, { status: 'INVALID_CREDENTIALS', message: 'Email o contraseña incorrectos.' }),
    );

    const error = await apiRequest('/auth/login', { method: 'POST', body: {} }).catch(
      (e: unknown) => e,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      httpStatus: 401,
      code: 'INVALID_CREDENTIALS',
      message: 'Email o contraseña incorrectos.',
    });
  });

  it('une los mensajes de validación que llegan como lista', async () => {
    fetchMock.mockReturnValue(respond(400, { message: ['email inválido', 'nombre muy largo'] }));

    await expect(apiRequest('/auth/register')).rejects.toThrow(
      'email inválido\nnombre muy largo',
    );
  });

  it('sin respuesta del servidor lanza NetworkError', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));

    const error = await apiRequest('/').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(NetworkError);
    expect(errorMessage(error)).toBe('No se pudo conectar con el servidor.');
  });

  it('un 401 con token cierra la sesión', async () => {
    const onUnauthorized = jest.fn();
    setUnauthorizedHandler(onUnauthorized);
    fetchMock.mockReturnValue(respond(401, { message: 'Unauthorized' }));

    await expect(apiRequest('/doses/last', { token: 'vencido' })).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('un 401 sin token (login fallido) no cierra la sesión', async () => {
    const onUnauthorized = jest.fn();
    setUnauthorizedHandler(onUnauthorized);
    fetchMock.mockReturnValue(respond(401, { status: 'INVALID_CREDENTIALS' }));

    await expect(apiRequest('/auth/login')).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});

describe('scanDose', () => {
  const request = {
    nfcTagId: '04A224B2C35A80',
    medicationName: 'Losartan 50 mg',
    clientEventId: '6f1c3c1e-4f7e-4c43-9d1a-0d8f5b0f5c11',
    clientTimestamp: '2026-12-10T20:00:00.000Z',
  };

  it('201 es una toma registrada', async () => {
    const dose = { id: '1', status: 'TAKEN', timestamp: request.clientTimestamp };
    fetchMock.mockReturnValue(respond(201, dose));

    await expect(scanDose(request, 'abc')).resolves.toEqual({ kind: 'saved', dose });
  });

  it('409 es la alerta de doble toma, no un error', async () => {
    const warning = {
      status: 'DUPLICATE_WARNING',
      message: 'Advertencia: Escaneo duplicado detectado en menos de 1 minuto',
      alertLevel: 'RED',
      lastDoseTimestamp: '2026-12-10T19:59:30.000Z',
      medicationName: 'Losartan 50 mg',
    };
    fetchMock.mockReturnValue(respond(409, warning));

    await expect(scanDose(request, 'abc')).resolves.toEqual({ kind: 'duplicate', warning });
  });
});

describe('getLast', () => {
  it('sin tomas (404 NO_DOSES) devuelve null', async () => {
    fetchMock.mockReturnValue(respond(404, { status: 'NO_DOSES', message: 'Sin dosis' }));

    await expect(getLast('abc')).resolves.toBeNull();
  });

  it('otros errores se propagan', async () => {
    fetchMock.mockReturnValue(respond(500, { message: 'Internal server error' }));

    await expect(getLast('abc')).rejects.toBeInstanceOf(ApiError);
  });
});
