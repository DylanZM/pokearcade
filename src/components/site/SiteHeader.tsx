import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FullScreenMenu from './FullScreenMenu';
import { baseUrl } from '@/lib/pokemon';
import { useLaunchNavigation } from '@/app/useLaunchNavigation';

let hasAutoOpenedMenu = false;
type MenuState = 'open' | 'closing' | 'closed';

export default function SiteHeader({ autoOpen = true }: { autoOpen?: boolean }) {
  const base = baseUrl();
  const { launch } = useLaunchNavigation();
  const [menuState, setMenuState] = useState<MenuState>(() =>
    autoOpen && !hasAutoOpenedMenu ? 'open' : 'closed',
  );

  useEffect(() => {
    hasAutoOpenedMenu = true;
  }, []);

  const menuOpen = menuState === 'open';
  const menuMounted = menuState !== 'closed';

  useEffect(() => {
    if (menuState !== 'closing') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setMenuState('closed'), reduced ? 0 : 430);
    return () => window.clearTimeout(timer);
  }, [menuState]);

  const closeMenu = () => setMenuState((state) => (state === 'open' ? 'closing' : state));
  const toggleMenu = () =>
    setMenuState((state) => (state === 'open' ? 'closing' : 'open'));

  return (
    <>
      <header
        id="top"
        className={`site-bar sticky top-0 ${menuMounted ? 'site-bar--menu-open' : ''}`}
      >
        <div className="mx-auto flex h-[68px] max-w-[1280px] items-center gap-5 px-3 sm:gap-8 sm:px-5">
          <button
            type="button"
            onClick={toggleMenu}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            aria-controls="fullscreen-menu"
            className={`btn btn-sm menu-trigger ${menuOpen ? 'is-open' : ''}`}
          >
            <span className={`menu-morph ${menuOpen ? 'is-open' : ''}`} aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>

          <Link
            to="/"
            onClick={(event) => {
              closeMenu();
              launch(event, '/', 'header-home');
            }}
            className="group flex min-w-0 shrink-0 items-center gap-2.5 no-underline"
            aria-label="PokéArcade home"
          >
            <img
              src={`${base}favicon.svg`}
              width={38}
              height={38}
              alt=""
              className="size-[38px] shrink-0 rounded-[11px] shadow-hard-sm transition-transform duration-150 group-hover:-translate-y-0.5"
            />
            <span className="font-pixel text-[15px] font-bold uppercase tracking-[0.08em] text-ink sm:text-base">
              Poké <span className="text-brand">Arcade</span>
            </span>
          </Link>
        </div>
      </header>

      {menuMounted && (
        <div id="fullscreen-menu">
          <FullScreenMenu onClose={closeMenu} closing={menuState === 'closing'} />
        </div>
      )}
    </>
  );
}
