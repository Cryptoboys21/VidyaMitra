import { useState, useEffect, useCallback } from "react";

interface QueuedScan {
  id: string;
  file: File;
  preview: string;
  queuedAt: number;
}

const DB_NAME = "drishti_offline";
const STORE_NAME = "queued_scans";
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
  });
}

export function useOfflineQueue() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [queuedScans, setQueuedScans] = useState<QueuedScan[]>([]);
  const [processingQueue, setProcessingQueue] = useState(false);
  const [queueProgress, setQueueProgress] = useState({ current: 0, total: 0 });

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    loadQueue();
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  const loadQueue = useCallback(async () => {
    try {
      const db = await openDB();
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const request = store.getAll();
      request.onsuccess = () => {
        const items = request.result || [];
        // Reconstruct preview URLs from stored blobs
        const scans: QueuedScan[] = items.map((item: any) => ({
          id: item.id,
          file: new File([item.fileData], item.fileName, { type: item.fileType }),
          preview: URL.createObjectURL(new Blob([item.fileData], { type: item.fileType })),
          queuedAt: item.queuedAt,
        }));
        setQueuedScans(scans);
      };
    } catch (err) {
      console.error("Failed to load offline queue:", err);
    }
  }, []);

  const addToQueue = useCallback(async (file: File, preview: string) => {
    const id = `q_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const arrayBuffer = await file.arrayBuffer();

    try {
      const db = await openDB();
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put({
        id,
        fileData: arrayBuffer,
        fileName: file.name,
        fileType: file.type,
        queuedAt: Date.now(),
      });

      setQueuedScans((prev) => [
        ...prev,
        { id, file, preview, queuedAt: Date.now() },
      ]);
    } catch (err) {
      console.error("Failed to queue scan:", err);
    }
  }, []);

  const removeFromQueue = useCallback(async (id: string) => {
    try {
      const db = await openDB();
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      setQueuedScans((prev) => {
        const removed = prev.find((s) => s.id === id);
        if (removed?.preview) URL.revokeObjectURL(removed.preview);
        return prev.filter((s) => s.id !== id);
      });
    } catch (err) {
      console.error("Failed to remove from queue:", err);
    }
  }, []);

  const clearQueue = useCallback(async () => {
    try {
      const db = await openDB();
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).clear();
      setQueuedScans((prev) => {
        prev.forEach((s) => { if (s.preview) URL.revokeObjectURL(s.preview); });
        return [];
      });
    } catch (err) {
      console.error("Failed to clear queue:", err);
    }
  }, []);

  return {
    isOnline,
    queuedScans,
    processingQueue,
    queueProgress,
    addToQueue,
    removeFromQueue,
    clearQueue,
    setProcessingQueue,
    setQueueProgress,
  };
}
