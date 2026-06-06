import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { KalmanFilter } from '@/lib/KalmanFilter';
import { computeConfidence } from '@/lib/ConfidenceEngine';
import { haversineDistanceM } from '@/lib/haversine';
import {
  saveTrip,
  getAllTrips,
  deleteTrip,
  clearAllTrips,
  tripsToCSV,
  tripsToJSON,
  downloadFile,
} from '@/lib/TripDatabase';
import type {
  Confidence,
  GnssState,
  GpsQuality,
  PositionLog,
  SpeedLog,
  TripRecord,
  CurrentTripState,
} from '@/types/gps';

// ── Tuning constants ──────────────────────────────────────────────────────────
const DRIFT_THRESHOLD_MS  = 0.28;  // m/s — below this clamp to 0 (~1 km/h)
const DRIFT_ACCURACY_LIMIT = 15;   // metres
const SPEED_HISTORY_SIZE   = 8;
const MAX_LOGS             = 500;  // max stored speed / position logs

// Train mode: speed > 30 km/h for ≥ 10 s
const TRAIN_SPEED_KMH      = 30;
const TRAIN_SUSTAIN_MS     = 10_000;

// Station: speed < 2 km/h for ≥ 30 s
const STATION_SPEED_KMH    = 2;
const STATION_SUSTAIN_MS   = 30_000;

// Tunnel: accuracy > 50 m after lock, or GPS error during tracking
const TUNNEL_ACCURACY_M    = 50;

// ── GPS quality from accuracy ─────────────────────────────────────────────────
function toGpsQuality(accuracyM: number, isTracking: boolean): GpsQuality {
  if (!isTracking) return 'UNKNOWN';
  if (accuracyM < 5)  return 'EXCELLENT';
  if (accuracyM < 10) return 'GOOD';
  if (accuracyM < 15) return 'MODERATE';
  return 'POOR';
}

// ── Initial state ─────────────────────────────────────────────────────────────
const INITIAL_GNSS: GnssState = {
  speedKmh: 0,
  rawSpeedKmh: 0,
  accuracyM: 9999,
  gpsQuality: 'UNKNOWN',
  confidence: 'LOW',
  confidenceScore: 0,
  isReliable: false,
  isTrainMode: false,
  isAtStation: false,
  isInTunnel: false,
  distanceM: 0,
  error: null,
  lastUpdateMs: 0,
  isTracking: false,
  heading: null,
  speedLogs: [],
  positionLogs: [],
};

// ── Context shape ─────────────────────────────────────────────────────────────
interface GnssContextValue {
  gnss: GnssState;
  trips: TripRecord[];
  currentTrip: CurrentTripState | null;
  lastCompletedTrip: TripRecord | null;
  startTracking: () => void;
  stopTracking: () => void;
  startTrip: () => void;
  endTrip: () => Promise<void>;
  deleteTrip: (id: string) => Promise<void>;
  clearTrips: () => Promise<void>;
  exportCSV: () => void;
  exportJSON: () => void;
  clearLastCompletedTrip: () => void;
}

const GnssContext = createContext<GnssContextValue | null>(null);

export function useGnss(): GnssContextValue {
  const ctx = useContext(GnssContext);
  if (!ctx) throw new Error('useGnss must be used inside <GnssProvider>');
  return ctx;
}

// ── Provider ──────────────────────────────────────────────────────────────────
export function GnssProvider({ children }: { children: React.ReactNode }) {
  const [gnss, setGnss] = useState<GnssState>(INITIAL_GNSS);
  const [trips, setTrips] = useState<TripRecord[]>([]);
  const [currentTrip, setCurrentTrip] = useState<CurrentTripState | null>(null);
  const [lastCompletedTrip, setLastCompletedTrip] = useState<TripRecord | null>(null);

  // ── Mutable refs (avoid stale closures in GPS callback) ────────────────────
  const watchId         = useRef<number | null>(null);
  const kalman          = useRef(new KalmanFilter());
  const speedHistory    = useRef<number[]>([]);
  const prevPos         = useRef<{ lat: number; lon: number; ts: number } | null>(null);
  const currentTripRef  = useRef<CurrentTripState | null>(null);
  const cumulDistRef    = useRef(0);          // tracks distanceM outside setState
  const speedLogsRef    = useRef<SpeedLog[]>([]);
  const posLogsRef      = useRef<PositionLog[]>([]);

  // Detection timers
  const highSpeedStart  = useRef<number | null>(null); // for train mode
  const lowSpeedStart   = useRef<number | null>(null);  // for station detection
  const hadGoodLock     = useRef(false);                // for tunnel detection

  // Sync currentTrip to ref so GPS callback always sees latest value
  useEffect(() => { currentTripRef.current = currentTrip; }, [currentTrip]);

  // Load trip history on mount
  useEffect(() => {
    getAllTrips().then(setTrips).catch(console.error);
  }, []);

  // ── GPS position handler ───────────────────────────────────────────────────
  const processPosition = useCallback((pos: GeolocationPosition) => {
    const now = Date.now();
    const { latitude, longitude, accuracy, speed, heading } = pos.coords;
    const accM = accuracy ?? 999;

    // ── Distance increment (before updating prevPos) ──────────────────────
    let incrementM = 0;
    if (prevPos.current) {
      incrementM = haversineDistanceM(
        prevPos.current.lat, prevPos.current.lon,
        latitude, longitude,
      );
    }
    prevPos.current = { lat: latitude, lon: longitude, ts: now };

    // ── Speed extraction ──────────────────────────────────────────────────
    let rawSpeedMs = 0;
    if (speed !== null && speed >= 0) {
      rawSpeedMs = speed;
    } else if (incrementM > 0) {
      const dtSec = Math.max(0.1, (now - (prevPos.current?.ts ?? now)) / 1_000);
      rawSpeedMs = incrementM / dtSec;
    }

    // ── Kalman filter ─────────────────────────────────────────────────────
    let filteredMs = Math.max(0, kalman.current.update(rawSpeedMs, accM, now));

    // ── Drift prevention ──────────────────────────────────────────────────
    if (filteredMs < DRIFT_THRESHOLD_MS && (accM > DRIFT_ACCURACY_LIMIT || rawSpeedMs < 0.3)) {
      filteredMs = 0;
    }

    const filteredKmh = filteredMs * 3.6;
    const rawKmh      = rawSpeedMs  * 3.6;

    // ── Speed history for confidence ──────────────────────────────────────
    speedHistory.current = [
      ...speedHistory.current.slice(-(SPEED_HISTORY_SIZE - 1)),
      filteredKmh,
    ];

    // ── Confidence ────────────────────────────────────────────────────────
    const lastUpdateMs = gnss.lastUpdateMs;
    const timeSinceSec = lastUpdateMs > 0 ? (now - lastUpdateMs) / 1_000 : 0;
    const { label: confidence, score: confidenceScore } = computeConfidence({
      accuracyM: accM,
      recentSpeedsKmh: speedHistory.current,
      timeSinceUpdateSec: timeSinceSec,
    });
    const isReliable = confidence === 'HIGH' && accM < 15;

    // ── GPS quality ───────────────────────────────────────────────────────
    const gpsQuality = toGpsQuality(accM, true);

    // ── Detection: train mode ─────────────────────────────────────────────
    if (filteredKmh >= TRAIN_SPEED_KMH) {
      if (highSpeedStart.current === null) highSpeedStart.current = now;
    } else {
      highSpeedStart.current = null;
    }
    const isTrainMode = highSpeedStart.current !== null &&
      (now - highSpeedStart.current) >= TRAIN_SUSTAIN_MS;

    // ── Detection: station ────────────────────────────────────────────────
    if (filteredKmh < STATION_SPEED_KMH) {
      if (lowSpeedStart.current === null) lowSpeedStart.current = now;
    } else {
      lowSpeedStart.current = null;
    }
    const isAtStation = lowSpeedStart.current !== null &&
      (now - lowSpeedStart.current) >= STATION_SUSTAIN_MS;

    // ── Detection: tunnel ─────────────────────────────────────────────────
    if (accM < 20) hadGoodLock.current = true;
    const isInTunnel = hadGoodLock.current && accM > TUNNEL_ACCURACY_M;

    // ── Cumulative distance ───────────────────────────────────────────────
    const shouldCount = filteredKmh > 2 && incrementM < 500; // ignore teleports
    if (shouldCount) cumulDistRef.current += incrementM;

    // ── History logs ──────────────────────────────────────────────────────
    const newSpeedLog: SpeedLog = { ts: now, speedKmh: filteredKmh, accuracyM: accM, distanceM: cumulDistRef.current };
    speedLogsRef.current = [...speedLogsRef.current.slice(-(MAX_LOGS - 1)), newSpeedLog];

    const newPosLog: PositionLog = { lat: latitude, lon: longitude, ts: now };
    posLogsRef.current = [...posLogsRef.current.slice(-(MAX_LOGS - 1)), newPosLog];

    // ── Update state (single batch) ────────────────────────────────────────
    setGnss((prev) => ({
      speedKmh: filteredKmh,
      rawSpeedKmh: rawKmh,
      accuracyM: accM,
      gpsQuality,
      confidence,
      confidenceScore,
      isReliable,
      isTrainMode,
      isAtStation,
      isInTunnel,
      distanceM: cumulDistRef.current,
      error: null,
      lastUpdateMs: now,
      isTracking: prev.isTracking,
      heading: heading ?? null,
      speedLogs: speedLogsRef.current,
      positionLogs: posLogsRef.current,
    }));

    // ── Update current trip ────────────────────────────────────────────────
    const trip = currentTripRef.current;
    if (trip) {
      setCurrentTrip({
        startTime: trip.startTime,
        maxSpeedKmh: Math.max(trip.maxSpeedKmh, filteredKmh),
        totalDistanceM: trip.totalDistanceM + (shouldCount ? incrementM : 0),
        speedSamples: [...trip.speedSamples, filteredKmh],
      });
    }
  }, [gnss.lastUpdateMs]);

  // ── GPS error handler ──────────────────────────────────────────────────────
  const handleError = useCallback((err: GeolocationPositionError) => {
    const msg =
      err.code === 1 ? 'Location access denied. Enable GPS in browser settings.' :
      err.code === 2 ? 'GPS position unavailable.' :
      'GPS request timed out.';

    // Treat position unavailable as possible tunnel entry
    if (err.code === 2 && hadGoodLock.current) {
      setGnss((prev) => ({ ...prev, isInTunnel: true, error: msg }));
    } else {
      setGnss((prev) => ({ ...prev, error: msg, isTracking: false }));
      watchId.current = null;
    }
  }, []);

  // ── Tracking controls ──────────────────────────────────────────────────────
  const startTracking = useCallback(() => {
    if (!navigator.geolocation) {
      setGnss((prev) => ({ ...prev, error: 'Geolocation is not supported by this browser.' }));
      return;
    }
    if (watchId.current !== null) return;

    // Reset all state
    kalman.current.reset();
    speedHistory.current = [];
    prevPos.current      = null;
    cumulDistRef.current = 0;
    speedLogsRef.current = [];
    posLogsRef.current   = [];
    highSpeedStart.current = null;
    lowSpeedStart.current  = null;
    hadGoodLock.current    = false;

    watchId.current = navigator.geolocation.watchPosition(
      processPosition,
      handleError,
      { enableHighAccuracy: true, maximumAge: 0, timeout: 10_000 },
    );
    setGnss((prev) => ({ ...INITIAL_GNSS, isTracking: true, error: null }));
  }, [processPosition, handleError]);

  const stopTracking = useCallback(() => {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    setGnss((prev) => ({ ...prev, isTracking: false }));
  }, []);

  // ── Trip controls ──────────────────────────────────────────────────────────
  const startTrip = useCallback(() => {
    setCurrentTrip({
      startTime: Date.now(),
      maxSpeedKmh: 0,
      totalDistanceM: 0,
      speedSamples: [],
    });
  }, []);

  const endTrip = useCallback(async () => {
    const trip = currentTripRef.current;
    if (!trip) return;

    const endTime   = Date.now();
    const durationMs = endTime - trip.startTime;
    const avgKmh    = trip.speedSamples.length > 0
      ? trip.speedSamples.reduce((a, b) => a + b, 0) / trip.speedSamples.length
      : 0;

    const record: TripRecord = {
      id: `${trip.startTime}-${Math.random().toString(36).slice(2, 9)}`,
      startTime: trip.startTime,
      endTime,
      durationMs,
      avgSpeedKmh: Math.round(avgKmh * 10) / 10,
      maxSpeedKmh: Math.round(trip.maxSpeedKmh * 10) / 10,
      distanceKm:  Math.round((trip.totalDistanceM / 1000) * 1000) / 1000,
    };

    await saveTrip(record);
    setTrips((prev) => [record, ...prev]);
    setLastCompletedTrip(record);
    setCurrentTrip(null);
  }, []);

  const clearLastCompletedTrip = useCallback(() => setLastCompletedTrip(null), []);

  // ── History controls ───────────────────────────────────────────────────────
  const handleDeleteTrip = useCallback(async (id: string) => {
    await deleteTrip(id);
    setTrips((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleClearTrips = useCallback(async () => {
    await clearAllTrips();
    setTrips([]);
  }, []);

  // ── Export ─────────────────────────────────────────────────────────────────
  const exportCSV = useCallback(() => {
    downloadFile(tripsToCSV(trips), `live-speed-tracker-trips-${Date.now()}.csv`, 'text/csv');
  }, [trips]);

  const exportJSON = useCallback(() => {
    downloadFile(tripsToJSON(trips), `live-speed-tracker-trips-${Date.now()}.json`, 'application/json');
  }, [trips]);

  // ── Cleanup ────────────────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    };
  }, []);

  return (
    <GnssContext.Provider value={{
      gnss,
      trips,
      currentTrip,
      lastCompletedTrip,
      startTracking,
      stopTracking,
      startTrip,
      endTrip,
      deleteTrip: handleDeleteTrip,
      clearTrips: handleClearTrips,
      exportCSV,
      exportJSON,
      clearLastCompletedTrip,
    }}>
      {children}
    </GnssContext.Provider>
  );
}
