import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, CaretDownIcon, TrophyIcon } from '@phosphor-icons/react';
import SiteHeader from '@/components/site/SiteHeader';
import { GAMES, type GameSlug } from '@/app/games';
import { RECORD_META, formatRecordValue } from '@/app/gameScores';
import { useLocalScores } from '@/app/useLocalScores';
import { useLaunchNavigation } from '@/app/useLaunchNavigation';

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
 * band per cabinet. Selecting a band expands its compact top-runs table.
 */
export default function LeaderboardPage() {
  useEffect(() => {
    document.title = 'Classification · PokéArcade';
  }, []);

  const scores = useLocalScores();
  const { launching, launch } = useLaunchNavigation();
  const [openSlug, setOpenSlug] = useState<GameSlug | null>(null);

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
            <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-14">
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
                  One band for every game. Tap a cabinet to open its compact top-runs table —
                  records live in this browser and update the moment a run ends.
                </p>
              </div>

              <div className="animate-fade-up" style={{ animationDelay: '90ms' }}>
                <div className="leader-summary">
                  <div className="leader-summary__top">
                    <span className="pixel-label text-ink-faint">Your season</span>
                    <span className="chip leader-chip">
                      <TrophyIcon size={12} weight="fill" aria-hidden="true" />
                      Local
                    </span>
                  </div>

                  <dl className="leader-summary__stats">
                    <div>
                      <dt className="pixel-label text-ink-faint">Cabinets played</dt>
                      <dd className="leader-summary__value">
                        {played === null ? (
                          <span className="skeleton inline-block h-8 w-16 align-middle" />
                        ) : (
                          <>
                            {played}
                            <span className="leader-summary__total"> / {GAMES.length}</span>
                          </>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="pixel-label text-ink-faint">Runs on the board</dt>
                      <dd className="leader-summary__value">
                        {runsOnBoard === null ? (
                          <span className="skeleton inline-block h-8 w-16 align-middle" />
                        ) : (
                          runsOnBoard
                        )}
                      </dd>
                    </div>
                  </dl>

                  <div
                    className="leader-summary__progress"
                    role="progressbar"
                    aria-label="Cabinets played"
                    aria-valuemin={0}
                    aria-valuemax={GAMES.length}
                    aria-valuenow={played ?? 0}
                  >
                    <div
                      className="leader-summary__fill"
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
                const isOpen = openSlug === game.slug;
                const valueLabel = isCumulative ? 'Grids solved' : meta.label;
                const detailId = `leader-detail-${game.slug}`;
                return (
                  <article
                    key={game.slug}
                    className={`cabinet-row leader-row game-theme-${game.theme} animate-fade-up ${
                      isOpen ? 'is-open' : ''
                    }`}
                    style={{ animationDelay: `${index * 55}ms` }}
                  >
                    <button
                      type="button"
                      className="cabinet-row__inner leader-row__inner leader-row__trigger"
                      aria-expanded={isOpen}
                      aria-controls={detailId}
                      aria-label={`${game.title} — ${isOpen ? 'hide' : 'show'} top runs`}
                      onClick={() => setOpenSlug(isOpen ? null : game.slug)}
                    >
                      <span className="cabinet-row__num">{game.number}</span>
                      <span className="cabinet-row__icon" aria-hidden="true">
                        <GameIcon size={30} weight="bold" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <span className="cabinet-row__title">{game.title}</span>
                          <span className="cabinet-row__meta pixel-label">{valueLabel}</span>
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
                        <CaretDownIcon size={20} weight="bold" />
                      </span>
                    </button>

                    {isOpen && (
                      <div id={detailId} className="leader-detail">
                        <div className="leader-detail__inner">
                          <div className="leader-table-card">
                            <div className="leader-table-card__head">
                              <span className="leader-table-card__name">
                                <span className="leader-table-card__icon" aria-hidden="true">
                                  <GameIcon size={16} weight="bold" />
                                </span>
                                <span>{game.title}</span>
                              </span>
                              <span className="leader-table-card__count pixel-label">
                                {entries === null ? '…' : `${entries.length} / 5 runs`}
                              </span>
                            </div>

                            {entries === null ? (
                              <div className="leader-table-card__empty">Loading runs…</div>
                            ) : entries.length === 0 ? (
                              <div className="leader-table-card__empty">
                                No runs logged yet. Play a round to open this table.
                              </div>
                            ) : (
                              <table className="leader-table">
                                <caption className="sr-only">
                                  Top runs for {game.title}
                                </caption>
                                <thead>
                                  <tr>
                                    <th scope="col">#</th>
                                    <th scope="col">{valueLabel}</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {entries.map((score, rankIndex) => (
                                    <tr
                                      key={`${score}-${rankIndex}`}
                                      className={rankIndex === 0 ? 'is-best' : ''}
                                      style={{ animationDelay: `${rankIndex * 55}ms` }}
                                    >
                                      <td>
                                        <span
                                          className={`leader-rank ${
                                            rankIndex < 3 ? `leader-rank--${rankIndex + 1}` : ''
                                          }`}
                                        >
                                          {rankIndex + 1}
                                        </span>
                                      </td>
                                      <td>
                                        <span className="leader-score">
                                          {formatRecordValue(game.slug, score)}
                                        </span>
                                        {rankIndex === 0 && (
                                          <span className="leader-best-tag">Best</span>
                                        )}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            )}
                          </div>

                          <div className="leader-detail__side">
                            <p className="leader-detail__note">
                              {isCumulative
                                ? 'Cumulative total of solved grids.'
                                : 'Your five best runs for this cabinet.'}
                            </p>
                            <Link
                              to={`/games/${game.slug}`}
                              onClick={(event) =>
                                launch(event, `/games/${game.slug}`, `leader-${game.slug}`)
                              }
                              aria-busy={launching === `leader-${game.slug}` || undefined}
                              className={`btn btn-sm leader-play ${
                                launching === `leader-${game.slug}` ? 'is-launching' : ''
                              }`}
                            >
                              Play {game.title}
                              <ArrowRightIcon size={15} weight="bold" aria-hidden="true" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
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
            <Link
              to="/games"
              onClick={(event) => launch(event, '/games', 'leader-back')}
              aria-busy={launching === 'leader-back' || undefined}
              className={`btn btn-sun btn-sm shrink-0 self-start sm:self-auto ${
                launching === 'leader-back' ? 'is-launching' : ''
              }`}
            >
              Back to all games
              <ArrowRightIcon size={15} weight="bold" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
