import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRightIcon,
  HouseIcon,
  SignInIcon,
  SignOutIcon,
  SquaresFourIcon,
  TrophyIcon,
  UserCircleIcon,
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import { usePageTransition } from '@/app/pageTransition';
import { authClient } from '@/lib/auth-client';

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
  const navigate = useNavigate();
  const { go } = usePageTransition();
  const { data: session } = authClient.useSession();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [launchingTo, setLaunchingTo] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const accountItem: MenuItem = session?.user
    ? {
        label: 'Account',
        to: '/account',
        icon: UserCircleIcon,
        accent: '#34d399',
        accentInk: '#05271c',
        match: (path) => path === '/account',
      }
    : {
        label: 'Sign in',
        to: '/login',
        icon: SignInIcon,
        accent: '#f5c542',
        accentInk: '#221900',
        match: (path) => path === '/login',
      };
  const items = [...ITEMS, accountItem];
  const signedIn = Boolean(session?.user);
  const totalBands = items.length + (signedIn ? 1 : 0);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    onClose();
    try {
      await authClient.signOut();
    } finally {
      setSigningOut(false);
      if (pathname === '/account') navigate('/');
    }
  };

  const handleNavigate = (event: MouseEvent<HTMLAnchorElement>, to: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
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
          {items.map((item, index) => {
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
                    '--menu-out-delay': `${(totalBands - 1 - index) * 45}ms`,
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
          {signedIn && (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              aria-busy={signingOut || undefined}
              className={`menu-band menu-band--action group ${signingOut ? 'is-launching' : ''}`}
              style={
                {
                  '--menu-accent': '#ef4444',
                  '--menu-accent-ink': '#fff8f0',
                  '--menu-delay': `${items.length * 95 + 90}ms`,
                  '--menu-out-delay': '0ms',
                } as CSSProperties
              }
            >
              <span className="menu-band__inner">
                <span className="menu-band__num">0{items.length + 1}</span>
                <span className="menu-band__icon" aria-hidden="true">
                  <SignOutIcon size={30} weight="bold" />
                </span>
                <span className="menu-band__label">{signingOut ? 'Signing out…' : 'Sign out'}</span>
                <span className="menu-band__arrow" aria-hidden="true">
                  <ArrowRightIcon size={20} weight="bold" />
                </span>
              </span>
            </button>
          )}
        </nav>
      </div>
    </div>
  );
}
