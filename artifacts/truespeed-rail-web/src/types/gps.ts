export type Confidence  = 'HIGH'      | 'MEDIUM'   | 'LOW';
export type GpsQuality  = 'EXCELLENT' | 'GOOD'     | 'MODERATE' | 'POOR' | 'UNKNOWN';
export type SpeedUnit   = 'kmh'       | 'mph';

export interface GnssState {
  // ── Filtered speed ──────────────────────────────────────────────────────
  speedKmh: number;           // Kalman-filtered speed
  rawSpeedKmh: number;        // Raw Doppler / haversine speed
  // ── GPS quality ─────────────────────────────────────────────────────────
  accuracyM: number;          // Horizontal accuracy in metres
  gpsQuality: GpsQuality;     // EXCELLENT / GOOD / MODERATE / POOR / UNKNOWN
  // ── Confidence ──────────────────────────────────────────────────────────
  confidence: Confidence;     // HIGH / MEDIUM / LOW
  confidenceScore: number;    // 0-100
  isReliable: boolean;        // true when HIGH confidence & accuracy < 15 m
  // ── Detection ───────────────────────────────────────────────────────────
  isTrainMode: boolean;       // speed > 30 km/h sustained for ≥ 10 s
  isAtStation: boolean;       // speed < 2 km/h for ≥ 30 s
  isInTunnel: boolean;        // GPS signal loss or accuracy > 50 m after good lock
  // ── Tracking ────────────────────────────────────────────────────────────
  distanceM: number;          // cumulative distance since tracking started
  error: string | null;
  lastUpdateMs: number;
  isTracking: boolean;
  heading: number | null;
  // ── History ─────────────────────────────────────────────────────────────
  speedLogs: SpeedLog[];      // timestamped speed samples (last 500)
  positionLogs: PositionLog[]; // GPS positions for map route (last 500)
}

export interface SpeedLog {
  ts: number;
  speedKmh: number;
  accuracyM: number;
  distanceM: number;          // cumulative at this sample
}

export interface PositionLog {
  lat: number;
  lon: number;
  ts: number;
}

export interface TripRecord {
  id: string;
  startTime: number;    // epoch ms
  endTime: number;
  durationMs: number;
  avgSpeedKmh: number;
  maxSpeedKmh: number;
  distanceKm: number;
}

export interface CurrentTripState {
  startTime: number;
  maxSpeedKmh: number;
  totalDistanceM: number;
  speedSamples: number[];
}
