"use client";
// Mode démo : les photos et vidéos déposées restent dans le navigateur (IndexedDB),
// car elles sont trop lourdes pour le localStorage. Avec Supabase, elles vont dans le stockage.
import { useEffect, useState } from "react";

const DB = "hapicy-media";
const STORE = "files";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveLocalMedia(file: Blob): Promise<string> {
  const id = crypto.randomUUID();
  const db = await open();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(file, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return `idb:${id}`;
}

async function readLocalMedia(id: string): Promise<Blob | null> {
  const db = await open();
  return new Promise((resolve) => {
    const req = db.transaction(STORE).objectStore(STORE).get(id);
    req.onsuccess = () => resolve((req.result as Blob) ?? null);
    req.onerror = () => resolve(null);
  });
}

/** Transforme "idb:…" en adresse lisible par <img>/<video>. Les autres adresses passent telles quelles. */
export function useMediaUrl(src: string | null | undefined) {
  const [local, setLocal] = useState<{ src: string; url: string | null } | null>(null);
  const isLocal = !!src && src.startsWith("idb:");
  useEffect(() => {
    if (!src || !isLocal) return;
    let url: string | null = null;
    let alive = true;
    readLocalMedia(src.slice(4)).then((blob) => {
      if (!alive) return;
      url = blob ? URL.createObjectURL(blob) : null;
      setLocal({ src, url });
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [src, isLocal]);
  if (!src) return null;
  if (!isLocal) return src;
  return local?.src === src ? local.url : null;
}

export const MAX_VIDEO_MB = 50;
export const MAX_VIDEO_SECONDS = 60;

/** Durée d'une vidéo choisie, pour refuser celles qui sont trop longues. */
export function videoDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => {
      URL.revokeObjectURL(v.src);
      resolve(v.duration || 0);
    };
    v.onerror = () => resolve(0);
    v.src = URL.createObjectURL(file);
  });
}
