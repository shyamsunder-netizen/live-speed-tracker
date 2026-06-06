import type { Confidence } from '@/types/gps';

export interface ConfidenceInput {
  accuracyM: number;
  recentSpeedsKmh: number[];
  timeSinceUpdateSec: number;
}

export interface ConfidenceResult {
  label: Confidence;
  score: number;   // 0-100
}

/**
 * Compute a GPS confidence score from accuracy, speed stability, and fix freshness.
 *
 * Scoring breakdown:
 *   Accuracy   (0-50 pts) — based on horizontal accuracy metres
 *   Stability  (0-35 pts) — low variance across recent speed readings
 *   Freshness  (0-15 pts) — decays after 5 s without a new fix
 */
export function computeConfidence(input: ConfidenceInput): ConfidenceResult {
  // 1. Accuracy component
  const acc = input.accuracyM;
  const accScore =
    acc <= 5  ? 50 :
    acc <= 10 ? 42 :
    acc <= 15 ? 30 :
    acc <= 25 ? 15 :
    acc <= 50 ? 5  : 0;

  // 2. Speed stability — penalises high variance
  const speeds = input.recentSpeedsKmh;
  let stabilityScore = 35;
  if (speeds.length >= 3) {
    const mean = speeds.reduce((a, b) => a + b, 0) / speeds.length;
    const variance = speeds.reduce((s, v) => s + (v - mean) ** 2, 0) / speeds.length;
    stabilityScore = Math.max(0, 35 - variance * 0.3);
  }

  // 3. Fix freshness — full points up to 2 s, zero after 7 s
  const freshnessScore = Math.max(0, 15 - Math.max(0, input.timeSinceUpdateSec - 2) * 3);

  const score = Math.min(100, Math.max(0, Math.round(accScore + stabilityScore + freshnessScore)));

  const label: Confidence =
    score >= 65 ? 'HIGH' :
    score >= 35 ? 'MEDIUM' : 'LOW';

  return { label, score };
}
