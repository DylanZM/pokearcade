import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRightIcon,
  HouseIcon,
  SquaresFourIcon,
  TrophyIcon,
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import ThemeToggle from './ThemeToggle';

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
}

export default function FullScreenMenu({ onClose }: FullScreenMenuProps) {
  const { pathname } = useLocation();
  const dialogRef = useRef<HTMLDivElement>(null);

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
  }, [onClose]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Main menu"
      tabIndex={-1}
      className="menu-overlay"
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
                onClick={onClose}
                aria-current={isActive ? 'page' : undefined}
                className="menu-band group"
                style={
                  {
                    '--menu-accent': item.accent,
                    '--menu-accent-ink': item.accentInk,
                    '--menu-delay': `${index * 95 + 90}ms`,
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
        <span className="pixel-label text-ink-faint">Theme</span>
        <ThemeToggle />
      </div>
    </div>
  );
}
