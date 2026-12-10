import { normalizeMedicationName } from '../tags';

describe('normalizeMedicationName', () => {
  it('quita espacios sobrantes para que el backend compare el mismo nombre', () => {
    expect(normalizeMedicationName('  Ibuprofeno   400\tmg ')).toBe('Ibuprofeno 400 mg');
  });

  it('respeta mayúsculas y tildes', () => {
    expect(normalizeMedicationName('Acetaminofén')).toBe('Acetaminofén');
  });
});
