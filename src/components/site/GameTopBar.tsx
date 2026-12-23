import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from '@phosphor-icons/react';
import ThemeToggle from './ThemeToggle';
import { baseUrl } from '@/lib/pokemon';

export default function GameTopBar() {
  const base = baseUrl();

  return (
    <header className="sticky top-0 z-40 border-b-2 border-line bg-canvas/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-8">
        <Link to="/" className="btn btn-sm shrink-0 bg-surface">
          <ArrowLeftIcon size={16} weight="bold" aria-hidden="true" />
          Back to hub
        </Link>

        <Link
          to="/"
          className="hidden items-center gap-2 text-ink no-underline sm:flex"
          aria-label="PokéArcade home"
        >
          <img src={`${base}favicon.svg`} width={28} height={28} alt="" className="size-7 rounded-lg" />
          <span className="font-pixel text-sm font-bold uppercase tracking-[0.08em]">
            Poké <span className="text-brand">Arcade</span>
          </span>
        </Link>

        <ThemeToggle />
      </div>
    </header>
  );
}
