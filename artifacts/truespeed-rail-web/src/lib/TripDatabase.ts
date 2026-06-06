import type { TripRecord } from '@/types/gps';

const DB_NAME = 'TrueSpeedRailDB';
const DB_VERSION = 1;
const STORE = 'trips';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' });
        store.createIndex('startTime', 'startTime', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveTrip(trip: TripRecord): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const req = tx.objectStore(STORE).put(trip);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getAllTrips(): Promise<TripRecord[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).index('startTime').getAll();
    req.onsuccess = () => resolve((req.result as TripRecord[]).reverse());
    req.onerror = () => reject(req.error);
  });
}

export async function deleteTrip(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const req = tx.objectStore(STORE).delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function clearAllTrips(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const req = tx.objectStore(STORE).clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

// ── Export helpers ─────────────────────────────────────────────────────────

export function tripsToCSV(trips: TripRecord[]): string {
  const header = 'id,startTime,endTime,durationMs,avgSpeedKmh,maxSpeedKmh,distanceKm';
  const rows = trips.map((t) =>
    [
      t.id,
      new Date(t.startTime).toISOString(),
      new Date(t.endTime).toISOString(),
      t.durationMs,
      t.avgSpeedKmh.toFixed(2),
      t.maxSpeedKmh.toFixed(2),
      t.distanceKm.toFixed(3),
    ].join(',')
  );
  return [header, ...rows].join('\n');
}

export function tripsToJSON(trips: TripRecord[]): string {
  return JSON.stringify(trips, null, 2);
}

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
