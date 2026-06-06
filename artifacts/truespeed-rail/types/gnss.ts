export interface ProcessedGnssState {
  rawSpeedKmh: number;
  filteredSpeedKmh: number;
  confidence: number;
  confidenceLabel: ConfidenceLabel;
  accuracy: number;
  satellitesUsed: number;
  satellitesVisible: number;
  signalStrength: number;
  lastUpdate: number;
  travelMode: TravelMode;
  isTunnelDetected: boolean;
  isAtStation: boolean;
  isReliable: boolean;
  gnssStatus: GnssStatus;
}

export type ConfidenceLabel = 'Very High' | 'High' | 'Medium' | 'Low' | 'Unreliable';
export type TravelMode = 'idle' | 'moving' | 'train';
export type GnssStatus = 'searching' | 'acquired' | 'lost' | 'unreliable';
