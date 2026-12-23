import { Link } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import { baseUrl } from '@/lib/pokemon';

export default function SiteHeader() {
  const base = baseUrl();

  return (
    <header className="sticky top-0 z-40 border-b-2 border-line bg-canvas/92 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-[1240px] items-center justify-between gap-4 px-5 sm:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="PokéArcade home">
          <img
            src={`${base}favicon.svg`}
            width={38}
            height={38}
            alt=""
            className="size-[38px] rounded-[11px] shadow-hard-sm"
          />
          <span className="font-pixel text-[15px] font-bold uppercase tracking-[0.08em] text-ink sm:text-base">
            Poké <span className="text-brand">Arcade</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          <a
            href="#games"
            className="rounded-full px-3.5 py-2 font-display text-[15px] font-semibold text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
          >
            Games
          </a>
          <a
            href="#how-it-works"
            className="rounded-full px-3.5 py-2 font-display text-[15px] font-semibold text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
          >
            How it works
          </a>
          <a
            href="#records"
            className="rounded-full px-3.5 py-2 font-display text-[15px] font-semibold text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
          >
            Records
          </a>
        </nav>

        <ThemeToggle />
      </div>
    </header>
  );
}
