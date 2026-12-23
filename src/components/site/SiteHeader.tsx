import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GithubLogoIcon,
  HouseIcon,
  LightbulbIcon,
  SquaresFourIcon,
  TrophyIcon,
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import ThemeToggle from './ThemeToggle';
import Tooltip from '@/components/ui/Tooltip';
import { baseUrl } from '@/lib/pokemon';

const NAV: { id: string; label: string; icon: Icon }[] = [
  { id: 'top', label: 'Home', icon: HouseIcon },
  { id: 'games', label: 'Games', icon: SquaresFourIcon },
  { id: 'how-it-works', label: 'How it works', icon: LightbulbIcon },
  { id: 'records', label: 'Records', icon: TrophyIcon },
];

const GITHUB_URL = 'https://github.com/DylanZM/pokearcade';

const ICON_BUTTON =
  'inline-flex size-11 items-center justify-center rounded-[0.85rem] border-2 border-line bg-surface text-ink shadow-hard-sm transition-[transform,box-shadow,background-color] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-2 hover:shadow-hard active:translate-x-0.5 active:translate-y-0.5 active:shadow-none';

export default function SiteHeader() {
  const base = baseUrl();
  const [active, setActive] = useState<string>('top');

  useEffect(() => {
    const update = () => {
      let current = 'top';
      for (const item of NAV) {
        if (item.id === 'top') continue;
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
    <header
      id="top"
      className="sticky top-0 z-40 border-b-2 border-line bg-canvas/92 backdrop-blur-md"
    >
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

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => {
            const ItemIcon = item.icon;
            const isActive = active === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={isActive ? 'location' : undefined}
                onClick={() => setActive(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-display text-[15px] font-bold no-underline transition-colors duration-150 ${
                  isActive ? 'text-ink' : 'text-ink-soft hover:text-ink'
                }`}
              >
                <ItemIcon
                  size={16}
                  weight="bold"
                  aria-hidden="true"
                  className={`transition-colors duration-150 ${
                    isActive ? 'text-brand-strong' : 'text-ink-faint group-hover:text-ink'
                  }`}
                />
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <Tooltip content="GitHub">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              className={ICON_BUTTON}
            >
              <GithubLogoIcon size={20} weight="bold" aria-hidden="true" />
            </a>
          </Tooltip>
        </div>
      </div>

      {/* Mobile section menu */}
      <nav
        aria-label="Sections"
        className="flex items-center gap-4 overflow-x-auto border-t-2 border-line-soft px-5 py-2 md:hidden"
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
              className={`inline-flex shrink-0 items-center gap-1.5 font-display text-sm font-bold no-underline transition-colors ${
                isActive ? 'text-ink' : 'text-ink-soft hover:text-ink'
              }`}
            >
              <ItemIcon
                size={14}
                weight="bold"
                aria-hidden="true"
                className={isActive ? 'text-brand-strong' : 'text-ink-faint'}
              />
              {item.label}
            </a>
          );
        })}
      </nav>
    </header>
  );
}
