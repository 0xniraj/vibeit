import { useSyncExternalStore } from 'react';

const listeners = new Set();

function subscribe(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function getServerSnapshot() {
  return 'light';
}

function applyTheme(next) {
  const isDark = next === 'dark';
  document.documentElement.dataset.theme = next;
  document.documentElement.classList.toggle('dark', isDark);
  try {
    localStorage.setItem('theme', next);
  } catch {
    // Storage may be unavailable.
  }
  for (const listener of listeners) {
    listener();
  }
}

function toggleTheme() {
  applyTheme(getSnapshot() === 'dark' ? 'light' : 'dark');
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { theme, isDark: theme === 'dark', toggleTheme };
}
