import { Link } from 'react-router-dom';
import { ArrowRightIcon, TrophyIcon } from '@phosphor-icons/react';
import { GAMES } from '@/app/games';
import { RECORD_META, formatRecordValue } from '@/app/gameScores';
import { useLocalScores } from '@/app/useLocalScores';

const RANK_STYLES = [
  'border-line bg-sun text-sun-ink',
  'border-line bg-surface-2 text-ink',
  'border-line bg-canvas text-ink-soft',
];

/**
 * Local leaderboard: one card per cabinet, each showing its top five runs (or
 * the cumulative solved total for Pokédoku). Everything lives in localStorage.
 */
export default function Leaderboard() {
  const scores = useLocalScores();

  return (
    <section id="leaderboard" className="scroll-mt-24">
      <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 lg:py-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="pixel-label text-brand-strong">Hall of fame</span>
            <h2
              id="leaderboard-title"
              className="mt-2 font-display text-4xl font-extrabold leading-[0.98] tracking-tight text-ink sm:text-5xl"
            >
              Local leaderboards.
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-ink-soft sm:text-right">
            The top runs for every cabinet, stored in this browser. Beat a score and the board
            updates. Clear your browser data and the records reset.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {GAMES.map((game) => {
            const GameIcon = game.icon;
            const meta = RECORD_META[game.slug];
            const headingId = `leaderboard-${game.slug}`;
            const entries = scores ? scores.leaderboard[meta.key] : null;
            const isCumulative = game.slug === 'pokedoku';
            const cumulativeValue = scores ? scores.records[meta.key] : 0;

            return (
              <article
                key={game.slug}
                aria-labelledby={headingId}
                className="panel flex flex-col overflow-hidden"
              >
                <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-3">
                  <span className={`chip border-transparent ${game.accent}`}>Game {game.number}</span>
                  <span className="pixel-label text-ink-faint">
                    {isCumulative ? 'Cumulative' : 'Top 5 runs'}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-line ${game.accent}`}
                      aria-hidden="true"
                    >
                      <GameIcon size={20} weight="bold" />
                    </span>
                    <div className="min-w-0">
                      <h3
                        id={headingId}
                        className="font-display text-xl font-extrabold leading-tight tracking-tight text-ink"
                      >
                        {game.title}
                      </h3>
                      <p className="pixel-label mt-0.5 text-ink-faint">{meta.label}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex-1">
                    {entries === null ? (
                      <div className="space-y-2" aria-hidden="true">
                        <div className="skeleton h-9 w-full rounded-xl" />
                        <div className="skeleton h-9 w-full rounded-xl" />
                        <div className="skeleton h-9 w-full rounded-xl" />
                      </div>
                    ) : isCumulative ? (
                      cumulativeValue > 0 ? (
                        <div className="flex items-baseline justify-between gap-3 rounded-2xl border-2 border-line bg-canvas px-4 py-3">
                          <span className="pixel-label text-ink-faint">Grids solved</span>
                          <span className="font-pixel text-3xl font-bold leading-none text-ink">
                            {cumulativeValue}
                          </span>
                        </div>
                      ) : (
                        <div className="flex h-full min-h-[7.25rem] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line-soft bg-canvas/60 px-4 py-5 text-center">
                          <TrophyIcon size={22} weight="bold" className="text-ink-faint" aria-hidden="true" />
                          <p className="text-sm font-semibold leading-snug text-ink-soft">
                            No grids solved yet. Complete a 3×3 grid to start your count.
                          </p>
                        </div>
                      )
                    ) : entries.length === 0 ? (
                      <div className="flex h-full min-h-[7.25rem] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line-soft bg-canvas/60 px-4 py-5 text-center">
                        <TrophyIcon size={22} weight="bold" className="text-ink-faint" aria-hidden="true" />
                        <p className="text-sm font-semibold leading-snug text-ink-soft">
                          No runs yet. Play a round to claim first place on this device.
                        </p>
                      </div>
                    ) : (
                      <ol className="space-y-2" aria-label={`${game.title} top runs`}>
                        {entries.map((score, index) => (
                          <li
                            key={`${score}-${index}`}
                            className={`flex items-center justify-between gap-3 rounded-xl border-2 px-3 py-1.5 ${
                              index === 0
                                ? 'border-line bg-sun text-sun-ink'
                                : 'border-line-soft bg-canvas text-ink'
                            }`}
                          >
                            <span
                              className={`inline-flex size-6 shrink-0 items-center justify-center rounded-lg border-2 font-pixel text-xs font-bold leading-none ${
                                RANK_STYLES[Math.min(index, RANK_STYLES.length - 1)]
                              }`}
                              aria-label={`Rank ${index + 1}`}
                            >
                              {index + 1}
                            </span>
                            <span className="font-pixel text-lg font-bold leading-none">
                              {formatRecordValue(game.slug, score)}
                            </span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t-2 border-line-soft pt-3.5">
                    <span className="text-sm font-semibold text-ink-soft">
                      {isCumulative
                        ? cumulativeValue > 0
                          ? `${cumulativeValue} solved on this device`
                          : 'Solve a grid to begin'
                        : entries && entries.length > 0
                          ? `Best: ${formatRecordValue(game.slug, entries[0])}`
                          : 'No record yet'}
                    </span>
                    <Link
                      to={`/games/${game.slug}`}
                      className="group inline-flex items-center gap-1.5 font-display text-sm font-bold text-ink underline-offset-4 hover:underline"
                    >
                      Play
                      <ArrowRightIcon
                        size={14}
                        weight="bold"
                        aria-hidden="true"
                        className="transition-transform duration-150 group-hover:translate-x-0.5"
                      />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
