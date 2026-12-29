/**
 * Client-side media compression and IndexedDB local storage for:
 * - Payment verification videos (full blob replay in Admin Console)
 * - User-uploaded MP3/WAV/M4A songs (real playback directly in Sonora PlayerBar)
 * - Compressed JPEG screenshots/covers/canvas banners (<= 160-200KB for Firestore)
 */

const DB_NAME = 'sonora_media_store';
const VIDEO_STORE = 'videos';
const AUDIO_STORE = 'audios';
const OFFLINE_STORE = 'offline_downloads';

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 3);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(VIDEO_STORE)) {
        db.createObjectStore(VIDEO_STORE);
      }
      if (!db.objectStoreNames.contains(AUDIO_STORE)) {
        db.createObjectStore(AUDIO_STORE);
      }
      if (!db.objectStoreNames.contains(OFFLINE_STORE)) {
        db.createObjectStore(OFFLINE_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveBlob(storeName: string, key: string, blob: Blob): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore if IndexedDB blocked
  }
}

async function getRawRecord<T = unknown>(storeName: string, key?: string): Promise<T | undefined> {
  if (!key) return undefined;
  try {
    const db = await openMediaDb();
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return undefined;
  }
}

async function getBlobUrl(storeName: string, key?: string): Promise<string | null> {
  const blob = await getRawRecord<Blob>(storeName, key);
  if (!blob) return null;
  return URL.createObjectURL(blob);
}

export const saveLocalVideoBlob = (key: string, blob: Blob) => saveBlob(VIDEO_STORE, key, blob);
export const getLocalVideoUrl = (key?: string) => getBlobUrl(VIDEO_STORE, key);

export const saveLocalAudioBlob = (key: string, blob: Blob) => saveBlob(AUDIO_STORE, key, blob);
export const getLocalAudioUrl = (key?: string) => getBlobUrl(AUDIO_STORE, key);

export interface OfflineTrackRecord {
  trackId: string;
  title: string;
  artistName: string;
  savedAt: string;
  source?: 'subscription' | 'purchase' | 'free';
  byteSize?: number;
  audioBlob?: Blob;
  synthPreset?: string;
}

export interface OfflineStorageStats {
  count: number;
  usedBytes: number;
  quotaBytes: number;
  browserUsageBytes: number;
}

export async function saveOfflineTrack(record: OfflineTrackRecord, localAudioKey?: string): Promise<OfflineTrackRecord> {
  let blobToStore = record.audioBlob;
  if (!blobToStore && localAudioKey) {
    blobToStore = await getRawRecord<Blob>(AUDIO_STORE, localAudioKey);
  }
  const estimatedBytes = blobToStore ? blobToStore.size : 24576; // compact offline synth descriptor estimate
  const finalRec: OfflineTrackRecord = {
    ...record,
    byteSize: estimatedBytes,
    audioBlob: blobToStore,
  };
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(OFFLINE_STORE, 'readwrite');
      tx.objectStore(OFFLINE_STORE).put(finalRec, record.trackId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    throw new Error('Stockage hors-ligne indisponible sur ce navigateur.');
  }
  return finalRec;
}

export async function removeOfflineTrack(trackId: string): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(OFFLINE_STORE, 'readwrite');
      tx.objectStore(OFFLINE_STORE).delete(trackId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore if IndexedDB blocked
  }
}

export async function clearAllOfflineTracks(): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(OFFLINE_STORE, 'readwrite');
      tx.objectStore(OFFLINE_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore if IndexedDB blocked
  }
}

export async function isTrackDownloadedOffline(trackId: string): Promise<boolean> {
  const rec = await getRawRecord<OfflineTrackRecord>(OFFLINE_STORE, trackId);
  return Boolean(rec);
}

export async function getOfflineTrackUrl(trackId: string): Promise<string | null> {
  const rec = await getRawRecord<OfflineTrackRecord>(OFFLINE_STORE, trackId);
  if (!rec?.audioBlob) return null;
  return URL.createObjectURL(rec.audioBlob);
}

export async function getAllOfflineTrackIds(): Promise<string[]> {
  try {
    const db = await openMediaDb();
    return await new Promise<string[]>((resolve, reject) => {
      const tx = db.transaction(OFFLINE_STORE, 'readonly');
      const req = tx.objectStore(OFFLINE_STORE).getAllKeys();
      req.onsuccess = () => resolve((req.result || []).map((k) => String(k)));
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getAllOfflineRecords(): Promise<OfflineTrackRecord[]> {
  try {
    const db = await openMediaDb();
    return await new Promise<OfflineTrackRecord[]>((resolve, reject) => {
      const tx = db.transaction(OFFLINE_STORE, 'readonly');
      const req = tx.objectStore(OFFLINE_STORE).getAll();
      req.onsuccess = () => resolve((req.result || []) as OfflineTrackRecord[]);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getOfflineStorageStats(): Promise<OfflineStorageStats> {
  const records = await getAllOfflineRecords();
  const usedBytes = records.reduce(
    (sum, rec) => sum + (rec.byteSize || rec.audioBlob?.size || 24576),
    0
  );
  let quotaBytes = 100 * 1024 * 1024;
  let browserUsageBytes = usedBytes;
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      if (est.quota) quotaBytes = est.quota;
      if (est.usage) browserUsageBytes = est.usage;
    }
  } catch {
    // ignore storage estimate error
  }
  return {
    count: records.length,
    usedBytes,
    quotaBytes,
    browserUsageBytes,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} Go`;
}

export async function getAudioDurationFromFile(file: File): Promise<number> {
  const url = URL.createObjectURL(file);
  try {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.src = url;
    await new Promise<void>((resolve, reject) => {
      audio.onloadedmetadata = () => resolve();
      audio.onerror = () => reject(new Error('Audio non lisible'));
    });
    return Math.max(10, Math.min(7200, Math.round(audio.duration || 180)));
  } catch {
    return 180;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function compressImageToDataUrl(
  file: File,
  maxWidth = 900,
  quality = 0.72
): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Image invalide'));
    el.src = dataUrl;
  });

  const ratio = Math.min(1, maxWidth / img.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * ratio);
  canvas.height = Math.round(img.height * ratio);
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl.slice(0, 155000);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  let compressed = canvas.toDataURL('image/jpeg', quality);
  if (compressed.length > 155000) {
    compressed = canvas.toDataURL('image/jpeg', 0.48);
  }
  return compressed.slice(0, 158000);
}

export async function extractVideoPosterAndDuration(
  file: File
): Promise<{ posterDataUrl: string; durationSec: number }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = objectUrl;

    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Impossible de lire la vidéo'));
    });

    const durationSec = Math.min(600, Math.round(video.duration || 0));
    const seekTime = Math.min(1, Math.max(0, video.duration / 4));
    await new Promise<void>((resolve) => {
      video.onseeked = () => resolve();
      video.onerror = () => resolve();
      video.currentTime = seekTime;
    });

    const maxW = 540;
    const ratio = video.videoWidth > 0 ? Math.min(1, maxW / video.videoWidth) : 1;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(160, Math.round((video.videoWidth || 320) * ratio));
    canvas.height = Math.max(100, Math.round((video.videoHeight || 180) * ratio));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    }
    const posterDataUrl = canvas.toDataURL('image/jpeg', 0.65).slice(0, 115000);
    return { posterDataUrl, durationSec };
  } catch {
    return { posterDataUrl: '', durationSec: 0 };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function formatMoney(amount: number, symbol: string): string {
  const formatted = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
  return `${formatted} ${symbol}`;
}
