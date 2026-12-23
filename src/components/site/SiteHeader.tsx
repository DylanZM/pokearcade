import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GithubLogoIcon,
  LightbulbIcon,
  SquaresFourIcon,
  TrophyIcon,
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import ThemeToggle from './ThemeToggle';
import { baseUrl } from '@/lib/pokemon';

const NAV: { id: string; label: string; icon: Icon }[] = [
  { id: 'games', label: 'Games', icon: SquaresFourIcon },
  { id: 'how-it-works', label: 'How it works', icon: LightbulbIcon },
  { id: 'records', label: 'Records', icon: TrophyIcon },
];

const GITHUB_URL = 'https://github.com/DylanZM/pokearcade';

const ICON_BUTTON =
  'inline-flex size-11 items-center justify-center rounded-[0.85rem] border-2 border-line bg-surface text-ink shadow-hard-sm transition-[transform,box-shadow,background-color] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-2 hover:shadow-hard active:translate-x-0.5 active:translate-y-0.5 active:shadow-none';

export default function SiteHeader() {
  const base = baseUrl();
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const update = () => {
      let current: string | null = null;
      for (const item of NAV) {
        const section = document.getElementById(item.id);
        if (section && section.getBoundingClientRect().top <= 140) current = item.id;
      }
      setActive(current);
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b-2 border-line bg-canvas/92 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-[1240px] items-center justify-between gap-3 px-5 sm:px-8">
        <Link
          to="/"
          className="group flex shrink-0 items-center gap-2.5 no-underline"
          aria-label="PokéArcade home"
        >
          <img
            src={`${base}favicon.svg`}
            width={38}
            height={38}
            alt=""
            className="size-[38px] rounded-[11px] shadow-hard-sm transition-transform duration-150 group-hover:-translate-y-0.5"
          />
          <span className="font-pixel text-[15px] font-bold uppercase tracking-[0.08em] text-ink sm:text-base">
            Poké <span className="text-brand">Arcade</span>
          </span>
        </Link>

        <nav
          aria-label="Main"
          className="hidden items-center gap-1.5 rounded-2xl border-2 border-line-soft/70 bg-surface-2/50 p-1.5 md:flex"
        >
          {NAV.map((item) => {
            const ItemIcon = item.icon;
            const isActive = active === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={isActive ? 'location' : undefined}
                onClick={() => setActive(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 font-display text-[15px] font-bold no-underline transition-[transform,box-shadow,background-color,color,border-color] duration-150 ${
                  isActive
                    ? 'border-line bg-surface text-ink shadow-hard-sm'
                    : 'border-transparent text-ink-soft hover:border-line-soft hover:bg-surface hover:text-ink'
                }`}
              >
                <ItemIcon
                  size={16}
                  weight="bold"
                  aria-hidden="true"
                  className={isActive ? 'text-brand-strong' : 'text-ink-faint'}
                />
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Source on GitHub"
            title="Source on GitHub"
            className={ICON_BUTTON}
          >
            <GithubLogoIcon size={20} weight="bold" aria-hidden="true" />
          </a>
          <ThemeToggle />
        </div>
      </div>

      {/* Mobile section menu */}
      <nav
        aria-label="Sections"
        className="flex items-center gap-1.5 overflow-x-auto border-t-2 border-line-soft px-4 py-2 md:hidden"
      >
        {NAV.map((item) => {
          const ItemIcon = item.icon;
          const isActive = active === item.id;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-current={isActive ? 'location' : undefined}
              onClick={() => setActive(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 px-2.5 py-1.5 font-display text-sm font-bold no-underline transition-colors ${
                isActive
                  ? 'border-line bg-surface text-ink shadow-hard-sm'
                  : 'border-transparent text-ink-soft hover:bg-surface-2 hover:text-ink'
              }`}
            >
              <ItemIcon size={14} weight="bold" aria-hidden="true" />
              {item.label}
            </a>
          );
        })}
      </nav>
    </header>
  );
}
