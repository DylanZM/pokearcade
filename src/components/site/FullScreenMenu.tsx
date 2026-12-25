import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRightIcon,
  GithubLogoIcon,
  HouseIcon,
  SquaresFourIcon,
  TrophyIcon,
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import ThemeToggle from './ThemeToggle';
import Tooltip from '@/components/ui/Tooltip';
import { usePageTransition } from '@/app/pageTransition';

const GITHUB_URL = 'https://github.com/DylanZM/pokearcade';

interface MenuItem {
  label: string;
  to: string;
  icon: Icon;
  accent: string;
  accentInk: string;
  match: (pathname: string) => boolean;
}

const ITEMS: MenuItem[] = [
  {
    label: 'Home',
    to: '/',
    icon: HouseIcon,
    accent: '#f5c542',
    accentInk: '#221900',
    match: (pathname) => pathname === '/',
  },
  {
    label: 'Games',
    to: '/games',
    icon: SquaresFourIcon,
    accent: '#d92d2d',
    accentInk: '#fff8f0',
    match: (pathname) => pathname === '/games' || pathname.startsWith('/games/'),
  },
  {
    label: 'Leaderboard',
    to: '/leaderboard',
    icon: TrophyIcon,
    accent: '#5b8def',
    accentInk: '#081736',
    match: (pathname) => pathname === '/leaderboard',
  },
];

interface FullScreenMenuProps {
  onClose: () => void;
  closing?: boolean;
}

export default function FullScreenMenu({ onClose, closing = false }: FullScreenMenuProps) {
  const { pathname } = useLocation();
  const { go } = usePageTransition();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [launchingTo, setLaunchingTo] = useState<string | null>(null);

  const handleNavigate = (event: MouseEvent<HTMLAnchorElement>, to: string) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    if (launchingTo !== null) return;
    setLaunchingTo(to);
    onClose();
    go(to);
  };

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      if (closing) return;
      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, closing]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Main menu"
      tabIndex={-1}
      className={`menu-overlay ${closing ? 'is-closing' : ''}`}
      aria-hidden={closing || undefined}
    >
      <div className="menu-board">
        <nav aria-label="Main" className="menu-stack">
          {ITEMS.map((item, index) => {
            const ItemIcon = item.icon;
            const isActive = item.match(pathname);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={(event) => handleNavigate(event, item.to)}
                aria-current={isActive ? 'page' : undefined}
                aria-busy={launchingTo === item.to || undefined}
                className={`menu-band group ${launchingTo === item.to ? 'is-launching' : ''}`}
                style={
                  {
                    '--menu-accent': item.accent,
                    '--menu-accent-ink': item.accentInk,
                    '--menu-delay': `${index * 95 + 90}ms`,
                    '--menu-out-delay': `${(ITEMS.length - 1 - index) * 45}ms`,
                  } as CSSProperties
                }
              >
                <span className="menu-band__inner">
                  <span className="menu-band__num">0{index + 1}</span>
                  <span className="menu-band__icon" aria-hidden="true">
                    <ItemIcon size={30} weight="bold" />
                  </span>
                  <span className="menu-band__label">{item.label}</span>
                  {isActive && <span className="menu-band__tag">Current</span>}
                  <span className="menu-band__arrow" aria-hidden="true">
                    <ArrowRightIcon size={20} weight="bold" />
                  </span>
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="menu-foot">
        <span className="pixel-label text-ink-faint">Fan-made arcade</span>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Tooltip content="GitHub" side="top" align="end">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              className="inline-flex size-11 items-center justify-center rounded-[0.85rem] border-2 border-line bg-surface text-ink shadow-hard-sm transition-[transform,box-shadow,background-color] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-2 hover:shadow-hard active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              <GithubLogoIcon size={20} weight="bold" aria-hidden="true" />
            </a>
          </Tooltip>
        </div>
      </div>
    </div>
  );
}
