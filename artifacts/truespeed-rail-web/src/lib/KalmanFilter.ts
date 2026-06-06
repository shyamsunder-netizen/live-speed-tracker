/**
 * Adaptive 1-D Kalman Filter for GPS speed smoothing.
 *
 * State   : speed in m/s
 * Model   : constant velocity (zero-acceleration assumption)
 * R       : measurement noise — scales with GPS horizontal accuracy
 * Q       : process noise   — scales with time delta (variable update rate)
 */
export class KalmanFilter {
  private P = 100;        // error covariance (large = high uncertainty on start)
  private x = 0;         // state estimate (m/s)
  private readonly baseQ = 0.25; // base process noise variance (m/s)²
  private initialized = false;
  private lastTs = 0;

  /**
   * Push a new GPS measurement through the filter.
   * @param measurement  Raw speed in m/s (must be ≥ 0)
   * @param accuracyM    GPS horizontal accuracy in metres
   * @param timestampMs  Wall-clock time of this measurement (ms)
   * @returns            Filtered speed estimate in m/s
   */
  update(measurement: number, accuracyM: number, timestampMs: number): number {
    // GPS Doppler speed accuracy is empirically ~8 % of horizontal accuracy
    const speedAcc = Math.max(0.05, accuracyM * 0.08);
    const R = speedAcc * speedAcc;

    if (!this.initialized) {
      this.x = measurement;
      this.P = R;
      this.initialized = true;
      this.lastTs = timestampMs;
      return measurement;
    }

    // Time-scaled process noise handles variable GPS update rates
    const dt = Math.max(0.1, (timestampMs - this.lastTs) / 1_000);
    this.lastTs = timestampMs;
    const Q = this.baseQ * dt;

    // Predict
    const xPred = this.x;
    const PPred = this.P + Q;

    // Innovation
    const y = measurement - xPred;
    const S = PPred + R;

    // Outlier rejection — ignore readings > 4σ from prediction
    if (Math.abs(y) > 4 * Math.sqrt(S)) {
      this.P = PPred;
      return this.x;
    }

    // Update
    const K = PPred / S;
    this.x = xPred + K * y;
    this.P = (1 - K) * PPred;

    return this.x;
  }

  reset(): void {
    this.P = 100;
    this.x = 0;
    this.initialized = false;
    this.lastTs = 0;
  }

  get estimate(): number { return this.x; }
}
