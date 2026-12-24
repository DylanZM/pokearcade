import { Link } from 'react-router-dom';
import { GithubLogoIcon } from '@phosphor-icons/react';
import { baseUrl } from '@/lib/pokemon';

export default function SiteFooter() {
  const base = baseUrl();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t-2 border-line bg-surface">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-5 px-5 py-7 sm:px-8 md:flex-row md:items-center md:justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 self-start no-underline md:self-auto"
          aria-label="PokéArcade home"
        >
          <img
            src={`${base}favicon.svg`}
            width={32}
            height={32}
            alt=""
            className="size-8 rounded-[9px]"
          />
          <span className="font-pixel text-sm font-bold uppercase tracking-[0.08em] text-ink">
            Poké <span className="text-brand">Arcade</span>
          </span>
        </Link>

        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link
            to="/games"
            className="font-display text-sm font-bold text-ink-soft underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            Games
          </Link>
          <Link
            to="/leaderboard"
            className="font-display text-sm font-bold text-ink-soft underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            Leaderboard
          </Link>
          <a
            href="https://github.com/DylanZM/pokearcade"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-ink-soft underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            <GithubLogoIcon size={16} weight="bold" aria-hidden="true" />
            GitHub
          </a>
        </nav>
      </div>

      <div className="border-t-2 border-line-soft">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-1.5 px-5 py-4 font-display text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-8">
          <p className="font-bold text-ink">© {year} PokéArcade</p>
          <p className="text-ink-soft">
            Fan-made project. Not affiliated with Nintendo, Creatures Inc. or GAME FREAK.
          </p>
        </div>
      </div>
    </footer>
  );
}
