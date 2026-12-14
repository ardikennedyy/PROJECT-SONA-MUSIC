import { Track } from '../types/music';

const DB_NAME = 'sona_offline_audio_v1';
const STORE_NAME = 'tracks';
const DB_VERSION = 1;

export interface OfflineTrackRecord {
  id: string;
  track: Track;
  blob: Blob;
  sizeBytes: number;
  downloadedAt: number;
}

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open offline DB'));
  });
}

export async function saveOfflineTrackBlob(track: Track, blob: Blob): Promise<OfflineTrackRecord> {
  const db = await openOfflineDb();
  const cleanTrack: Track = {
    ...track,
    audioUrl: undefined, // Never persist transient blob: URLs; recreated on hydrate
  };
  const record: OfflineTrackRecord = {
    id: track.id,
    track: cleanTrack,
    blob,
    sizeBytes: blob.size,
    downloadedAt: Date.now(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to save offline track'));
  });

  db.close();
  return record;
}

export async function loadAllOfflineTracks(): Promise<
  { track: Track; sizeBytes: number; downloadedAt: number }[]
> {
  try {
    const db = await openOfflineDb();
    const records = await new Promise<OfflineTrackRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as OfflineTrackRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();

    return records
      .sort((a, b) => b.downloadedAt - a.downloadedAt)
      .map((rec) => {
        const objectUrl = URL.createObjectURL(rec.blob);
        return {
          track: {
            ...rec.track,
            audioUrl: objectUrl,
            isLocal: true,
            isOnline: false,
            isFullStream: true,
          },
          sizeBytes: rec.sizeBytes,
          downloadedAt: rec.downloadedAt,
        };
      });
  } catch {
    return [];
  }
}

export async function deleteOfflineTrack(trackId: string): Promise<void> {
  try {
    const db = await openOfflineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(trackId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
