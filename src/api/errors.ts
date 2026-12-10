// El backend respondió con un código de error (4xx o 5xx)
export class ApiError extends Error {
  constructor(
    readonly httpStatus: number,
    // Código de negocio del backend, p. ej. INVALID_CREDENTIALS o DUPLICATE_WARNING
    readonly code: string | undefined,
    message: string,
    // Cuerpo completo, para errores con datos extra como el 409 del escaneo
    readonly body: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// No hubo respuesta: sin conexión, servidor apagado o tiempo agotado
export class NetworkError extends Error {
  constructor(message = 'No se pudo conectar con el servidor.') {
    super(message);
    this.name = 'NetworkError';
  }
}

// Texto para mostrar al usuario a partir de cualquier error
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof NetworkError) {
    return error.message;
  }
  return 'Ocurrió un error inesperado.';
}
