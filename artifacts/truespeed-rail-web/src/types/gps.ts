export type Confidence = 'HIGH' | 'MEDIUM' | 'LOW';

export interface GnssState {
  speedKmh: number;        // Kalman-filtered speed in km/h
  rawSpeedKmh: number;     // Raw GPS speed (0 if unavailable)
  accuracyM: number;       // Horizontal accuracy in metres
  confidence: Confidence;  // HIGH / MEDIUM / LOW
  confidenceScore: number; // 0-100
  isReliable: boolean;     // true when HIGH confidence & accuracy < 15 m
  distanceM: number;       // Total distance since tracking started
  error: string | null;    // GPS error string or null
  lastUpdateMs: number;    // Epoch ms of last GPS fix
  isTracking: boolean;     // Whether watchPosition is active
  heading: number | null;  // Compass degrees 0-360, or null
}

export interface TripRecord {
  id: string;
  startTime: number;    // epoch ms
  endTime: number;      // epoch ms
  durationMs: number;
  avgSpeedKmh: number;
  maxSpeedKmh: number;
  distanceKm: number;
}

export interface CurrentTripState {
  startTime: number;
  maxSpeedKmh: number;
  totalDistanceM: number;
  speedSamples: number[]; // for average speed calculation
}
