import React, { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Sun, Moon } from 'lucide-react';
import { applyTheme, getActiveTheme } from '../utils/theme';

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (updateCallback: () => void) => ViewTransitionLike;
};

export const ThemeToggle: React.FC = () => {
  const [darkMode, setDarkMode] = useState<boolean>(() => getActiveTheme() === 'dark');
  const buttonRef = useRef<HTMLButtonElement>(null);

  const toggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextDark = !darkMode;
    const nextTheme = nextDark ? 'dark' : 'light';

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const doc = document as DocumentWithViewTransition;

    if (typeof doc.startViewTransition !== 'function' || prefersReducedMotion) {
      setDarkMode(nextDark);
      applyTheme(nextTheme, true);
      return;
    }

    const rect = buttonRef.current?.getBoundingClientRect();
    const x =
      e.clientX > 0
        ? e.clientX
        : rect
        ? rect.left + rect.width / 2
        : window.innerWidth / 2;
    const y =
      e.clientY > 0
        ? e.clientY
        : rect
        ? rect.top + rect.height / 2
        : 40;

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        setDarkMode(nextDark);
        applyTheme(nextTheme, true);
      });
    });

    void transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`
            ]
          },
          {
            duration: 500,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)'
          }
        );
      })
      .catch(() => {
        // Ignorar si la transición fue interrumpida por otro clic rápido
      });
  };

  return (
    <button
      ref={buttonRef}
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