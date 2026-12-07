import { useCallback, useEffect, useRef, useState } from 'react';

function read(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw !== null) return JSON.parse(raw);
  } catch {
    // Corrupt or unreadable value: fall back to defaults below.
  }
  return typeof fallback === 'function' ? fallback() : fallback;
}

/**
 * useState that persists to LocalStorage and stays in sync across tabs.
 * Returns [value, setValue, error] where error is set when a write fails
 * (for example when the browser storage quota is full).
 */
export function useLocalStorage(key, fallback) {
  const [value, setValue] = useState(() => read(key, fallback));
  const [error, setError] = useState(null);
  const skipWrite = useRef(false);

  useEffect(() => {
    if (skipWrite.current) {
      skipWrite.current = false;
      return;
    }
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      setError(null);
    } catch (e) {
      setError(e?.name === 'QuotaExceededError' ? 'quota' : 'write');
    }
  }, [key, value]);

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== key || event.storageArea !== window.localStorage) return;
      skipWrite.current = true;
      setValue(event.newValue === null ? read(key, fallback) : JSON.parse(event.newValue));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
    // fallback is intentionally not a dependency: it only seeds empty storage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = useCallback((next) => setValue(next), []);
  return [value, update, error];
}
