/**
 * Utilidades para manejo de temas de NexaCore-ERP
 */

export const THEME = {
  LIGHT: 'light' as const,
  DARK: 'dark' as const
};

export const getStoredTheme = (): 'light' | 'dark' | null => {
  if (typeof localStorage !== 'undefined') {
    const saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') return saved;
  }
  return null;
};

export const getSystemTheme = (): 'light' | 'dark' => {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
};

export const getActiveTheme = (): 'light' | 'dark' => {
  const stored = getStoredTheme();
  if (stored) return stored;
  return getSystemTheme();
};

export const applyTheme = (theme: 'light' | 'dark', persist = false): void => {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
  if (persist && typeof localStorage !== 'undefined') {
    localStorage.setItem('theme', theme);
  }
};