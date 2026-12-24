import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon } from '@phosphor-icons/react';
import SiteHeader from '@/components/site/SiteHeader';
import { GAMES } from './games';
import { useLaunchNavigation } from './useLaunchNavigation';

export default function GamesPage() {
  useEffect(() => {
    document.title = 'Games · PokéArcade';
  }, []);

  const { launching, launch } = useLaunchNavigation();

  return (
    <>
      <SiteHeader />

      <main id="main">
        <section id="cabinets" aria-label="All games">
          <div className="cabinet-board">
            <div className="cabinet-stack">
              {GAMES.map((game, index) => {
                const GameIcon = game.icon;
                const isLaunching = launching === game.slug;
                return (
                  <Link
                    key={game.slug}
                    to={`/games/${game.slug}`}
                    onClick={(event) => launch(event, `/games/${game.slug}`, game.slug)}
                    aria-busy={isLaunching || undefined}
                    className={`cabinet-row game-theme-${game.theme} group animate-fade-up ${
                      isLaunching ? 'is-launching' : ''
                    }`}
                    style={{ animationDelay: `${index * 55}ms` }}
                  >
                    <span className="cabinet-row__inner">
                      <span className="cabinet-row__num">{game.number}</span>
                      <span className="cabinet-row__icon" aria-hidden="true">
                        <GameIcon size={30} weight="bold" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <span className="cabinet-row__title">{game.title}</span>
                          <span className="cabinet-row__meta pixel-label">{game.meta}</span>
                        </span>
                        <span className="cabinet-row__desc mt-1.5 hidden truncate text-sm leading-relaxed md:block">
                          {game.description}
                        </span>
                      </span>
                      <span className="cabinet-row__arrow" aria-hidden="true">
                        <ArrowRightIcon size={20} weight="bold" />
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
