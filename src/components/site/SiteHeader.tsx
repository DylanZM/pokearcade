import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GithubLogoIcon } from '@phosphor-icons/react';
import FullScreenMenu from './FullScreenMenu';
import ThemeToggle from './ThemeToggle';
import Tooltip from '@/components/ui/Tooltip';
import { baseUrl } from '@/lib/pokemon';
import { useLaunchNavigation } from '@/app/useLaunchNavigation';

const GITHUB_URL = 'https://github.com/DylanZM/pokearcade';

type MenuState = 'open' | 'closing' | 'closed';

export default function SiteHeader() {
  const base = baseUrl();
  const { launch } = useLaunchNavigation();
  const [menuState, setMenuState] = useState<MenuState>('closed');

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

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Tooltip content="GitHub" side="bottom" align="end">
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
          </div>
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
