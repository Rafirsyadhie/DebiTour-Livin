import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { defaultRules } from '../data/defaultRules.js';
import { defaultDetectionSettings } from '../data/defaultDetectionSettings.js';
import { DEFAULT_APP_SETTINGS, KEYS, buildSampleHistory, clearAllLocalData } from '../utils/storage.js';

const AppDataContext = createContext(null);

function nextRuleId(rules) {
  const max = rules.reduce((m, r) => {
    const n = Number(String(r.id).match(/(\d+)$/)?.[1] || 0);
    return Math.max(m, n);
  }, 0);
  return `RULE-${String(max + 1).padStart(3, '0')}`;
}

const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export function AppDataProvider({ children }) {
  const [rules, setRules, rulesError] = useLocalStorage(KEYS.rules, defaultRules);
  const [detection, setDetection, detectionError] = useLocalStorage(KEYS.detection, defaultDetectionSettings);
  const [history, setHistory, historyError] = useLocalStorage(KEYS.history, buildSampleHistory);
  const [storedApp, setApp] = useLocalStorage(KEYS.app, DEFAULT_APP_SETTINGS);
  const app = useMemo(() => ({ ...DEFAULT_APP_SETTINGS, ...storedApp }), [storedApp]);

  // When the browser storage is full, drop the oldest history entries first.
  useEffect(() => {
    if (historyError === 'quota' && history.length > 1) {
      setHistory((h) => h.slice(0, Math.max(1, Math.floor(h.length * 0.75))));
    }
  }, [historyError, history.length, setHistory]);

  // ----- Rules -----
  const addRule = useCallback(
    (data) => {
      const created = { ...data, id: nextRuleId(rules), builtIn: false, updatedAt: new Date().toISOString() };
      setRules((list) => [...list, created]);
      return created;
    },
    [rules, setRules],
  );
  const updateRule = useCallback(
    (id, patch) =>
      setRules((list) => list.map((r) => (r.id === id ? { ...r, ...patch, id, updatedAt: new Date().toISOString() } : r))),
    [setRules],
  );
  const deleteRule = useCallback((id) => setRules((list) => list.filter((r) => r.id !== id)), [setRules]);
  const resetRules = useCallback(() => setRules(defaultRules()), [setRules]);

  // ----- Detection settings -----
  const saveDictionaryEntry = useCallback(
    (dictKey, entry) =>
      setDetection((d) => {
        const list = d[dictKey] || [];
        const exists = entry.id && list.some((e) => e.id === entry.id);
        const next = exists
          ? list.map((e) => (e.id === entry.id ? { ...e, ...entry } : e))
          : [{ ...entry, id: newId(dictKey.slice(0, 2)) }, ...list];
        return { ...d, [dictKey]: next };
      }),
    [setDetection],
  );
  const deleteDictionaryEntry = useCallback(
    (dictKey, id) => setDetection((d) => ({ ...d, [dictKey]: (d[dictKey] || []).filter((e) => e.id !== id) })),
    [setDetection],
  );
  const updateParameters = useCallback(
    (patch) => setDetection((d) => ({ ...d, parameters: { ...d.parameters, ...patch } })),
    [setDetection],
  );
  const resetDetection = useCallback(() => setDetection(defaultDetectionSettings()), [setDetection]);

  // ----- History -----
  const addHistory = useCallback(
    (entry) => setHistory((h) => [entry, ...h.filter((e) => e.id !== entry.id)].slice(0, app.historyLimit)),
    [setHistory, app.historyLimit],
  );
  const deleteHistory = useCallback((id) => setHistory((h) => h.filter((e) => e.id !== id)), [setHistory]);
  const clearHistory = useCallback(() => setHistory([]), [setHistory]);
  const clearSampleHistory = useCallback(() => setHistory((h) => h.filter((e) => !e.sample)), [setHistory]);
  // Keeps the preview and findings but removes the full text of every stored check.
  const stripHistoryText = useCallback(() => setHistory((h) => h.map((e) => (e.text ? { ...e, text: null } : e))), [setHistory]);

  // ----- App -----
  const updateApp = useCallback(
    (patch) => {
      setApp((a) => ({ ...DEFAULT_APP_SETTINGS, ...a, ...patch }));
      if (patch.historyLimit) setHistory((h) => (h.length > patch.historyLimit ? h.slice(0, patch.historyLimit) : h));
    },
    [setApp, setHistory],
  );

  const importConfiguration = useCallback(
    ({ rules: r, detection: d, app: a }) => {
      setRules(r);
      setDetection(d);
      if (a) setApp((prev) => ({ ...DEFAULT_APP_SETTINGS, ...prev, ...a }));
    },
    [setRules, setDetection, setApp],
  );

  const clearLocalData = useCallback(() => {
    clearAllLocalData();
    setRules(defaultRules());
    setDetection(defaultDetectionSettings());
    setHistory([]);
    setApp(DEFAULT_APP_SETTINGS);
  }, [setRules, setDetection, setHistory, setApp]);

  const value = useMemo(
    () => ({
      rules,
      detection,
      history,
      app,
      storageError: rulesError || detectionError || historyError,
      addRule,
      updateRule,
      deleteRule,
      resetRules,
      saveDictionaryEntry,
      deleteDictionaryEntry,
      updateParameters,
      resetDetection,
      addHistory,
      deleteHistory,
      clearHistory,
      clearSampleHistory,
      stripHistoryText,
      updateApp,
      importConfiguration,
      clearLocalData,
    }),
    [
      rules, detection, history, app, rulesError, detectionError, historyError,
      addRule, updateRule, deleteRule, resetRules, saveDictionaryEntry, deleteDictionaryEntry, updateParameters,
      resetDetection, addHistory, deleteHistory, clearHistory, clearSampleHistory, stripHistoryText, updateApp, importConfiguration,
      clearLocalData,
    ],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
}
