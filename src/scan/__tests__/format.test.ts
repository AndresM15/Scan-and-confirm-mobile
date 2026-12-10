import { formatElapsed, formatTime } from '../format';

const NOW = new Date('2026-12-10T20:00:00.000Z').getTime();
const ago = (ms: number) => new Date(NOW - ms).toISOString();

describe('formatElapsed', () => {
  it.each([
    [0, 'hace 0 segundos'],
    [1_000, 'hace 1 segundo'],
    [40_000, 'hace 40 segundos'],
    [60_000, 'hace 1 minuto'],
    [5 * 60_000, 'hace 5 minutos'],
    [2 * 3_600_000, 'hace 2 h'],
    [2 * 3_600_000 + 10 * 60_000, 'hace 2 h 10 min'],
  ])('%i ms -> "%s"', (ms, expected) => {
    expect(formatElapsed(ago(ms), NOW)).toBe(expected);
  });

  it('una hora futura (reloj adelantado) no da tiempos negativos', () => {
    expect(formatElapsed(ago(-5_000), NOW)).toBe('hace 0 segundos');
  });
});

describe('formatTime', () => {
  it('muestra la hora local en formato de 12 horas', () => {
    const iso = new Date(2026, 11, 10, 15, 22).toISOString();

    expect(formatTime(iso)).toMatch(/^3:22\s?p\.\s?m\.$/);
  });
});
