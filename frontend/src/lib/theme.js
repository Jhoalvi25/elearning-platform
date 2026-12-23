import { useSyncExternalStore } from 'react';

/**
 * Tema claro / oscuro / del sistema.
 * La preferencia se guarda en localStorage y se aplica como clase "dark" en <html>.
 * index.html aplica la misma lógica antes de cargar React (sin parpadeo).
 */
const KEY = 'aula_theme';
const media = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set();

const read = () => {
  const value = localStorage.getItem(KEY);
  return value === 'light' || value === 'dark' ? value : 'system';
};

let preference = read();
const resolve = () => (preference === 'system' ? (media.matches ? 'dark' : 'light') : preference);
let snapshot = { preference, resolved: resolve() };

const apply = () => {
  snapshot = { preference, resolved: resolve() };
  document.documentElement.classList.toggle('dark', snapshot.resolved === 'dark');
  listeners.forEach((fn) => fn());
};

media.addEventListener('change', () => preference === 'system' && apply());
// Sincroniza otras pestañas abiertas
window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    preference = read();
    apply();
  }
});

export const setTheme = (value) => {
  preference = value;
  if (value === 'system') localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, value);
  apply();
};

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** { preference: 'light' | 'dark' | 'system', resolved: 'light' | 'dark' } */
export const useTheme = () => useSyncExternalStore(subscribe, () => snapshot);
