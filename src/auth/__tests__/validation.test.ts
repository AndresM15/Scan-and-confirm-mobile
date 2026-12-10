import {
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
} from '../validation';

describe('validateEmail', () => {
  it.each(['demo@scan-and-confirm.test', '  ana@correo.co  '])('acepta %s', (email) => {
    expect(validateEmail(email)).toBeUndefined();
  });

  it('pide el correo si está vacío', () => {
    expect(validateEmail('   ')).toBe('Escribe tu correo.');
  });

  it.each(['ana', 'ana@', 'ana@correo', 'ana correo@x.co'])('rechaza %s', (email) => {
    expect(validateEmail(email)).toBe('El correo no es válido.');
  });
});

describe('validatePassword', () => {
  it('pide la contraseña si está vacía', () => {
    expect(validatePassword('')).toBe('Escribe tu contraseña.');
  });

  it('exige al menos 8 caracteres, como el backend', () => {
    expect(validatePassword('1234567')).toBe(
      'La contraseña debe tener al menos 8 caracteres.',
    );
    expect(validatePassword('12345678')).toBeUndefined();
  });
});

describe('validatePasswordConfirmation', () => {
  it('pide repetir la contraseña', () => {
    expect(validatePasswordConfirmation('Segura123', '')).toBe('Repite tu contraseña.');
  });

  it('avisa si no coinciden', () => {
    expect(validatePasswordConfirmation('Segura123', 'Segura124')).toBe(
      'Las contraseñas no coinciden.',
    );
  });

  it('acepta cuando coinciden', () => {
    expect(validatePasswordConfirmation('Segura123', 'Segura123')).toBeUndefined();
  });
});
