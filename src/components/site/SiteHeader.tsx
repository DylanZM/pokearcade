import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FullScreenMenu from './FullScreenMenu';
import { baseUrl } from '@/lib/pokemon';

let hasAutoOpenedMenu = false;

export default function SiteHeader() {
  const base = baseUrl();
  const [menuOpen, setMenuOpen] = useState(() => !hasAutoOpenedMenu);

  useEffect(() => {
    hasAutoOpenedMenu = true;
  }, []);

  return (
    <>
      <header
        id="top"
        className={`site-bar sticky top-0 ${menuOpen ? 'site-bar--menu-open' : ''}`}
      >
        <div className="mx-auto flex h-[68px] max-w-[1240px] items-center gap-2.5 px-5 sm:px-8">
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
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
            {!menuOpen && <span className="hidden sm:inline">Menu</span>}
          </button>

          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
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

      {menuOpen && (
        <div id="fullscreen-menu">
          <FullScreenMenu onClose={() => setMenuOpen(false)} />
        </div>
      )}
    </>
  );
}
