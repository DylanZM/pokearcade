import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, TrophyIcon } from '@phosphor-icons/react';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import { DEX_META, type FormKind } from '@/lib/pokemon';
import { GAMES } from './games';
import { RECORD_META, formatRecordValue } from './gameScores';
import { useLocalScores } from './useLocalScores';

const CARD_SPANS = [
  'lg:col-span-2',
  'lg:col-span-2',
  'lg:col-span-2',
  'lg:col-span-3',
  'lg:col-span-3',
  'lg:col-span-3',
  'md:col-span-2 lg:col-span-3',
];

const FORM_COUNTS: Array<{ kind: FormKind; label: string; count: number }> = [
  { kind: 'mega', label: 'Mega Evolutions', count: DEX_META.forms.mega },
  { kind: 'gmax', label: 'Gigantamax forms', count: DEX_META.forms.gmax },
  { kind: 'regional', label: 'Regional forms', count: DEX_META.forms.regional },
];

export default function GamesPage() {
  useEffect(() => {
    document.title = 'Games · PokéArcade';
  }, []);

  const scores = useLocalScores();

  return (
    <>
      <SiteHeader />

      <main id="main">
        <section className="relative overflow-hidden border-b-2 border-line">
          <div
            className="halftone pointer-events-none absolute inset-0 opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-[1240px] px-5 pb-10 pt-10 sm:px-8 lg:pb-14 lg:pt-14">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="chip border-line bg-sun text-sun-ink">Seven cabinets</span>
              <span className="pixel-label text-ink-faint">No downloads · no account</span>
            </div>
            <h1 className="mt-4 max-w-3xl font-display text-5xl font-extrabold leading-[0.92] tracking-tight text-ink sm:text-6xl">
              Pick your next cabinet.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
              Every game is a quick arcade run built on the same expanded Pokédex:{' '}
              {DEX_META.count.toLocaleString('en-US')} entries, from the original {DEX_META.speciesCount.toLocaleString('en-US')}{' '}
              species to {DEX_META.formCount} Mega Evolutions, Gigantamax and regional forms.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              {FORM_COUNTS.map((form) => (
                <span key={form.kind} className="chip border-line bg-surface text-ink-soft">
                  {form.count} {form.label}
                </span>
              ))}
              <Link
                to="/#leaderboard"
                className="chip border-line bg-night text-sun underline-offset-4 hover:underline"
              >
                <TrophyIcon size={14} weight="bold" aria-hidden="true" />
                View local leaderboards
              </Link>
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
                Each game has its own page. Pick one, play a quick round and come back for more.
              </p>
            </div>

            <div className="mt-9 grid gap-5 md:grid-cols-2 lg:grid-cols-6">
              {GAMES.map((game, index) => {
                const GameIcon = game.icon;
                const meta = RECORD_META[game.slug];
                const best = scores ? scores.records[meta.key] : null;

                return (
                  <Link
                    key={game.slug}
                    to={`/games/${game.slug}`}
                    className={`group panel flex flex-col overflow-hidden text-ink no-underline transition-[transform,box-shadow] duration-150 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-hard-lg focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-focus ${CARD_SPANS[index]}`}
                  >
                    <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-3">
                      <span className={`chip border-transparent ${game.accent}`}>
                        Game {game.number}
                      </span>
                      <span className="pixel-label text-ink-faint">{game.meta}</span>
                    </div>

                    <div className="flex flex-1 flex-col p-5 sm:p-6">
                      <div className="flex items-start gap-4">
                        <span
                          className={`flex size-12 shrink-0 items-center justify-center rounded-2xl border-2 border-line ${game.accent}`}
                          aria-hidden="true"
                        >
                          <GameIcon size={24} weight="bold" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-ink sm:text-[28px]">
                            {game.title}
                          </h3>
                          <p className="mt-1.5 text-[15px] leading-relaxed text-ink-soft">
                            {game.description}
                          </p>
                        </div>
                      </div>

                      <div className="mt-6 flex items-center justify-between gap-3 border-t-2 border-line-soft pt-4">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft">
                          <TrophyIcon size={16} weight="bold" aria-hidden="true" />
                          {best !== null ? (
                            best > 0 ? (
                              <>
                                {meta.label}:{' '}
                                <strong className="font-pixel text-base leading-none text-ink">
                                  {formatRecordValue(game.slug, best)}
                                </strong>
                              </>
                            ) : (
                              'No record yet'
                            )
                          ) : (
                            <span className="skeleton inline-block h-4 w-24 align-middle" />
                          )}
                        </span>
                        <span className="btn btn-primary btn-sm pointer-events-none">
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
