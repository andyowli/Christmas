import { DEFAULT_PHOTOS, MAX_PHOTOS, type PhotoItem, type WishItem } from "./types";

const DB_NAME = "victoria-harbour-lights";
const DB_VERSION = 1;
const PHOTO_STORE = "photos";
const WISH_STORE = "wishes";
const MODE_KEY = "victoria-harbour-display-mode";

type StoredPhoto = {
  id: string;
  name: string;
  blob: Blob;
  order: number;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PHOTO_STORE)) {
        db.createObjectStore(PHOTO_STORE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(WISH_STORE)) {
        db.createObjectStore(WISH_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function loadCustomPhotos(): Promise<PhotoItem[]> {
  if (typeof indexedDB === "undefined") return [];
  const db = await openDb();
  const rows = await new Promise<StoredPhoto[]>((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE, "readonly");
    const request = tx.objectStore(PHOTO_STORE).getAll();
    request.onsuccess = () => resolve((request.result as StoredPhoto[]) ?? []);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return rows
    .sort((a, b) => a.order - b.order)
    .slice(0, MAX_PHOTOS)
    .map((row) => ({
      id: row.id,
      name: row.name,
      src: URL.createObjectURL(row.blob),
      custom: true,
    }));
}

export async function saveCustomPhotos(files: { id: string; name: string; blob: Blob }[]): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(PHOTO_STORE, "readwrite");
  const store = tx.objectStore(PHOTO_STORE);
  store.clear();
  files.slice(0, MAX_PHOTOS).forEach((file, order) => {
    store.put({ ...file, order });
  });
  await txDone(tx);
  db.close();
}

export async function clearCustomPhotos(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(PHOTO_STORE, "readwrite");
  tx.objectStore(PHOTO_STORE).clear();
  await txDone(tx);
  db.close();
}

export async function loadWishes(): Promise<WishItem[]> {
  if (typeof indexedDB === "undefined") return [];
  const db = await openDb();
  const rows = await new Promise<WishItem[]>((resolve, reject) => {
    const tx = db.transaction(WISH_STORE, "readonly");
    const request = tx.objectStore(WISH_STORE).getAll();
    request.onsuccess = () => resolve((request.result as WishItem[]) ?? []);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return rows.sort((a, b) => a.createdAt - b.createdAt);
}

export async function saveWish(wish: WishItem): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(WISH_STORE, "readwrite");
  tx.objectStore(WISH_STORE).put(wish);
  await txDone(tx);
  db.close();
}

export function readSavedMode(): "photo" | "clean" | null {
  try {
    const value = localStorage.getItem(MODE_KEY);
    return value === "photo" || value === "clean" ? value : null;
  } catch {
    return null;
  }
}

export function writeSavedMode(mode: "photo" | "clean") {
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    // Ignore private-mode storage failures; the session still works.
  }
}

export function revokePhotoUrls(photos: PhotoItem[]) {
  photos.forEach((photo) => {
    if (photo.custom && photo.src.startsWith("blob:")) {
      URL.revokeObjectURL(photo.src);
    }
  });
}

export async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const maxEdge = 960;
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("无法处理这张照片");
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", 0.86);
  });
  if (!blob) throw new Error("无法保存这张照片");
  return blob;
}

export function defaultPhotoSet(): PhotoItem[] {
  return DEFAULT_PHOTOS.map((photo) => ({ ...photo }));
}
