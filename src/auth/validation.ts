// Mismas reglas que el backend, para avisar antes de enviar
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 8;

export function validateEmail(email: string): string | undefined {
  if (!email.trim()) return 'Escribe tu correo.';
  if (!EMAIL.test(email.trim())) return 'El correo no es válido.';
}

export function validatePassword(password: string): string | undefined {
  if (!password) return 'Escribe tu contraseña.';
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
}

export function validatePasswordConfirmation(
  password: string,
  confirmation: string,
): string | undefined {
  if (!confirmation) return 'Repite tu contraseña.';
  if (confirmation !== password) return 'Las contraseñas no coinciden.';
}
