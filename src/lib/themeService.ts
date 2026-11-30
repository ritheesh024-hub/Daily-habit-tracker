import { ThemeMode } from '../types';

const THEME_PREFIX = 'dh_cache_theme_';
const GLOBAL_THEME_KEY = 'dh_theme_pref';

/**
 * Returns whether the system/device prefers dark mode.
 */
export function getSystemPrefersDark(): boolean {
  return false;
}

export function getEffectiveTheme(_mode: ThemeMode): 'light' {
  return 'light';
}

export function getCachedTheme(_userId?: string): ThemeMode {
  return 'light';
}

export function setCachedTheme(_mode: ThemeMode, _userId?: string): void {
  // Light theme only
}

export function applyTheme(_mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.remove('dark');
  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute('content', '#f8fafc');
  }
}

/**
 * Listens for system dark mode changes and triggers a callback if mode is 'system'.
 */
export function listenToSystemThemeChange(callback: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return () => {};
  }

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const listener = () => {
    callback();
  };

  if (mediaQuery.addEventListener) {
    mediaQuery.addEventListener('change', listener);
    return () => mediaQuery.removeEventListener('change', listener);
  } else if ('addListener' in mediaQuery) {
    // Fallback for older browsers
    (mediaQuery as any).addListener(listener);
    return () => (mediaQuery as any).removeListener(listener);
  }

  return () => {};
}
