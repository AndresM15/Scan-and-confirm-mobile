// "3:22 p. m."
export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-CO', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

// "hace 40 segundos", "hace 5 minutos", "hace 2 h 10 min"
export function formatElapsed(iso: string, now = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return `hace ${seconds} ${seconds === 1 ? 'segundo' : 'segundos'}`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `hace ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `hace ${hours} h ${rest} min` : `hace ${hours} h`;
}

// Parámetros de la pantalla de resultado del escaneo
export type ScanResultParams = {
  kind: 'saved' | 'duplicate';
  medicationName: string;
  // Hora de esta toma (saved) o de la toma anterior (duplicate)
  timestamp: string;
  // '1' si se guardó sin conexión y aún no llega al backend
  offline?: '1';
};
