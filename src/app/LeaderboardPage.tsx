import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, TrophyIcon } from '@phosphor-icons/react';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import { GAMES } from '@/app/games';
import { RECORD_META, formatRecordValue } from '@/app/gameScores';
import { useLocalScores } from '@/app/useLocalScores';

const RUN_CHIP = [
  'border-line bg-[#f5c542] text-[#221900]',
  'border-line bg-[#d7dee8] text-[#1f2937]',
  'border-line bg-[#e3a374] text-[#3a1a06]',
  'border-line-soft bg-canvas text-ink-soft',
  'border-line-soft bg-canvas text-ink-soft',
];

function TopRuns({
  slug,
  entries,
}: {
  slug: (typeof GAMES)[number]['slug'];
  entries: number[] | null;
}) {
  if (entries === null) {
    return <span className="skeleton inline-block h-7 w-40 align-middle" />;
  }

  if (entries.length === 0) {
    return (
      <span className="inline-flex items-center rounded-lg border-2 border-dashed border-line-soft px-2.5 py-1 text-sm font-semibold text-ink-faint">
        No runs on the board yet
      </span>
    );
  }

  return (
    <ol className="flex flex-wrap items-center gap-1.5" aria-label="Top runs">
      {entries.map((score, index) => (
        <li
          key={`${score}-${index}`}
          className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-2.5 py-1.5 font-pixel text-[13px] font-bold leading-none ${
            RUN_CHIP[index] ?? RUN_CHIP[4]
          }`}
        >
          <span className="opacity-60">#{index + 1}</span>
          <span className="sr-only">Rank {index + 1}: </span>
          {formatRecordValue(slug, score)}
        </li>
      ))}
    </ol>
  );
}

/**
 * Local classification table, laid out as full-width diagonal bands — one
 * band per cabinet with its personal best and top five runs.
 */
export default function LeaderboardPage() {
  useEffect(() => {
    document.title = 'Classification · PokéArcade';
  }, []);

  const scores = useLocalScores();
  const played = scores
    ? GAMES.filter((game) => scores.records[RECORD_META[game.slug].key] > 0).length
    : null;
  const runsOnBoard = scores
    ? GAMES.reduce(
        (total, game) => total + scores.leaderboard[RECORD_META[game.slug].key].length,
        0,
      )
    : null;

  return (
    <>
      <SiteHeader />

      <main id="main">
        {/* Intro */}
        <section className="relative overflow-hidden">
          <div className="relative mx-auto max-w-[1240px] px-5 pb-12 pt-12 sm:px-8 lg:pb-16 lg:pt-16">
            <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-14">
              <div className="animate-fade-up">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="chip leader-chip">
                    <TrophyIcon size={14} weight="fill" aria-hidden="true" />
                    Classification table
                  </span>
                  <span className="pixel-label text-ink-faint">
                    Season 01 · Saved in this browser
                  </span>
                </div>

                <h1 className="mt-4 max-w-2xl font-display text-5xl font-extrabold leading-[0.9] tracking-tight text-ink sm:text-6xl lg:text-[4.6rem]">
                  The <span className="leader-highlight">classification</span> table.
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
                  One band for every game, with your personal best and top five runs. Set a new
                  record and your place in the table updates instantly — no account and no server,
                  just this browser keeping score.
                </p>
              </div>

              <div className="animate-fade-up lg:pb-1">
                <dl className="grid grid-cols-2 gap-6 border-y-2 border-line/20 py-5">
                  <div>
                    <dt className="pixel-label text-ink-faint">Cabinets played</dt>
                    <dd className="leader-highlight mt-1.5 font-pixel text-4xl font-bold leading-none">
                      {played === null ? (
                        <span className="skeleton inline-block h-8 w-16 align-middle" />
                      ) : (
                        <>
                          {played}
                          <span className="text-xl text-ink-faint"> / {GAMES.length}</span>
                        </>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="pixel-label text-ink-faint">Runs on the board</dt>
                    <dd className="leader-highlight mt-1.5 font-pixel text-4xl font-bold leading-none">
                      {runsOnBoard === null ? (
                        <span className="skeleton inline-block h-8 w-16 align-middle" />
                      ) : (
                        runsOnBoard
                      )}
                    </dd>
                  </div>
                </dl>
                <div
                  className="mt-4 h-2.5 overflow-hidden rounded-full border-2 border-line/25 bg-surface-2/60"
                  role="progressbar"
                  aria-label="Cabinets played"
                  aria-valuemin={0}
                  aria-valuemax={GAMES.length}
                  aria-valuenow={played ?? 0}
                >
                  <div
                    className="h-full rounded-r-full bg-brand transition-[width] duration-300"
                    style={{ width: `${((played ?? 0) / GAMES.length) * 100}%` }}
                  />
                </div>
                <p className="mt-3 text-sm leading-snug text-ink-soft">
                  {played === 0
                    ? 'The table is empty. Pick a game and claim first place.'
                    : played === GAMES.length
                      ? 'Every game has a score on the board. A clean sweep.'
                      : 'Beat a personal best and your band updates the moment the run ends.'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Classification bands */}
        <section aria-labelledby="standings-title">
          <h2 id="standings-title" className="sr-only">
            The PokéArcade league table
          </h2>
          <div className="cabinet-board">
            <div className="cabinet-stack">
              {GAMES.map((game, index) => {
                const meta = RECORD_META[game.slug];
                const GameIcon = game.icon;
                const isCumulative = game.slug === 'pokedoku';
                const entries = scores ? scores.leaderboard[meta.key] : null;
                const hasRecord = entries !== null && entries.length > 0;
                return (
                  <Link
                    key={game.slug}
                    to={`/games/${game.slug}`}
                    aria-label={`Play ${game.title}`}
                    className={`cabinet-row leader-row game-theme-${game.theme} group animate-fade-up`}
                    style={{ animationDelay: `${index * 55}ms` }}
                  >
                    <span className="cabinet-row__inner leader-row__inner">
                      <span className="cabinet-row__num">{game.number}</span>
                      <span className="cabinet-row__icon" aria-hidden="true">
                        <GameIcon size={30} weight="bold" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <span className="cabinet-row__title">{game.title}</span>
                          <span className="cabinet-row__meta pixel-label">
                            {isCumulative ? 'Grids solved' : meta.label}
                          </span>
                        </span>
                        <span className="leader-row__stats">
                          <span className="leader-row__best">
                            <span className="leader-row__best-label">Personal best</span>
                            {entries === null ? (
                              <span className="skeleton inline-block h-6 w-16 align-middle" />
                            ) : hasRecord ? (
                              <span className="leader-row__best-value">
                                {formatRecordValue(game.slug, entries[0])}
                              </span>
                            ) : (
                              <span className="leader-row__best-value opacity-45">—</span>
                            )}
                          </span>
                          <span className="leader-row__runs">
                            {entries === null ? (
                              <span className="skeleton inline-block h-7 w-40 align-middle" />
                            ) : isCumulative ? (
                              <span className="text-sm font-semibold leading-snug text-ink-soft">
                                {hasRecord
                                  ? 'Every solved grid adds one — cumulative count.'
                                  : 'Solve a grid to open your account.'}
                              </span>
                            ) : (
                              <TopRuns slug={game.slug} entries={entries} />
                            )}
                          </span>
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

        {/* Footer note */}
        <section className="border-t-2 border-line/15">
          <div className="mx-auto flex max-w-[1240px] flex-col gap-4 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p className="max-w-xl text-sm leading-relaxed text-ink-soft">
              Your table is stored in this browser, so it follows this device and nothing else.
              Clearing site data resets every row.
            </p>
            <Link to="/games" className="btn btn-sun btn-sm shrink-0 self-start sm:self-auto">
              Back to all games
              <ArrowRightIcon size={15} weight="bold" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
