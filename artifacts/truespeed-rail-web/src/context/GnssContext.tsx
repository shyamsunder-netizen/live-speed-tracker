import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import { KalmanFilter } from '@/lib/KalmanFilter';
import { computeConfidence } from '@/lib/ConfidenceEngine';
import { haversineDistanceM } from '@/lib/haversine';
import { saveTrip, getAllTrips, deleteTrip, clearAllTrips, tripsToCSV, tripsToJSON, downloadFile } from '@/lib/TripDatabase';
import type { Confidence, GnssState, TripRecord, CurrentTripState } from '@/types/gps';

// ── Tuning ────────────────────────────────────────────────────────────────────
const DRIFT_THRESHOLD_MS = 0.28; // 1 km/h — below this clamp to 0
const DRIFT_ACCURACY_LIMIT = 15; // metres — above this AND slow → drift
const SPEED_HISTORY_SIZE = 8;

// ── Initial state ─────────────────────────────────────────────────────────────
const INITIAL_GNSS: GnssState = {
  speedKmh: 0,
  rawSpeedKmh: 0,
  accuracyM: 9999,
  confidence: 'LOW',
  confidenceScore: 0,
  isReliable: false,
  distanceM: 0,
  error: null,
  lastUpdateMs: 0,
  isTracking: false,
  heading: null,
};

// ── Context shape ─────────────────────────────────────────────────────────────
interface GnssContextValue {
  gnss: GnssState;
  trips: TripRecord[];
  currentTrip: CurrentTripState | null;
  startTracking: () => void;
  stopTracking: () => void;
  startTrip: () => void;
  endTrip: () => Promise<void>;
  deleteTrip: (id: string) => Promise<void>;
  clearTrips: () => Promise<void>;
  exportCSV: () => void;
  exportJSON: () => void;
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

  const watchId = useRef<number | null>(null);
  const kalman = useRef(new KalmanFilter());
  const speedHistory = useRef<number[]>([]);
  const prevPos = useRef<{ lat: number; lon: number; ts: number } | null>(null);
  const currentTripRef = useRef<CurrentTripState | null>(null);

  // Keep ref in sync with state (so GPS callback can read it without stale closure)
  useEffect(() => { currentTripRef.current = currentTrip; }, [currentTrip]);

  // Load trip history on mount
  useEffect(() => {
    getAllTrips().then(setTrips).catch(console.error);
  }, []);

  const processPosition = useCallback((pos: GeolocationPosition) => {
    const now = Date.now();
    const { latitude, longitude, accuracy, speed, heading } = pos.coords;

    // ── Speed extraction ──────────────────────────────────────────────────
    let rawSpeedMs = 0;

    if (speed !== null && speed >= 0) {
      rawSpeedMs = speed; // primary: Doppler
    } else if (prevPos.current) {
      // Fallback: distance / time
      const distM = haversineDistanceM(
        prevPos.current.lat, prevPos.current.lon,
        latitude, longitude,
      );
      const dtSec = (now - prevPos.current.ts) / 1_000;
      rawSpeedMs = dtSec > 0 ? distM / dtSec : 0;
    }

    prevPos.current = { lat: latitude, lon: longitude, ts: now };

    const accM = accuracy ?? 999;

    // ── Kalman filter ─────────────────────────────────────────────────────
    let filteredMs = Math.max(0, kalman.current.update(rawSpeedMs, accM, now));

    // ── Drift prevention ──────────────────────────────────────────────────
    const isDrift = filteredMs < DRIFT_THRESHOLD_MS && (accM > DRIFT_ACCURACY_LIMIT || rawSpeedMs < 0.3);
    if (isDrift) filteredMs = 0;

    const filteredKmh = filteredMs * 3.6;
    const rawKmh = rawSpeedMs * 3.6;

    // ── Speed history ─────────────────────────────────────────────────────
    speedHistory.current = [
      ...speedHistory.current.slice(-(SPEED_HISTORY_SIZE - 1)),
      filteredKmh,
    ];

    // ── Confidence ────────────────────────────────────────────────────────
    const timeSinceUpdateSec = gnss.lastUpdateMs > 0
      ? (now - gnss.lastUpdateMs) / 1_000 : 0;

    const { label: confidence, score: confidenceScore } = computeConfidence({
      accuracyM: accM,
      recentSpeedsKmh: speedHistory.current,
      timeSinceUpdateSec,
    });

    const isReliable = confidence === 'HIGH' && accM < 15;

    // ── Distance accumulation ─────────────────────────────────────────────
    setGnss((prev) => {
      const newDistanceM = prev.distanceM + (
        prevPos.current && filteredKmh > 2
          ? haversineDistanceM(
              latitude, longitude,
              prevPos.current.lat, prevPos.current.lon
            )
          : 0
      );

      return {
        speedKmh: filteredKmh,
        rawSpeedKmh: rawKmh,
        accuracyM: accM,
        confidence,
        confidenceScore,
        isReliable,
        distanceM: newDistanceM,
        error: null,
        lastUpdateMs: now,
        isTracking: prev.isTracking,
        heading: heading ?? null,
      };
    });

    // ── Update current trip ───────────────────────────────────────────────
    const trip = currentTripRef.current;
    if (trip) {
      setCurrentTrip({
        startTime: trip.startTime,
        maxSpeedKmh: Math.max(trip.maxSpeedKmh, filteredKmh),
        totalDistanceM: trip.totalDistanceM + (filteredKmh > 2 && prevPos.current
          ? haversineDistanceM(
              latitude, longitude,
              prevPos.current.lat, prevPos.current.lon
            )
          : 0),
        speedSamples: [...trip.speedSamples, filteredKmh],
      });
    }
  }, [gnss.lastUpdateMs]);

  const handleError = useCallback((err: GeolocationPositionError) => {
    const msg =
      err.code === 1 ? 'Location access denied. Enable GPS in browser settings.' :
      err.code === 2 ? 'GPS position unavailable.' :
      'GPS request timed out.';
    setGnss((prev) => ({ ...prev, error: msg, isTracking: false }));
    watchId.current = null;
  }, []);

  const startTracking = useCallback(() => {
    if (!navigator.geolocation) {
      setGnss((prev) => ({ ...prev, error: 'Geolocation is not supported by this browser.' }));
      return;
    }
    if (watchId.current !== null) return; // already watching

    kalman.current.reset();
    speedHistory.current = [];
    prevPos.current = null;

    watchId.current = navigator.geolocation.watchPosition(
      processPosition,
      handleError,
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 10_000,
      },
    );
    setGnss((prev) => ({ ...prev, isTracking: true, error: null, distanceM: 0 }));
  }, [processPosition, handleError]);

  const stopTracking = useCallback(() => {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    setGnss((prev) => ({ ...prev, isTracking: false }));
  }, []);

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

    const endTime = Date.now();
    const durationMs = endTime - trip.startTime;
    const avgSpeedKmh = trip.speedSamples.length > 0
      ? trip.speedSamples.reduce((a, b) => a + b, 0) / trip.speedSamples.length
      : 0;

    const record: TripRecord = {
      id: `${trip.startTime}-${Math.random().toString(36).slice(2, 9)}`,
      startTime: trip.startTime,
      endTime,
      durationMs,
      avgSpeedKmh: Math.round(avgSpeedKmh * 10) / 10,
      maxSpeedKmh: Math.round(trip.maxSpeedKmh * 10) / 10,
      distanceKm: Math.round((trip.totalDistanceM / 1000) * 1000) / 1000,
    };

    await saveTrip(record);
    setTrips((prev) => [record, ...prev]);
    setCurrentTrip(null);
  }, []);

  const handleDeleteTrip = useCallback(async (id: string) => {
    await deleteTrip(id);
    setTrips((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleClearTrips = useCallback(async () => {
    await clearAllTrips();
    setTrips([]);
  }, []);

  const exportCSV = useCallback(() => {
    const csv = tripsToCSV(trips);
    downloadFile(csv, `truespeed-trips-${Date.now()}.csv`, 'text/csv');
  }, [trips]);

  const exportJSON = useCallback(() => {
    const json = tripsToJSON(trips);
    downloadFile(json, `truespeed-trips-${Date.now()}.json`, 'application/json');
  }, [trips]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current);
      }
    };
  }, []);

  return (
    <GnssContext.Provider value={{
      gnss,
      trips,
      currentTrip,
      startTracking,
      stopTracking,
      startTrip,
      endTrip,
      deleteTrip: handleDeleteTrip,
      clearTrips: handleClearTrips,
      exportCSV,
      exportJSON,
    }}>
      {children}
    </GnssContext.Provider>
  );
}
