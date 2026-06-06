import { create } from 'zustand';
import type { ProcessedGnssState } from '../types/gnss';

const INITIAL: ProcessedGnssState = {
  rawSpeedKmh: 0,
  filteredSpeedKmh: 0,
  confidence: 0,
  confidenceLabel: 'Unreliable',
  accuracy: 9999,
  satellitesUsed: 0,
  satellitesVisible: 0,
  signalStrength: 0,
  lastUpdate: 0,
  travelMode: 'idle',
  isTunnelDetected: false,
  isAtStation: false,
  isReliable: false,
  gnssStatus: 'searching',
};

interface GnssStore {
  gnss: ProcessedGnssState;
  update: (patch: Partial<ProcessedGnssState>) => void;
  reset: () => void;
}

export const useGnssStore = create<GnssStore>((set) => ({
  gnss: INITIAL,
  update: (patch) => set((s) => ({ gnss: { ...s.gnss, ...patch } })),
  reset: () => set({ gnss: INITIAL }),
}));
