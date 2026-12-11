import React, { useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import { applyTheme, getActiveTheme } from '../utils/theme';

export const ThemeToggle: React.FC = () => {
  const [darkMode, setDarkMode] = useState<boolean>(() => getActiveTheme() === 'dark');

  const toggleTheme = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    applyTheme(nextDark ? 'dark' : 'light', true);
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="w-10 h-10 rounded-xl border border-[var(--erp-border-strong)] bg-[var(--erp-bg-surface-alt)] hover:bg-[var(--erp-bg-hover)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
      aria-label="Cambiar tema"
      title={darkMode ? 'Cambiar a modo claro (Crema y Verde Abeto)' : 'Cambiar a modo oscuro'}
    >
      {darkMode ? (
        <Sun size={18} className="text-[var(--erp-tomato-500)]" />
      ) : (
        <Moon size={18} className="text-[var(--erp-fir-800)]" />
      )}
    </button>
  );
};