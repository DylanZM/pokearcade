import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  PlayIcon,
  SparkleIcon,
  SquaresFourIcon,
  TrophyIcon,
  WavesIcon,
} from '@phosphor-icons/react';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import { DEX_META } from '@/lib/pokemon';
import { STORAGE_KEYS, readRaw } from '@/lib/storage';
import {
  formatCountdown,
  isDailyDiveUsed,
  msUntilNextLocalMidnight,
  parseDailyDive,
  type DailyDiveRecord,
} from '@/components/games/poke-dive/daily';
import { GAMES } from './games';
import { RECORD_META, formatRecordValue } from './gameScores';
import { useLocalScores } from './useLocalScores';

function accentStyle(accent: string, ink: string, delay = 0): CSSProperties {
  return {
    '--game-accent': accent,
    '--game-accent-ink': ink,
    animationDelay: `${delay}ms`,
  } as CSSProperties;
}

export default function HomePage() {
  useEffect(() => {
    document.title = 'PokéArcade';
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

  const [now, setNow] = useState(() => new Date());
  const [daily, setDaily] = useState<DailyDiveRecord | null>(null);

  useEffect(() => {
    const sync = () => {
      setNow(new Date());
      setDaily(parseDailyDive(readRaw(STORAGE_KEYS.pokeDiveDaily)));
    };
    sync();
    const interval = window.setInterval(sync, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const diveUsedToday = isDailyDiveUsed(daily, now);
  const nextDiveIn = formatCountdown(msUntilNextLocalMidnight(now));
  const dailyDepth = daily?.depth ?? 0;

  return (
    <>
      <SiteHeader />

      <main id="main">
        {/* Hero */}
        <section className="home-hero" aria-labelledby="home-title">
          <div className="home-hero__inner">
            <div className="home-hero__lead animate-fade-up">
              <span className="chip home-hero__chip">
                <SparkleIcon size={13} weight="fill" aria-hidden="true" />
                Fan-made arcade
              </span>

              <h1 id="home-title" className="home-title">
                Know your Pokédex <mark>by heart?</mark>
              </h1>

              <p className="home-copy">
                Seven fast mini-games built on the full National Dex. Call higher or lower, read
                silhouettes, spot the impostor, crack the type chart, stack stats, solve a 3×3
                grid and dive into the trench once a day.
              </p>
              <p className="home-copy home-copy--small">
                No sign-up, no downloads and no waiting room. Pick a game and play — every
                personal best stays in this browser.
              </p>

              <div className="home-actions">
                <Link to="/games" className="btn btn-primary px-6 text-lg">
                  <PlayIcon size={19} weight="fill" aria-hidden="true" />
                  Browse all seven games
                </Link>
                <Link to="/games/poke-dive" className="btn bg-surface">
                  <WavesIcon size={18} weight="bold" aria-hidden="true" />
                  Today’s Poké Dive
                  <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <dl className="home-hero__stats animate-fade-up" style={{ animationDelay: '90ms' }}>
              <div className="home-hero__stat">
                <dt>Dex entries</dt>
                <dd>{DEX_META.count.toLocaleString('en-US')}</dd>
              </div>
              <div className="home-hero__stat">
                <dt>Cabinets</dt>
                <dd>{GAMES.length}</dd>
              </div>
              <div className="home-hero__stat">
                <dt>Games played</dt>
                <dd>{played === null ? '—' : `${played}/${GAMES.length}`}</dd>
              </div>
              <div className="home-hero__stat">
                <dt>Accounts</dt>
                <dd>0</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Diagonal bands */}
        <section aria-label="Explore PokéArcade">
          <div className="cabinet-board home-board">
            <div className="cabinet-stack">
              <Link
                to="/games"
                className="cabinet-row home-band group animate-fade-up"
                style={accentStyle('#d92d2d', '#fff8f0', 40)}
              >
                <span className="cabinet-row__inner home-band__inner">
                  <span className="cabinet-row__icon" aria-hidden="true">
                    <SquaresFourIcon size={30} weight="bold" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="home-band__eyebrow pixel-label">All cabinets</span>
                    <span className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="cabinet-row__title">Games</span>
                      <span className="cabinet-row__meta pixel-label">
                        {played === null
                          ? `${GAMES.length} cabinets`
                          : `${played} of ${GAMES.length} played`}
                      </span>
                    </span>
                    <span className="cabinet-row__desc home-band__desc">
                      Seven cabinets, seven rhythms — open one to read the rules and start a
                      round.
                    </span>
                  </span>
                  <span className="cabinet-row__arrow" aria-hidden="true">
                    <ArrowRightIcon size={20} weight="bold" />
                  </span>
                </span>
              </Link>

              <Link
                to="/games/poke-dive"
                className="cabinet-row home-band group animate-fade-up"
                style={accentStyle('#38bdf8', '#041826', 120)}
              >
                <span className="cabinet-row__inner home-band__inner">
                  <span className="cabinet-row__icon" aria-hidden="true">
                    <WavesIcon size={30} weight="bold" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="home-band__eyebrow pixel-label">Daily dive</span>
                    <span className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="cabinet-row__title">Poké Dive</span>
                      <span className="cabinet-row__meta pixel-label">
                        {diveUsedToday
                          ? `Logged today · next in ${nextDiveIn}`
                          : 'Open today'}
                      </span>
                    </span>
                    <span className="cabinet-row__desc home-band__desc">
                      {diveUsedToday
                        ? `Today’s dive reached ${formatRecordValue('poke-dive', dailyDepth)}. One descent each local day — come back after midnight for another.`
                        : 'One daily descent, seven prompts and twenty seconds each. Rarer picks sink deeper — start before midnight.'}
                    </span>
                  </span>
                  <span className="cabinet-row__arrow" aria-hidden="true">
                    <ArrowRightIcon size={20} weight="bold" />
                  </span>
                </span>
              </Link>

              <Link
                to="/leaderboard"
                className="cabinet-row home-band group animate-fade-up"
                style={accentStyle('#5b8def', '#081736', 200)}
              >
                <span className="cabinet-row__inner home-band__inner">
                  <span className="cabinet-row__icon" aria-hidden="true">
                    <TrophyIcon size={30} weight="bold" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="home-band__eyebrow pixel-label">
                      Local classification
                    </span>
                    <span className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="cabinet-row__title">Leaderboard</span>
                      <span className="cabinet-row__meta pixel-label">
                        {played === null || runsOnBoard === null
                          ? 'Saved in this browser'
                          : `${played}/${GAMES.length} played · ${runsOnBoard} runs`}
                      </span>
                    </span>
                    <span className="cabinet-row__desc home-band__desc">
                      Every personal best and top-five run lives in one table — stored in this
                      browser and updated the moment a run ends.
                    </span>
                  </span>
                  <span className="cabinet-row__arrow" aria-hidden="true">
                    <ArrowRightIcon size={20} weight="bold" />
                  </span>
                </span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
