import { Link, useLocation } from 'react-router-dom';
import { ArrowLeftIcon, GithubLogoIcon } from '@phosphor-icons/react';
import ThemeToggle from './ThemeToggle';
import Tooltip from '@/components/ui/Tooltip';
import { baseUrl } from '@/lib/pokemon';
import { GAMES } from '@/app/games';

const GITHUB_URL = 'https://github.com/DylanZM/pokearcade';

/**
 * Slim cabinet bar shown above every game. It mirrors the site header rhythm,
 * adds a breadcrumb for the current cabinet and tints the bottom rule with that
 * game's accent colour so each section feels like its own room.
 */
export default function GameTopBar() {
  const base = baseUrl();
  const { pathname } = useLocation();
  const game = GAMES.find((entry) => pathname === `/games/${entry.slug}`);
  const GameIcon = game?.icon;

  return (
    <header className="relative sticky top-0 z-40 border-b-2 border-line bg-canvas">
      <div className="mx-auto flex h-[68px] max-w-[1240px] items-center justify-between gap-3 px-4 sm:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Link
            to="/games"
            aria-label="Back to games"
            className="btn btn-sm shrink-0 bg-surface"
          >
            <ArrowLeftIcon size={16} weight="bold" aria-hidden="true" />
            <span className="sm:hidden">Games</span>
            <span className="hidden sm:inline">Back to games</span>
          </Link>

          {game && GameIcon && (
            <div className="hidden min-w-0 items-center gap-2.5 md:flex">
              <span className="h-6 w-0.5 shrink-0 rounded-full bg-line-soft" aria-hidden="true" />
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-xl border-2 border-line shadow-hard-sm ${game.accent}`}
                aria-hidden="true"
              >
                <GameIcon size={16} weight="bold" />
              </span>
              <span className="min-w-0">
                <span className="pixel-label block text-[0.6rem] leading-none text-ink-faint">
                  Cabinet {game.number}
                </span>
                <span className="mt-0.5 block truncate font-display text-sm font-extrabold leading-tight text-ink">
                  {game.title}
                </span>
              </span>
            </div>
          )}
        </div>

        <Link
          to="/"
          className="group flex shrink-0 items-center gap-2 text-ink no-underline"
          aria-label="PokéArcade home"
        >
          <img
            src={`${base}favicon.svg`}
            width={32}
            height={32}
            alt=""
            className="size-8 rounded-[10px] shadow-hard-sm transition-transform duration-150 group-hover:-translate-y-0.5"
          />
          <span className="hidden font-pixel text-sm font-bold uppercase tracking-[0.08em] min-[440px]:inline">
            Poké <span className="text-brand">Arcade</span>
          </span>
        </Link>

        <div className="flex flex-1 items-center justify-end gap-2">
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
        </div>
      </div>

      {game && (
        <span
          className="pointer-events-none absolute inset-x-0 -bottom-[2px] h-[3px]"
          style={{ backgroundColor: game.hex }}
          aria-hidden="true"
        />
      )}
    </header>
  );
}
