import { Link } from 'react-router-dom';
import { baseUrl } from '@/lib/pokemon';

const gameLinks = [
  { to: '/games/higher-or-lower', label: 'Higher or Lower' },
  { to: '/games/whos-that-pokemon', label: 'Who’s That Pokémon?' },
  { to: '/games/impostor', label: 'The Impostor' },
  { to: '/games/type-quiz', label: 'Type Quiz' },
  { to: '/games/stat-stack', label: 'Stat Stack' },
  { to: '/games/pokedoku', label: 'Pokédoku' },
  { to: '/games/poke-dive', label: 'Poké Dive' },
];

export default function SiteFooter() {
  const base = baseUrl();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t-2 border-line bg-surface">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-12 sm:px-8 md:grid-cols-12 md:gap-8">
        <div className="md:col-span-5">
          <Link to="/" className="inline-flex items-center gap-2.5" aria-label="PokéArcade home">
            <img src={`${base}favicon.svg`} width={36} height={36} alt="" className="size-9 rounded-[10px]" />
            <span className="font-pixel text-base font-bold uppercase tracking-[0.08em] text-ink">
              Poké <span className="text-brand">Arcade</span>
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-ink-soft">
            Seven quick games for anyone who thinks they know the Pokédex by heart — including Mega
            Evolutions, Gigantamax and regional forms. No account, no downloads — just your
            instincts and local leaderboards.
          </p>
        </div>

        <nav aria-label="Games" className="md:col-span-4">
          <h2 className="font-display text-lg font-bold text-ink">Pick a game</h2>
          <ul className="mt-3 grid gap-2 text-[15px]">
            {gameLinks.map((game) => (
              <li key={game.to}>
                <Link
                  to={game.to}
                  className="inline-flex items-center gap-1.5 text-ink-soft underline-offset-4 transition-colors hover:text-ink hover:underline"
                >
                  {game.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-3">
          <h2 className="font-display text-lg font-bold text-ink">Behind the cabinet</h2>
          <ul className="mt-3 grid gap-2 text-[15px] text-ink-soft">
            <li>
              <Link to="/games" className="underline-offset-4 transition-colors hover:text-ink hover:underline">
                All seven games
              </Link>
            </li>
            <li>
              <Link to="/#leaderboard" className="underline-offset-4 transition-colors hover:text-ink hover:underline">
                Local leaderboards
              </Link>
            </li>
            <li>
              <a
                href="https://github.com/DylanZM/pokearcade"
                className="underline-offset-4 transition-colors hover:text-ink hover:underline"
                rel="noopener noreferrer"
                target="_blank"
              >
                Source on GitHub
              </a>
            </li>
            <li>
              <a
                href="https://pokeapi.co"
                className="underline-offset-4 transition-colors hover:text-ink hover:underline"
                rel="noopener noreferrer"
                target="_blank"
              >
                Data from PokeAPI
              </a>
            </li>
            <li>Built with Astro, React &amp; React Router</li>
          </ul>
        </div>
      </div>

      <div className="border-t-2 border-line-soft">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-5 py-5 text-[13px] text-ink-faint sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© {year} PokéArcade. A fan-made project for fun.</p>
          <p>
            Pokémon and all related assets are trademarks of Nintendo, Creatures Inc. and GAME FREAK
            inc. This site is not affiliated with or endorsed by them.
          </p>
        </div>
      </div>
    </footer>
  );
}
