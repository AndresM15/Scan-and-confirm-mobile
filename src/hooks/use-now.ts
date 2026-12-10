import { useEffect, useState } from 'react';

// Hora actual que se renueva cada intervalMs, para textos como "hace 5 minutos".
// Con null no se actualiza.
export function useNow(intervalMs: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (intervalMs === null) return;
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
