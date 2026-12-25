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
    const next: Theme = document.documentElement.classList.contains('dark')
      ? 'light'
      : 'dark';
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
        className={`inline-flex size-11 items-center justify-center rounded-[0.85rem] border-2 border-line bg-surface text-ink shadow-hard-sm transition-[transform,box-shadow,background-color] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-2 hover:shadow-hard active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${className}`}
      >
        <SunIcon size={19} weight="bold" className="hidden dark:block" aria-hidden="true" />
        <MoonIcon size={19} weight="bold" className="block dark:hidden" aria-hidden="true" />
      </button>
    </Tooltip>
  );
}
