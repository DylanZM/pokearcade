import { Link, useLocation } from 'react-router-dom';
import {
  GithubLogoIcon,
  HouseIcon,
  SquaresFourIcon,
  TrophyIcon,
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import ThemeToggle from './ThemeToggle';
import Tooltip from '@/components/ui/Tooltip';
import { baseUrl } from '@/lib/pokemon';

type NavId = 'home' | 'games' | 'leaderboard';

interface NavItem {
  id: NavId;
  label: string;
  to: string;
  icon: Icon;
}

const NAV: NavItem[] = [
  { id: 'home', label: 'Home', to: '/', icon: HouseIcon },
  { id: 'games', label: 'Games', to: '/games', icon: SquaresFourIcon },
  { id: 'leaderboard', label: 'Leaderboard', to: '/leaderboard', icon: TrophyIcon },
];

const GITHUB_URL = 'https://github.com/DylanZM/pokearcade';

const ICON_BUTTON =
  'inline-flex size-11 items-center justify-center rounded-[0.85rem] border-2 border-line bg-surface text-ink shadow-hard-sm transition-[transform,box-shadow,background-color] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-2 hover:shadow-hard active:translate-x-0.5 active:translate-y-0.5 active:shadow-none';

export default function SiteHeader() {
  const base = baseUrl();
  const { pathname } = useLocation();

  const activeId: NavId =
    pathname === '/games' || pathname.startsWith('/games/')
      ? 'games'
      : pathname === '/leaderboard'
        ? 'leaderboard'
        : 'home';

  return (
    <header
      id="top"
      className="sticky top-0 z-40 bg-canvas/75 backdrop-blur-lg backdrop-saturate-150"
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
            const isActive = activeId === item.id;
            return (
              <Link
                key={item.id}
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                className={`group inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-display text-[15px] font-bold no-underline transition-colors duration-150 ${
                  isActive
                    ? 'bg-surface-2/80 text-ink'
                    : 'text-ink-soft hover:bg-surface-2/50 hover:text-ink'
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
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <Tooltip content="GitHub" align="end">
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
        className="flex items-center gap-1.5 overflow-x-auto border-t-2 border-line-soft px-3 py-2 md:hidden"
      >
        {NAV.map((item) => {
          const ItemIcon = item.icon;
          const isActive = activeId === item.id;
          return (
            <Link
              key={item.id}
              to={item.to}
              aria-current={isActive ? 'page' : undefined}
              className={`group inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 font-display text-[13px] font-bold no-underline transition-colors ${
                isActive ? 'bg-surface-2/80 text-ink' : 'text-ink-soft hover:text-ink'
              }`}
            >
              <ItemIcon
                size={13}
                weight="bold"
                aria-hidden="true"
                className={`transition-colors duration-150 ${
                  isActive ? 'text-brand-strong' : 'text-ink-faint group-hover:text-ink'
                }`}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
