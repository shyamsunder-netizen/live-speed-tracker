/**
 * Adaptive 1-D Kalman Filter for GNSS speed measurement.
 *
 * State   : speed in m/s
 * Model   : constant velocity (no acceleration term)
 * Noise R : scales dynamically with GPS horizontal accuracy (Doppler proxy)
 * Noise Q : scales with elapsed time so variable-rate updates are handled
 */
export class KalmanFilter {
  private P: number = 100;   // initial error covariance (large → high uncertainty)
  private x: number = 0;    // state estimate (m/s)
  private readonly baseQ: number = 0.25; // base process noise variance
  private initialized: boolean = false;
  private lastTimestamp: number = 0;

  /**
   * Feed a new GPS measurement into the filter.
   *
   * @param measurement  Raw speed reading in m/s (must be ≥ 0)
   * @param accuracy     GPS horizontal accuracy in metres
   * @param timestamp    Epoch ms of this reading
   * @returns            Filtered speed estimate in m/s
   */
  update(measurement: number, accuracy: number, timestamp: number): number {
    // GPS Doppler speed accuracy is empirically ~8 % of horizontal accuracy
    const speedAccuracyMs = Math.max(0.05, accuracy * 0.08);
    const R = speedAccuracyMs * speedAccuracyMs;

    if (!this.initialized) {
      this.x = measurement;
      this.P = R;
      this.initialized = true;
      this.lastTimestamp = timestamp;
      return measurement;
    }

    // Time-scaled process noise
    const dt = Math.max(0.1, (timestamp - this.lastTimestamp) / 1000);
    this.lastTimestamp = timestamp;
    const Q = this.baseQ * dt;

    // --- Predict ---
    const xPred = this.x;
    const PPred = this.P + Q;

    // --- Innovation (pre-fit residual) ---
    const y = measurement - xPred;
    const S = PPred + R; // innovation covariance

    // Outlier rejection: gate at 4-sigma
    if (this.initialized && Math.abs(y) > 4 * Math.sqrt(S)) {
      this.P = PPred; // keep covariance growing
      return this.x;  // ignore outlier
    }

    // --- Update ---
    const K = PPred / S;
    this.x = xPred + K * y;
    this.P = (1 - K) * PPred;

    return this.x;
  }

  reset(): void {
    this.P = 100;
    this.x = 0;
    this.initialized = false;
    this.lastTimestamp = 0;
  }

  get estimate(): number {
    return this.x;
  }
}
