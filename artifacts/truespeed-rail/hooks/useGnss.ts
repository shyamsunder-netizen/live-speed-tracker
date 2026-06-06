import { useEffect, useRef, useState, useCallback } from 'react';
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { useGnssStore } from '../stores/gnssStore';
import { KalmanFilter } from '../services/KalmanFilter';
import { computeConfidence } from '../services/ConfidenceEngine';
import type { TravelMode, GnssStatus } from '../types/gnss';

// ── Tuning constants ──────────────────────────────────────────────────────────
const TRAIN_SPEED_KMH = 30;      // above this + stable heading → TRAIN MODE
const STATION_SPEED_KMH = 2;     // below this for 30 s → AT STATION
const STATION_DURATION_MS = 30_000;
const DRIFT_SPEED_MS = 0.28;     // 1 km/h – below this we clamp to zero
const DRIFT_ACCURACY_M = 15;     // if accuracy poor AND speed tiny, treat as drift
const TUNNEL_TIMEOUT_MS = 5_000; // no fix for 5 s → GNSS SIGNAL LOST
const SPEED_HISTORY = 8;         // readings to keep for variance
const HEADING_HISTORY = 5;       // readings for direction-stability check
const HEADING_VARIANCE_THRESHOLD = 15; // degrees

export interface UseGnssReturn {
  permissionGranted: boolean;
  permissionRequested: boolean;
  canAskAgain: boolean;
  requestPermission: () => Promise<boolean>;
}

export function useGnss(): UseGnssReturn {
  const update = useGnssStore((s) => s.update);

  const [permissionGranted, setPermissionGranted] = useState(false);
  const [permissionRequested, setPermissionRequested] = useState(false);
  const [canAskAgain, setCanAskAgain] = useState(true);

  const kalman = useRef(new KalmanFilter());
  const speedHistory = useRef<number[]>([]);
  const headingHistory = useRef<number[]>([]);
  const stationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tunnelTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const subscription = useRef<Location.LocationSubscription | null>(null);
  const isActive = useRef(true);
  const isAtStationRef = useRef(false);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (Platform.OS === 'web') return false;
    const { status, canAskAgain: caa } = await Location.requestForegroundPermissionsAsync();
    const granted = status === 'granted';
    setPermissionGranted(granted);
    setPermissionRequested(true);
    setCanAskAgain(caa);
    return granted;
  }, []);

  // ── Check existing permission on mount ───────────────────────────────────
  useEffect(() => {
    if (Platform.OS === 'web') return;
    Location.getForegroundPermissionsAsync().then(({ status, canAskAgain: caa }) => {
      const granted = status === 'granted';
      setPermissionGranted(granted);
      setPermissionRequested(true);
      setCanAskAgain(caa);
    });
  }, []);

  // ── Start location watching once permission granted ───────────────────────
  useEffect(() => {
    if (!permissionGranted || Platform.OS === 'web') return;

    isActive.current = true;

    const startWatching = async () => {
      try {
        subscription.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.BestForNavigation,
            timeInterval: 1000,
            distanceInterval: 0,
          },
          (loc) => {
            if (!isActive.current) return;
            handleLocation(loc);
          }
        );
      } catch {
        update({ gnssStatus: 'lost', isReliable: false });
      }
    };

    startWatching();

    return () => {
      isActive.current = false;
      subscription.current?.remove();
      subscription.current = null;
      if (tunnelTimer.current) clearTimeout(tunnelTimer.current);
      if (stationTimer.current) clearTimeout(stationTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permissionGranted]);

  function handleLocation(loc: Location.LocationObject) {
    const now = Date.now();
    const { speed, accuracy, heading } = loc.coords;

    // ── Tunnel detection: reschedule timeout on every valid fix ──────────
    if (tunnelTimer.current) clearTimeout(tunnelTimer.current);
    tunnelTimer.current = setTimeout(() => {
      if (isActive.current) {
        update({ isTunnelDetected: true, gnssStatus: 'lost', isReliable: false });
      }
    }, TUNNEL_TIMEOUT_MS);

    const rawSpeedMs = speed !== null && speed !== undefined && speed >= 0 ? speed : 0;
    const hAcc = accuracy !== null && accuracy !== undefined && accuracy > 0 ? accuracy : 999;

    // ── Kalman filter ────────────────────────────────────────────────────
    let filteredMs = Math.max(0, kalman.current.update(rawSpeedMs, hAcc, now));

    // ── Drift prevention ─────────────────────────────────────────────────
    const isDrift = filteredMs < DRIFT_SPEED_MS && (hAcc > DRIFT_ACCURACY_M || rawSpeedMs < 0.3);
    if (isDrift) filteredMs = 0;

    const rawKmh = rawSpeedMs * 3.6;
    const filteredKmh = filteredMs * 3.6;

    // ── Speed history ────────────────────────────────────────────────────
    speedHistory.current = [...speedHistory.current.slice(-(SPEED_HISTORY - 1)), filteredKmh];

    // ── Heading history ──────────────────────────────────────────────────
    if (heading !== null && heading >= 0) {
      headingHistory.current = [...headingHistory.current.slice(-(HEADING_HISTORY - 1)), heading];
    }

    // ── Estimate satellite count from accuracy ────────────────────────────
    const satsUsed =
      hAcc < 5 ? 11 :
      hAcc < 8 ? 9 :
      hAcc < 12 ? 7 :
      hAcc < 25 ? 5 :
      hAcc < 50 ? 3 : 1;
    const satsVisible = Math.min(16, satsUsed + 3);

    // ── Confidence engine ────────────────────────────────────────────────
    const timeSinceSec = 0; // fresh — just received
    const { score: confidence, label: confidenceLabel, signalStrength } = computeConfidence({
      accuracy: hAcc,
      satellitesUsed: satsUsed,
      satellitesVisible: satsVisible,
      recentSpeedsKmh: speedHistory.current,
      timeSinceUpdateSec: timeSinceSec,
    });

    const isReliable = confidence >= 50 && hAcc <= 50;
    const gnssStatus: GnssStatus = isReliable ? 'acquired' : 'unreliable';

    // ── Direction stability for train detection ───────────────────────────
    let directionStable = headingHistory.current.length < 3;
    if (headingHistory.current.length >= 3) {
      const last = headingHistory.current[headingHistory.current.length - 1]!;
      const totalVariance = headingHistory.current.reduce((sum, h) => {
        const diff = Math.abs(h - last);
        return sum + Math.min(diff, 360 - diff);
      }, 0) / headingHistory.current.length;
      directionStable = totalVariance < HEADING_VARIANCE_THRESHOLD;
    }

    // ── Travel mode ──────────────────────────────────────────────────────
    let travelMode: TravelMode = 'idle';
    if (filteredKmh >= TRAIN_SPEED_KMH && directionStable) {
      travelMode = 'train';
    } else if (filteredKmh > 2) {
      travelMode = 'moving';
    }

    // ── Station detection ────────────────────────────────────────────────
    if (filteredKmh < STATION_SPEED_KMH) {
      if (!stationTimer.current) {
        stationTimer.current = setTimeout(() => {
          if (isActive.current) {
            isAtStationRef.current = true;
            update({ isAtStation: true });
          }
        }, STATION_DURATION_MS);
      }
    } else {
      if (stationTimer.current) {
        clearTimeout(stationTimer.current);
        stationTimer.current = null;
      }
      if (isAtStationRef.current) {
        isAtStationRef.current = false;
        update({ isAtStation: false });
      }
    }

    update({
      rawSpeedKmh: rawKmh,
      filteredSpeedKmh: filteredKmh,
      confidence,
      confidenceLabel,
      accuracy: hAcc,
      satellitesUsed: satsUsed,
      satellitesVisible: satsVisible,
      signalStrength,
      lastUpdate: now,
      travelMode,
      isTunnelDetected: false,
      isReliable,
      gnssStatus,
    });
  }

  return { permissionGranted, permissionRequested, canAskAgain, requestPermission };
}
