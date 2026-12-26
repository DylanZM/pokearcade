import { useEffect, useState } from 'react';
import { MoonIcon, SunIcon } from '@phosphor-icons/react';
import Tooltip from '@/components/ui/Tooltip';

const THEME_KEY = 'pokearcade:v1:theme';
type Theme = 'light' | 'dark';

export default function ThemeToggle({
  className = '',
  side = 'bottom',
}: {
  className?: string;
  side?: 'top' | 'bottom';
}) {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  }, []);

  const toggle = () => {
    const next: Theme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', next === 'dark');
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // The theme still switches for this page view when storage is unavailable.
    }
    setTheme(next);
  };

  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <Tooltip content={label} side={side} align="end">
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        className={`border-line bg-surface text-ink shadow-hard-sm hover:bg-surface-2 hover:shadow-hard relative inline-flex size-11 items-center justify-center rounded-[0.85rem] border-2 transition-[transform,box-shadow,background-color] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${className}`}
      >
        <SunIcon
          size={19}
          weight="bold"
          aria-hidden="true"
          className="absolute scale-50 rotate-90 opacity-0 transition-[transform,opacity] duration-300 dark:scale-100 dark:rotate-0 dark:opacity-100"
        />
        <MoonIcon
          size={19}
          weight="bold"
          aria-hidden="true"
          className="absolute scale-100 rotate-0 opacity-100 transition-[transform,opacity] duration-300 dark:scale-50 dark:-rotate-90 dark:opacity-0"
        />
      </button>
    </Tooltip>
  );
}
