import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  CrownSimpleIcon,
  ListNumbersIcon,
  MedalIcon,
  PlayIcon,
  TrophyIcon,
} from '@phosphor-icons/react';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import { GAMES } from '@/app/games';
import { RECORD_META, formatRecordValue } from '@/app/gameScores';
import { useLocalScores } from '@/app/useLocalScores';

const RANK_PLATE = [
  'bg-[#f5c542] text-[#221900]',
  'bg-[#d7dee8] text-[#1f2937]',
  'bg-[#e3a374] text-[#3a1a06]',
];

const RUN_CHIP = [
  'border-line bg-[#f5c542] text-[#221900]',
  'border-line bg-[#d7dee8] text-[#1f2937]',
  'border-line bg-[#e3a374] text-[#3a1a06]',
  'border-line-soft bg-canvas text-ink-soft',
  'border-line-soft bg-canvas text-ink-soft',
];

function padRank(position: number): string {
  return String(position).padStart(2, '0');
}

function RankPlate({ position, large = false }: { position: number; large?: boolean }) {
  const tone = RANK_PLATE[position - 1] ?? 'bg-surface-2 text-ink-soft';
  return (
    <span
      className={`inline-flex shrink-0 flex-col items-center justify-center rounded-xl border-2 border-line font-pixel font-bold leading-none shadow-hard-sm ${tone} ${
        large ? 'size-12 text-lg' : 'size-10 text-base'
      }`}
      aria-label={`Position ${position}`}
    >
      {position === 1 && (
        <CrownSimpleIcon size={large ? 14 : 12} weight="fill" aria-hidden="true" className="-mb-0.5" />
      )}
      {padRank(position)}
    </span>
  );
}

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
 * Standalone local classification table. Every cabinet gets one row with its
 * personal best and top five runs, all read from this browser's localStorage.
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
        {/* Broadcast-style hero */}
        <section className="relative overflow-hidden border-b-2 border-line bg-night text-cream">
          <div
            className="halftone animate-drift pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_92%)]"
            aria-hidden="true"
          />
          <div
            className="animate-float-slow pointer-events-none absolute -right-24 -top-28 size-[26rem] rounded-full border-[3rem] border-brand/80 opacity-70"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-[1240px] px-5 pb-12 pt-11 sm:px-8 lg:pb-16 lg:pt-14">
            <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-14">
              <div className="animate-fade-up">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="chip border-transparent bg-sun text-sun-ink">
                    <TrophyIcon size={14} weight="fill" aria-hidden="true" />
                    Classification table
                  </span>
                  <span className="pixel-label text-cream/60">Season 01 · Saved in this browser</span>
                </div>

                <h1 className="mt-4 max-w-2xl font-display text-5xl font-extrabold leading-[0.9] tracking-tight sm:text-6xl lg:text-[4.6rem]">
                  The{' '}
                  <span className="relative inline-block">
                    <span className="relative z-10 text-sun">classification</span>
                    <span
                      className="absolute inset-x-0 bottom-1.5 z-0 h-3 -rotate-1 bg-brand"
                      aria-hidden="true"
                    />
                  </span>{' '}
                  table.
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-cream/75 sm:text-lg">
                  One row for every game, with your personal best and top five runs. Set a new
                  record and your place in the table updates instantly — no account and no server,
                  just this browser keeping score.
                </p>
              </div>

              <div className="animate-fade-up lg:pb-1">
                <div className="rounded-[1.6rem] border-2 border-cream/20 bg-[#172238] p-4 shadow-[6px_6px_0_0_rgba(0,0,0,0.35)] sm:p-5">
                  <div className="flex items-center justify-between gap-3 border-b-2 border-cream/15 pb-3">
                    <span className="pixel-label text-cream/65">Table at a glance</span>
                    <MedalIcon size={20} weight="fill" className="text-sun" aria-hidden="true" />
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border-2 border-cream/15 bg-[#0f1829] px-4 py-3.5">
                      <dt className="pixel-label text-cream/55">Cabinets played</dt>
                      <dd className="mt-1.5 font-pixel text-4xl font-bold leading-none text-sun">
                        {played === null ? (
                          <span className="skeleton inline-block h-8 w-16 align-middle" />
                        ) : (
                          <>
                            {played}
                            <span className="text-xl text-cream/50"> / {GAMES.length}</span>
                          </>
                        )}
                      </dd>
                    </div>
                    <div className="rounded-2xl border-2 border-cream/15 bg-[#0f1829] px-4 py-3.5">
                      <dt className="pixel-label text-cream/55">Runs on the board</dt>
                      <dd className="mt-1.5 font-pixel text-4xl font-bold leading-none text-sun">
                        {runsOnBoard === null ? (
                          <span className="skeleton inline-block h-8 w-16 align-middle" />
                        ) : (
                          runsOnBoard
                        )}
                      </dd>
                    </div>
                  </dl>
                  <div
                    className="mt-3 h-2.5 overflow-hidden rounded-full border-2 border-cream/15 bg-[#0f1829]"
                    role="progressbar"
                    aria-label="Cabinets played"
                    aria-valuemin={0}
                    aria-valuemax={GAMES.length}
                    aria-valuenow={played ?? 0}
                  >
                    <div
                      className="h-full rounded-r-full bg-[#f5c542] transition-[width] duration-300"
                      style={{ width: `${((played ?? 0) / GAMES.length) * 100}%` }}
                    />
                  </div>
                  <p className="mt-3 text-sm leading-snug text-cream/65">
                    {played === 0
                      ? 'The table is empty. Pick a game and claim first place.'
                      : played === GAMES.length
                        ? 'Every game has a score on the board. A clean sweep.'
                        : 'Beat a personal best and your row rises the moment the run ends.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Classification table */}
        <section aria-labelledby="standings-title" className="relative">
          <div className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8 lg:py-16">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="pixel-label text-brand-strong">League table</span>
                <h2
                  id="standings-title"
                  className="mt-2 font-display text-4xl font-extrabold leading-[0.98] tracking-tight text-ink sm:text-5xl"
                >
                  The PokéArcade league table.
                </h2>
              </div>
              <p className="max-w-sm text-[15px] leading-relaxed text-ink-soft sm:text-right">
                Gold, silver and bronze mark the top three runs in every game. Pokédoku counts
                solved grids instead of top-five runs.
              </p>
            </div>

            <div className="panel mt-8 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-line bg-surface-2/80 px-5 py-3 sm:px-6">
                <span className="inline-flex items-center gap-2 whitespace-nowrap font-pixel text-[11px] font-bold uppercase tracking-[0.05em] text-ink sm:text-[13px] sm:tracking-[0.08em]">
                  <ListNumbersIcon size={17} weight="bold" aria-hidden="true" />
                  <span className="hidden sm:inline">PokéArcade </span>Classification · Season 01
                </span>
                <span className="pixel-label whitespace-nowrap text-ink-faint">Stored locally</span>
              </div>

              {/* Desktop: proper classification table */}
              <table className="hidden w-full border-collapse text-left lg:table">
                <caption className="sr-only">
                  Local PokéArcade classification table with one row per cabinet, personal best
                  and top five runs
                </caption>
                <thead>
                  <tr className="border-b-2 border-line-soft bg-surface/70">
                    <th scope="col" className="w-[6.25rem] px-6 py-3.5">
                      <span className="pixel-label text-ink-faint">Pos</span>
                    </th>
                    <th scope="col" className="px-3 py-3.5">
                      <span className="pixel-label text-ink-faint">Cabinet</span>
                    </th>
                    <th scope="col" className="w-[11rem] px-3 py-3.5">
                      <span className="pixel-label text-ink-faint">Personal best</span>
                    </th>
                    <th scope="col" className="px-3 py-3.5">
                      <span className="pixel-label text-ink-faint">Top runs</span>
                    </th>
                    <th scope="col" className="w-[7.5rem] px-6 py-3.5 text-right">
                      <span className="pixel-label text-ink-faint">Rematch</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {GAMES.map((game, index) => {
                    const position = index + 1;
                    const meta = RECORD_META[game.slug];
                    const GameIcon = game.icon;
                    const isCumulative = game.slug === 'pokedoku';
                    const entries = scores ? scores.leaderboard[meta.key] : null;
                    const hasRecord = entries !== null && entries.length > 0;
                    return (
                      <tr
                        key={game.slug}
                        className={`animate-fade-up border-b-2 border-line-soft transition-colors last:border-b-0 hover:bg-surface-2/40 ${
                          hasRecord ? '' : 'bg-surface/40'
                        }`}
                        style={{ animationDelay: `${index * 55}ms` }}
                      >
                        <td className="px-6 py-4">
                          <RankPlate position={position} />
                        </td>
                        <td className="px-3 py-4">
                          <div className="flex items-center gap-3">
                            <span
                              className={`flex size-11 shrink-0 items-center justify-center rounded-2xl border-2 border-line shadow-hard-sm ${game.accent}`}
                              aria-hidden="true"
                            >
                              <GameIcon size={22} weight="bold" />
                            </span>
                            <div className="min-w-0">
                              <h3 className="font-display text-xl font-extrabold leading-tight tracking-tight text-ink">
                                {game.title}
                              </h3>
                              <p className="pixel-label mt-1 text-ink-faint">
                                Game {game.number} · {meta.label}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-4">
                          {entries === null ? (
                            <span className="skeleton inline-block h-8 w-20 align-middle" />
                          ) : hasRecord ? (
                            <>
                              <span className="block font-pixel text-[28px] font-bold leading-none text-ink">
                                {formatRecordValue(game.slug, entries[0])}
                              </span>
                              {isCumulative && (
                                <span className="mt-1 block text-xs font-bold text-ink-faint">
                                  Cumulative solves
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="font-pixel text-2xl font-bold leading-none text-ink-faint/70">
                              —
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-4">
                          {isCumulative && entries === null ? (
                            <span className="skeleton inline-block h-7 w-40 align-middle" />
                          ) : isCumulative ? (
                            <span className="text-sm font-semibold text-ink-soft">
                              {hasRecord
                                ? 'Every solved grid adds one. No top-five list for this cabinet.'
                                : 'Solve a grid to open your account.'}
                            </span>
                          ) : (
                            <TopRuns slug={game.slug} entries={entries} />
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link
                            to={`/games/${game.slug}`}
                            className="group inline-flex items-center justify-end gap-1.5 font-display text-[15px] font-bold text-ink underline-offset-4 hover:underline"
                          >
                            Play
                            <ArrowRightIcon
                              size={15}
                              weight="bold"
                              aria-hidden="true"
                              className="transition-transform duration-150 group-hover:translate-x-0.5"
                            />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Mobile / tablet: stacked classification cards */}
              <ol className="divide-y-2 divide-line-soft lg:hidden">
                {GAMES.map((game, index) => {
                  const position = index + 1;
                  const meta = RECORD_META[game.slug];
                  const GameIcon = game.icon;
                  const isCumulative = game.slug === 'pokedoku';
                  const entries = scores ? scores.leaderboard[meta.key] : null;
                  const hasRecord = entries !== null && entries.length > 0;
                  return (
                    <li
                      key={game.slug}
                      className="animate-fade-up px-4 py-4 sm:px-6"
                      style={{ animationDelay: `${index * 55}ms` }}
                    >
                      <div className="flex items-start gap-3">
                        <RankPlate position={position} large />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                className={`flex size-9 shrink-0 items-center justify-center rounded-xl border-2 border-line ${game.accent}`}
                                aria-hidden="true"
                              >
                                <GameIcon size={18} weight="bold" />
                              </span>
                              <div className="min-w-0">
                                <h3 className="font-display text-lg font-extrabold leading-tight tracking-tight text-ink">
                                  {game.title}
                                </h3>
                                <p className="pixel-label mt-0.5 text-ink-faint">
                                  {isCumulative ? 'Grids solved' : meta.label}
                                </p>
                              </div>
                            </div>
                            <div className="shrink-0 text-right">
                              {entries === null ? (
                                <span className="skeleton inline-block h-6 w-14 align-middle" />
                              ) : hasRecord ? (
                                <span className="font-pixel text-xl font-bold leading-none text-ink">
                                  {formatRecordValue(game.slug, entries[0])}
                                </span>
                              ) : (
                                <span className="font-pixel text-xl font-bold leading-none text-ink-faint/70">
                                  —
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="mt-3">
                            {isCumulative ? (
                              <p className="text-sm font-semibold leading-snug text-ink-soft">
                                {scores === null
                                  ? 'Loading your record…'
                                  : hasRecord
                                    ? 'Cumulative count of solved grids on this device.'
                                    : 'No grids solved yet.'}
                              </p>
                            ) : (
                              <TopRuns slug={game.slug} entries={entries} />
                            )}
                          </div>

                          <div className="mt-3 flex justify-end">
                            <Link
                              to={`/games/${game.slug}`}
                              className="btn btn-sm bg-surface"
                              aria-label={`Play ${game.title}`}
                            >
                              <PlayIcon size={14} weight="fill" aria-hidden="true" />
                              Play
                            </Link>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="mt-6 flex flex-col gap-4 rounded-[1.5rem] border-2 border-dashed border-line-soft px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-xl text-sm leading-relaxed text-ink-soft">
                Your table is stored in this browser, so it follows this device and nothing else.
                Clearing site data resets every row.
              </p>
              <Link to="/games" className="btn btn-primary btn-sm shrink-0 self-start sm:self-auto">
                Back to all games
                <ArrowRightIcon size={15} weight="bold" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
