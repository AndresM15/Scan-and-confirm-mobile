// Contrato con el backend (ver README de scan-and-confirm-backend)

export type DoseStatus = 'TAKEN' | 'DUPLICATE_WARNING' | 'MANUAL';

export interface User {
  id: string;
  email: string;
  name: string | null;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

// POST /doses/scan
export interface ScanRequest {
  nfcTagId: string;
  medicationName: string;
  clientTimestamp?: string;
  clientEventId?: string;
}

export interface ScanSuccess {
  id: string;
  status: DoseStatus;
  timestamp: string;
  medicationName: string;
  nfcTagId: string;
  userId: string;
}

// Cuerpo del 409
export interface ScanDuplicate {
  status: 'DUPLICATE_WARNING';
  message: string;
  alertLevel: 'RED';
  lastDoseTimestamp: string;
  medicationName: string;
}

// GET /doses/last
export interface LastDose {
  medicationName: string;
  timestamp: string;
  status: DoseStatus;
}

// GET /doses/today
export interface TodayDose {
  timestamp: string;
  status: DoseStatus;
}

export interface TodayMedication {
  medicationName: string;
  count: number;
  doses: TodayDose[];
}

export interface TodaySummary {
  date: string;
  timeZone: string;
  medications: TodayMedication[];
}
