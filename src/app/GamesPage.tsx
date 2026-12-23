import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, TrophyIcon } from '@phosphor-icons/react';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import { DEX_META } from '@/lib/pokemon';
import { GAMES } from './games';
import { RECORD_META, formatRecordValue } from './gameScores';
import { useLocalScores } from './useLocalScores';

const CARD_SHELL =
  'group panel flex flex-col overflow-hidden text-ink no-underline transition-[transform,box-shadow] duration-150 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-hard-lg focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-focus';

export default function GamesPage() {
  useEffect(() => {
    document.title = 'Games · PokéArcade';
  }, []);

  const scores = useLocalScores();
  const played = scores
    ? GAMES.filter((game) => scores.records[RECORD_META[game.slug].key] > 0).length
    : null;

  return (
    <>
      <SiteHeader />

      <main id="main">
        <section className="relative overflow-hidden border-b-2 border-line">
          <div
            className="halftone pointer-events-none absolute inset-0 opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-[1240px] px-5 pb-12 pt-10 sm:px-8 lg:pb-16 lg:pt-14">
            <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:gap-12">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="chip border-line bg-sun text-sun-ink">Arcade hub</span>
                  <span className="pixel-label text-ink-faint">7 cabinets · no downloads</span>
                </div>
                <h1 className="mt-4 max-w-2xl font-display text-5xl font-extrabold leading-[0.92] tracking-tight text-ink sm:text-6xl lg:text-7xl">
                  Pick your next{' '}
                  <span className="bg-[linear-gradient(transparent_58%,var(--sun)_58%,var(--sun)_92%,transparent_92%)] px-1">
                    cabinet.
                  </span>
                </h1>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
                  Seven quick mini-games, all built on the same{' '}
                  {DEX_META.count.toLocaleString('en-US')}-entry Pokédex —{' '}
                  {DEX_META.speciesCount.toLocaleString('en-US')} species plus{' '}
                  {DEX_META.formCount} Mega Evolutions, Gigantamax and regional forms. Pick a
                  cabinet, play a round and chase your best score.
                </p>
              </div>

              <aside
                aria-labelledby="arcade-card-title"
                className="panel mx-auto w-full max-w-md overflow-hidden lg:mx-0 lg:max-w-none"
              >
                <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-3">
                  <span id="arcade-card-title" className="pixel-label text-ink">
                    Your arcade card
                  </span>
                  <TrophyIcon size={18} weight="bold" className="text-brand-strong" aria-hidden="true" />
                </div>
                <div className="p-5">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="pixel-label text-ink-faint">Cabinets played</p>
                      <p className="mt-1.5 font-display text-4xl font-extrabold leading-none text-ink">
                        {played === null ? (
                          <span className="skeleton inline-block h-9 w-20 align-middle" />
                        ) : (
                          <>
                            {played}
                            <span className="text-2xl text-ink-faint"> / {GAMES.length}</span>
                          </>
                        )}
                      </p>
                    </div>
                    <Link to="/#leaderboard" className="btn btn-sm shrink-0 bg-surface">
                      Leaderboards
                      <ArrowRightIcon size={14} weight="bold" aria-hidden="true" />
                    </Link>
                  </div>
                  <div
                    className="mt-4 h-3 overflow-hidden rounded-full border-2 border-line bg-canvas"
                    role="progressbar"
                    aria-label="Games with a local record"
                    aria-valuemin={0}
                    aria-valuemax={GAMES.length}
                    aria-valuenow={played ?? 0}
                  >
                    <div
                      className="h-full rounded-full bg-brand transition-[width] duration-300"
                      style={{ width: `${((played ?? 0) / GAMES.length) * 100}%` }}
                    />
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                    Records live in this browser. Beat a score and the local leaderboard updates.
                  </p>
                </div>
              </aside>
            </div>
          </div>
        </section>

        <section aria-labelledby="games-grid-title">
          <div className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8 lg:py-16">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="pixel-label text-brand-strong">Choose your cabinet</span>
                <h2
                  id="games-grid-title"
                  className="mt-2 font-display text-4xl font-extrabold leading-[0.98] tracking-tight text-ink sm:text-5xl"
                >
                  Seven games, one Pokédex.
                </h2>
              </div>
              <p className="max-w-sm text-[15px] leading-relaxed text-ink-soft sm:text-right">
                Open a cabinet to read the rules and start a round. Your personal best is saved
                automatically.
              </p>
            </div>

            <div className="mt-9 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {GAMES.map((game, index) => {
                const GameIcon = game.icon;
                const meta = RECORD_META[game.slug];
                const best = scores ? scores.records[meta.key] : null;
                const bestLabel = (
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-sm font-semibold text-ink-soft">
                    <TrophyIcon size={16} weight="bold" className="shrink-0" aria-hidden="true" />
                    {best !== null ? (
                      best > 0 ? (
                        <span className="truncate">
                          {meta.label}:{' '}
                          <strong className="font-pixel text-base leading-none text-ink">
                            {formatRecordValue(game.slug, best)}
                          </strong>
                        </span>
                      ) : (
                        'No record yet'
                      )
                    ) : (
                      <span className="skeleton inline-block h-4 w-24 align-middle" />
                    )}
                  </span>
                );

                if (index === 6) {
                  return (
                    <Link
                      key={game.slug}
                      to={`/games/${game.slug}`}
                      className={`${CARD_SHELL} md:col-span-2 lg:col-span-3`}
                    >
                      <div className="grid flex-1 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                        <div
                          className={`relative flex flex-col justify-between gap-6 overflow-hidden border-b-2 border-line p-5 sm:border-b-0 sm:border-r-2 sm:p-6 ${game.accent}`}
                        >
                          <div
                            className="halftone pointer-events-none absolute inset-0 opacity-25"
                            aria-hidden="true"
                          />
                          <div className="relative flex items-center justify-between gap-3">
                            <span className="font-pixel text-[11px] font-bold uppercase tracking-[0.14em]">
                              Game {game.number}
                            </span>
                            <span className="chip border-line bg-surface text-ink">
                              One dive per day
                            </span>
                          </div>
                          <div className="relative flex items-center gap-4">
                            <span
                              className="flex size-14 shrink-0 items-center justify-center rounded-2xl border-2 border-line bg-night text-cream shadow-hard-sm"
                              aria-hidden="true"
                            >
                              <GameIcon size={28} weight="bold" />
                            </span>
                            <div>
                              <h3 className="font-display text-3xl font-extrabold leading-none tracking-tight sm:text-4xl">
                                {game.title}
                              </h3>
                              <p className="pixel-label mt-2 opacity-75">{game.meta}</p>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col justify-between gap-5 p-5 sm:p-6">
                          <p className="max-w-xl text-[15px] leading-relaxed text-ink-soft">
                            {game.description} A fresh run unlocks at local midnight.
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-line-soft pt-4">
                            {bestLabel}
                            <span className="btn btn-primary btn-sm pointer-events-none shrink-0">
                              Dive in
                              <ArrowRightIcon
                                size={15}
                                weight="bold"
                                aria-hidden="true"
                                className="transition-transform duration-150 group-hover:translate-x-0.5"
                              />
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                }

                return (
                  <Link
                    key={game.slug}
                    to={`/games/${game.slug}`}
                    className={CARD_SHELL}
                  >
                    <div
                      className={`relative flex items-center justify-between gap-3 overflow-hidden border-b-2 border-line px-5 py-4 ${game.accent}`}
                    >
                      <div
                        className="halftone pointer-events-none absolute inset-0 opacity-25"
                        aria-hidden="true"
                      />
                      <div className="relative">
                        <p className="font-pixel text-[11px] font-bold uppercase tracking-[0.14em]">
                          Game {game.number}
                        </p>
                        <p className="pixel-label mt-1 opacity-75">{game.meta}</p>
                      </div>
                      <span
                        className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl border-2 border-line bg-night text-cream shadow-hard-sm"
                        aria-hidden="true"
                      >
                        <GameIcon size={24} weight="bold" />
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-5 sm:p-6">
                      <h3 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-ink sm:text-[28px]">
                        {game.title}
                      </h3>
                      <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
                        {game.description}
                      </p>

                      <div className="mt-auto pt-5">
                        <div className="flex items-center justify-between gap-3 border-t-2 border-line-soft pt-4">
                          {bestLabel}
                          <span className="btn btn-primary btn-sm pointer-events-none shrink-0">
                            Play
                            <ArrowRightIcon
                              size={15}
                              weight="bold"
                              aria-hidden="true"
                              className="transition-transform duration-150 group-hover:translate-x-0.5"
                            />
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
