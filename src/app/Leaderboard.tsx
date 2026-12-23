import { Link } from 'react-router-dom';
import { ArrowRightIcon } from '@phosphor-icons/react';
import { GAMES } from '@/app/games';
import { RECORD_META, formatRecordValue } from '@/app/gameScores';
import { useLocalScores } from '@/app/useLocalScores';

/**
 * Local leaderboard: one row per cabinet with its best run and top five scores
 * (or the cumulative solved total for Pokédoku). Everything lives in localStorage.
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
            Your best runs for every cabinet, stored in this browser. Beat a score and the board
            updates. Clear your browser data and the records reset.
          </p>
        </div>

        <div className="panel mt-8 overflow-hidden">
          <div className="hidden items-center gap-5 border-b-2 border-line bg-surface-2/70 px-6 py-2.5 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.6fr)_minmax(0,1.7fr)_auto]">
            <span className="pixel-label text-ink-faint">Cabinet</span>
            <span className="pixel-label text-ink-faint">Best</span>
            <span className="pixel-label text-ink-faint">Run history</span>
            <span className="pixel-label text-right text-ink-faint">Play</span>
          </div>

          <ol className="divide-y-2 divide-line-soft">
            {GAMES.map((game) => {
              const meta = RECORD_META[game.slug];
              const headingId = `leaderboard-${game.slug}`;
              const isCumulative = game.slug === 'pokedoku';
              const entries = scores ? scores.leaderboard[meta.key] : null;
              const cumulativeValue = scores ? scores.records[meta.key] : 0;
              const best = entries && entries.length > 0 ? entries[0] : null;

              return (
                <li key={game.slug} aria-labelledby={headingId} className="px-5 py-4 lg:px-6">
                  <div className="flex flex-col gap-2.5 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.6fr)_minmax(0,1.7fr)_auto] lg:items-center lg:gap-5">
                    <div className="flex items-center justify-between gap-4 lg:contents">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg border-2 border-line font-pixel text-xs font-bold leading-none ${game.accent}`}
                          aria-hidden="true"
                        >
                          {game.number}
                        </span>
                        <div className="min-w-0">
                          <h3
                            id={headingId}
                            className="font-display text-lg font-extrabold leading-tight tracking-tight text-ink"
                          >
                            {game.title}
                          </h3>
                          <p className="pixel-label mt-0.5 text-ink-faint">{meta.label}</p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right lg:text-left">
                        <span className="pixel-label block text-ink-faint lg:hidden">
                          {isCumulative ? 'Solved' : meta.label}
                        </span>
                        {scores === null ? (
                          <span className="skeleton inline-block h-5 w-14 align-middle" />
                        ) : (
                          <span className="font-pixel text-xl font-bold leading-none text-ink">
                            {best !== null ? formatRecordValue(game.slug, best) : '—'}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 lg:contents">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="pixel-label mr-1 text-ink-faint lg:hidden">
                          {isCumulative ? 'Total' : 'Top runs'}
                        </span>
                        {scores === null ? (
                          <span className="skeleton inline-block h-6 w-32" />
                        ) : isCumulative ? (
                          <span className="text-sm font-semibold text-ink-soft">
                            {cumulativeValue > 0
                              ? 'Cumulative count on this device'
                              : 'No grids solved yet'}
                          </span>
                        ) : entries && entries.length > 0 ? (
                          <ol
                            className="flex flex-wrap items-center gap-1.5"
                            aria-label={`${game.title} top runs`}
                          >
                            {entries.map((score, index) => (
                              <li
                                key={`${score}-${index}`}
                                className={`inline-flex items-center rounded-lg border-2 px-2 py-1 font-pixel text-[13px] font-bold leading-none ${
                                  index === 0
                                    ? 'border-line bg-sun text-sun-ink'
                                    : 'border-line-soft bg-canvas text-ink-soft'
                                }`}
                              >
                                <span className="sr-only">Rank {index + 1}: </span>
                                {formatRecordValue(game.slug, score)}
                              </li>
                            ))}
                          </ol>
                        ) : (
                          <span className="text-sm font-semibold text-ink-faint">No runs yet</span>
                        )}
                      </div>

                      <Link
                        to={`/games/${game.slug}`}
                        className="group inline-flex shrink-0 items-center gap-1.5 font-display text-sm font-bold text-ink underline-offset-4 hover:underline lg:hidden"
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

                    <Link
                      to={`/games/${game.slug}`}
                      className="group hidden items-center gap-1.5 font-display text-sm font-bold text-ink underline-offset-4 hover:underline lg:inline-flex lg:justify-end"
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
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
