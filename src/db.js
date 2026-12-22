import { useState, useEffect, useCallback } from 'react';

const DB_NAME = 'monthly_payables_db';
const DB_VERSION = 1;
const STORE_NAME = 'payables';
const STATE_KEY = 'all_payables';

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const database = event.target.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readPayablesFromIDB() {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(STATE_KEY);

    req.onsuccess = () => {
      const val = req.result;
      resolve(Array.isArray(val) ? val : []);
    };
    req.onerror = () => reject(req.error);
  });
}

async function writePayablesToIDB(items) {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(items, STATE_KEY);

    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export function usePayables() {
  const [payables, setPayablesState] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const items = await readPayablesFromIDB();
        if (active) setPayablesState(items);
      } catch {
        try {
          const raw = localStorage.getItem(STATE_KEY);
          const parsed = raw ? JSON.parse(raw) : [];
          if (active && Array.isArray(parsed)) setPayablesState(parsed);
        } catch {
          if (active) setPayablesState([]);
        }
      } finally {
        if (active) setIsLoaded(true);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const setPayables = useCallback((updater) => {
    setPayablesState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      const safeNext = Array.isArray(next) ? next : [];

      writePayablesToIDB(safeNext).catch(() => {
        try {
          localStorage.setItem(STATE_KEY, JSON.stringify(safeNext));
        } catch {
          // Ignore storage quota errors
        }
      });

      return safeNext;
    });
  }, []);

  return [payables, setPayables, isLoaded];
}

export const db = {
  getAll: readPayablesFromIDB,
  saveAll: writePayablesToIDB,
  store: (key, value) => (key === 'payables' ? writePayablesToIDB(value) : Promise.resolve()),
  get: (key) => (key === 'payables' ? readPayablesFromIDB() : Promise.resolve([])),
};

export async function convertBlobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(blob);
  });
}

export function convertBase64ToBlob(base64) {
  return fetch(base64).then((response) => response.blob());
}