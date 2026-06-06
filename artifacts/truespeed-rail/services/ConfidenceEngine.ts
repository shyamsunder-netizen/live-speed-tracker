import type { ConfidenceLabel } from '../types/gnss';

export interface ConfidenceInput {
  accuracy: number;
  satellitesUsed: number;
  satellitesVisible: number;
  recentSpeedsKmh: number[];
  timeSinceUpdateSec: number;
}

export interface ConfidenceResult {
  score: number;
  label: ConfidenceLabel;
  signalStrength: number;
}

/**
 * Compute a 0-100 confidence score for the current GNSS speed reading.
 *
 * Weighted components:
 *   Accuracy     (0-35 pts): exponential decay vs accuracy in metres
 *   Satellites   (0-35 pts): linear scale, normalised to 10 sats = full
 *   Stability    (0-20 pts): speed variance over recent window
 *   Freshness    (0-10 pts): time since last GPS fix
 */
export function computeConfidence(input: ConfidenceInput): ConfidenceResult {
  // 1. Accuracy score — 3 m → 35 pts, 50 m → ~1 pt
  const accScore = Math.max(0, Math.min(35, 35 * Math.exp(-0.07 * (input.accuracy - 3))));

  // 2. Satellite score — 10+ sats → 35 pts, linear below
  const satRatio = Math.min(1, input.satellitesUsed / 10);
  const satScore = satRatio * 35;

  // 3. Speed stability — low variance → high score
  let stabilityScore = 20;
  const speeds = input.recentSpeedsKmh;
  if (speeds.length >= 3) {
    const mean = speeds.reduce((a, b) => a + b, 0) / speeds.length;
    const variance = speeds.reduce((s, v) => s + (v - mean) ** 2, 0) / speeds.length;
    // variance in (km/h)²: <4 → 20 pts, 100+ → 0 pts
    stabilityScore = Math.max(0, 20 - variance * 0.2);
  }

  // 4. Freshness — 0 s → 10 pts, 5 s → 0 pts
  const freshnessScore = Math.max(0, 10 - input.timeSinceUpdateSec * 2);

  const raw = accScore + satScore + stabilityScore + freshnessScore;
  const score = Math.min(100, Math.max(0, Math.round(raw)));

  let label: ConfidenceLabel;
  if (score >= 85) label = 'Very High';
  else if (score >= 70) label = 'High';
  else if (score >= 50) label = 'Medium';
  else if (score >= 30) label = 'Low';
  else label = 'Unreliable';

  // Signal strength (0-100) — satellite + accuracy weighted
  const signalStrength = Math.round(Math.min(100, (satScore / 35) * 60 + (accScore / 35) * 40));

  return { score, label, signalStrength };
}
