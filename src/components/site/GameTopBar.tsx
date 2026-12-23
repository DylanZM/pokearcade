import { Link } from 'react-router-dom';
import { ArrowLeftIcon, GithubLogoIcon } from '@phosphor-icons/react';
import ThemeToggle from './ThemeToggle';
import Tooltip from '@/components/ui/Tooltip';
import { baseUrl } from '@/lib/pokemon';

const GITHUB_URL = 'https://github.com/DylanZM/pokearcade';

export default function GameTopBar() {
  const base = baseUrl();

  return (
    <header className="sticky top-0 z-40 border-b-2 border-line bg-canvas/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-8">
        <Link to="/games" className="btn btn-sm shrink-0 bg-surface">
          <ArrowLeftIcon size={16} weight="bold" aria-hidden="true" />
          Back to games
        </Link>

        <Link
          to="/"
          className="group hidden items-center gap-2 text-ink no-underline sm:flex"
          aria-label="PokéArcade home"
        >
          <img
            src={`${base}favicon.svg`}
            width={28}
            height={28}
            alt=""
            className="size-7 rounded-lg transition-transform duration-150 group-hover:-translate-y-0.5"
          />
          <span className="font-pixel text-sm font-bold uppercase tracking-[0.08em]">
            Poké <span className="text-brand">Arcade</span>
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-2">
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
    </header>
  );
}
