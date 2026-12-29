import { useCallback, useSyncExternalStore } from 'react';
import {
  VALID_QUOTE_IDS,
  VALID_VERSIONS,
  parseSavedKey,
  savedKeyOf,
} from '../lib/quotes.js';

const SAVED_STORAGE_KEY = 'vibeit_saved_quotes';
const READ_STORAGE_KEY = 'vibeit_read_quotes';
const SERVER_SNAPSHOT = Object.freeze({ savedKeys: [], readIds: [] });

const listeners = new Set();
let cachedSnapshot = null;

function readStoredList(storageKey, isValid) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set();
    const result = [];
    for (const item of parsed) {
      if (typeof item === 'string' && isValid(item) && !seen.has(item)) {
        seen.add(item);
        result.push(item);
      }
    }
    return result;
  } catch {
    return [];
  }
}

function writeStoredList(storageKey, list) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(list));
  } catch {
    // Storage may be unavailable.
  }
}

function loadSnapshotFromStorage() {
  return {
    savedKeys: readStoredList(SAVED_STORAGE_KEY, (value) => Boolean(parseSavedKey(value))),
    readIds: readStoredList(READ_STORAGE_KEY, (value) => VALID_QUOTE_IDS.has(value)),
  };
}

function getSnapshot() {
  if (typeof window === 'undefined') return SERVER_SNAPSHOT;
  if (cachedSnapshot === null) {
    cachedSnapshot = loadSnapshotFromStorage();
  }
  return cachedSnapshot;
}

function getServerSnapshot() {
  return SERVER_SNAPSHOT;
}

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

function listsEqual(a, b) {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function handleStorage(event) {
  if (
    event.key !== null &&
    event.key !== SAVED_STORAGE_KEY &&
    event.key !== READ_STORAGE_KEY
  ) {
    return;
  }
  const current = getSnapshot();
  const next = loadSnapshotFromStorage();
  if (
    listsEqual(current.savedKeys, next.savedKeys) &&
    listsEqual(current.readIds, next.readIds)
  ) {
    return;
  }
  cachedSnapshot = next;
  notify();
}

function subscribe(listener) {
  if (listeners.size === 0 && typeof window !== 'undefined') {
    window.addEventListener('storage', handleStorage);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== 'undefined') {
      window.removeEventListener('storage', handleStorage);
    }
  };
}

export function toggleSaved(quoteId, version) {
  if (!VALID_QUOTE_IDS.has(quoteId) || !VALID_VERSIONS.includes(version)) {
    return;
  }
  const key = savedKeyOf(quoteId, version);
  const current = getSnapshot();
  const nextSaved = current.savedKeys.includes(key)
    ? current.savedKeys.filter((item) => item !== key)
    : [...current.savedKeys, key];

  writeStoredList(SAVED_STORAGE_KEY, nextSaved);
  cachedSnapshot = { ...current, savedKeys: nextSaved };
  notify();
}

export function markRead(quoteId) {
  if (!VALID_QUOTE_IDS.has(quoteId)) {
    return;
  }
  const current = getSnapshot();
  if (current.readIds.includes(quoteId)) {
    return;
  }
  const nextRead = [...current.readIds, quoteId];
  writeStoredList(READ_STORAGE_KEY, nextRead);
  cachedSnapshot = { ...current, readIds: nextRead };
  notify();
}

export function useQuoteState() {
  const { savedKeys, readIds } = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const isSaved = useCallback(
    (quoteId, version) => savedKeys.includes(savedKeyOf(quoteId, version)),
    [savedKeys]
  );

  const isRead = useCallback(
    (quoteId) => readIds.includes(quoteId),
    [readIds]
  );

  const isAuthorComplete = useCallback(
    (author) =>
      Boolean(author?.quotes?.length) &&
      author.quotes.every((quote) => readIds.includes(quote.id)),
    [readIds]
  );

  return {
    savedKeys,
    savedCount: savedKeys.length,
    readIds,
    readCount: readIds.length,
    isSaved,
    isRead,
    toggleSaved,
    markRead,
    isAuthorComplete,
  };
}
