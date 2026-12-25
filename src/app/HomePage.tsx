import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  CaretDownIcon,
  LightningIcon,
  PlayIcon,
  SparkleIcon,
  SquaresFourIcon,
  TrophyIcon,
  WavesIcon,
} from '@phosphor-icons/react';
import SiteHeader from '@/components/site/SiteHeader';
import { DEX_META, baseUrl } from '@/lib/pokemon';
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
import { useLaunchNavigation } from './useLaunchNavigation';

const HOME_FAQ = [
  {
    question: 'Are the questions always the same?',
    answer:
      'No. There is no fixed question bank. Every round is built live at random in your browser from the local dex snapshot, so prompts change each time you play. With a finite pool, an old prompt can come back eventually.',
  },
  {
    question: 'Do I need an account?',
    answer:
      'No sign-up, no email, no server. Your personal bests and top-five runs are saved in this browser only.',
  },
  {
    question: 'How is Poké Dive different?',
    answer:
      'It is the one daily mode. You get one dive of seven prompts per local day, and the prompts are random for each dive — not shared between players.',
  },
  {
    question: 'Where do the sprites come from?',
    answer:
      'Sprites load from the public PokeAPI sprite mirror, while stats, types and Pokédex notes ship as static JSON files with the site.',
  },
] as const;

const HOME_STEPS = [
  {
    title: 'Choose a cabinet',
    copy: 'Seven quick games, from streaks and clues to a daily descent. No sign-up or setup.',
    theme: 'hl',
    icon: SquaresFourIcon,
  },
  {
    title: 'Read the prompt',
    copy: 'Silhouettes, stats, types or logic — every round is drawn fresh from the full dex.',
    theme: 'wit',
    icon: LightningIcon,
  },
  {
    title: 'Set your record',
    copy: 'Finish a run and your best score lands on the local leaderboard straight away.',
    theme: 'imp',
    icon: TrophyIcon,
  },
] as const;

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
  const base = baseUrl();
  const { launching, launch } = useLaunchNavigation();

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

  const nextUp = scores
    ? (GAMES.find((game) => scores.records[RECORD_META[game.slug].key] === 0) ??
      GAMES[GAMES.length - 1])
    : GAMES[0];

  const [openFaq, setOpenFaq] = useState<number | null>(0);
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
                <Link
                  to="/games"
                  onClick={(event) => launch(event, '/games', 'hero-games')}
                  className={`btn btn-primary px-6 text-lg ${
                    launching === 'hero-games' ? 'is-launching' : ''
                  }`}
                >
                  <PlayIcon size={19} weight="fill" aria-hidden="true" />
                  Browse all seven games
                </Link>
                <Link
                  to="/games/poke-dive"
                  onClick={(event) => launch(event, '/games/poke-dive', 'hero-dive')}
                  className={`btn bg-surface ${launching === 'hero-dive' ? 'is-launching' : ''}`}
                >
                  <WavesIcon size={18} weight="bold" aria-hidden="true" />
                  Today’s Poké Dive
                  <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div
              className="home-hero__art animate-fade-up"
              style={{ animationDelay: '120ms' }}
              aria-hidden="true"
            >
              <span className="home-hero__orbit" />
              <img
                src={`${base}favicon.svg`}
                width={190}
                height={190}
                alt=""
                className="home-hero__logo"
              />
              {GAMES.map((game, index) => {
                const GameIcon = game.icon;
                return (
                  <span
                    key={game.slug}
                    className={`home-hero__sticker game-theme-${game.theme} home-hero__sticker--${index + 1}`}
                    style={{ animationDelay: `${index * 280}ms` }}
                  >
                    <GameIcon size={26} weight="bold" />
                  </span>
                );
              })}
              <SparkleIcon
                className="home-hero__spark home-hero__spark--1"
                size={30}
                weight="fill"
              />
              <SparkleIcon
                className="home-hero__spark home-hero__spark--2"
                size={19}
                weight="fill"
              />
            </div>
          </div>
        </section>

        {/* Game-name marquee */}
        <div className="home-ticker" role="presentation">
          <div className="home-ticker__track">
            {[0, 1].map((copy) => (
              <div className="home-ticker__group" key={copy} aria-hidden="true">
                {GAMES.map((game) => (
                  <span className="home-ticker__item" key={`${copy}-${game.slug}`}>
                    <span
                      className={`home-ticker__dot game-theme-${game.theme}`}
                      aria-hidden="true"
                    />
                    {game.title}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Diagonal bands */}
        <section aria-label="Explore PokéArcade">
          <div className="cabinet-board home-board">
            <div className="cabinet-stack">
              <Link
                to="/games"
                onClick={(event) => launch(event, '/games', 'games')}
                className={`cabinet-row home-band group animate-fade-up ${
                  launching === 'games' ? 'is-launching' : ''
                }`}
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
                onClick={(event) => launch(event, '/games/poke-dive', 'poke-dive')}
                className={`cabinet-row home-band group animate-fade-up ${
                  launching === 'poke-dive' ? 'is-launching' : ''
                }`}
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
                onClick={(event) => launch(event, '/leaderboard', 'leaderboard')}
                className={`cabinet-row home-band group animate-fade-up ${
                  launching === 'leaderboard' ? 'is-launching' : ''
                }`}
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

        {/* Your arcade card */}
        <section className="home-card" aria-labelledby="home-card-title">
          <div className="home-card__inner">
            <div className="home-card__ticket animate-fade-up">
              <div className="home-card__copy">
                <span className="pixel-label text-ink-faint">Your arcade card</span>
                <h2 id="home-card-title" className="home-card__title">
                  {played === null
                    ? 'Loading your card…'
                    : played === 0
                      ? 'Your card is still blank.'
                      : `${played} of ${GAMES.length} cabinets stamped.`}
                </h2>
                <p className="home-card__text">
                  {played === 0
                    ? 'Play one round and your first stamp lands here. Every record stays in this browser.'
                    : `You have ${runsOnBoard ?? 0} runs on the board. Next up: ${nextUp.title}.`}
                </p>
                <div className="home-card__actions">
                  <Link
                    to={`/games/${nextUp.slug}`}
                    onClick={(event) =>
                      launch(event, `/games/${nextUp.slug}`, `card-${nextUp.slug}`)
                    }
                    className={`btn btn-primary btn-sm ${
                      launching === `card-${nextUp.slug}` ? 'is-launching' : ''
                    }`}
                  >
                    <PlayIcon size={15} weight="fill" aria-hidden="true" />
                    Play {nextUp.title}
                  </Link>
                  <Link
                    to="/leaderboard"
                    onClick={(event) => launch(event, '/leaderboard', 'card-leaderboard')}
                    className={`btn bg-surface btn-sm ${
                      launching === 'card-leaderboard' ? 'is-launching' : ''
                    }`}
                  >
                    <TrophyIcon size={15} weight="bold" aria-hidden="true" />
                    Open table
                  </Link>
                </div>
              </div>

              <ol className="home-card__stamps" aria-label="Cabinets played">
                {GAMES.map((game) => {
                  const GameIcon = game.icon;
                  const hasRecord = scores
                    ? scores.records[RECORD_META[game.slug].key] > 0
                    : false;
                  return (
                    <li
                      key={game.slug}
                      className={`home-stamp game-theme-${game.theme} ${
                        hasRecord ? 'is-stamped' : ''
                      }`}
                      title={game.title}
                    >
                      <GameIcon size={18} weight="bold" aria-hidden="true" />
                      <span className="sr-only">
                        {game.title}: {hasRecord ? 'played' : 'not played yet'}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="home-section" aria-labelledby="home-how-title">
          <div className="home-section__inner">
            <div className="home-section__head animate-fade-up">
              <span className="pixel-label text-ink-faint">How it works</span>
              <h2 id="home-how-title" className="home-section__title">
                Pick up. Play. <mark>Beat your best.</mark>
              </h2>
            </div>

            <ol className="home-steps">
              {HOME_STEPS.map((step, index) => {
                const StepIcon = step.icon;
                return (
                  <li
                    key={step.title}
                    className={`home-step game-theme-${step.theme} animate-fade-up`}
                    style={{ animationDelay: `${index * 70}ms` }}
                  >
                    <span className="home-step__num pixel-label">0{index + 1}</span>
                    <span className="home-step__icon" aria-hidden="true">
                      <StepIcon size={22} weight="bold" />
                    </span>
                    <h3 className="home-step__title">{step.title}</h3>
                    <p className="home-step__copy">{step.copy}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Under the hood */}
        <section className="home-under" aria-labelledby="home-under-title">
          <div className="home-under__inner">
            <div className="home-under__copy animate-fade-up">
              <span className="pixel-label home-under__eyebrow">Under the hood</span>
              <h2 id="home-under-title" className="home-under__title">
                Fresh prompts, <mark>not a fixed quiz.</mark>
              </h2>
              <p>
                There is no pre-written question bank and no server. Each round is built live in
                your browser from a local snapshot of {DEX_META.count.toLocaleString('en-US')}{' '}
                Pokémon entries — pick a game and every prompt is drawn on the spot.
              </p>
            </div>

            <dl className="home-stats animate-fade-up" style={{ animationDelay: '90ms' }}>
              <div className="home-stat">
                <dt>Dex entries</dt>
                <dd>{DEX_META.count.toLocaleString('en-US')}</dd>
              </div>
              <div className="home-stat">
                <dt>Mini-games</dt>
                <dd>{GAMES.length}</dd>
              </div>
              <div className="home-stat">
                <dt>Types</dt>
                <dd>18</dd>
              </div>
              <div className="home-stat">
                <dt>Accounts</dt>
                <dd>0</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* FAQ */}
        <section className="home-section home-faq" aria-labelledby="home-faq-title">
          <div className="home-section__inner">
            <div className="home-section__head animate-fade-up">
              <span className="pixel-label text-ink-faint">Good to know</span>
              <h2 id="home-faq-title" className="home-section__title">
                Before you <mark>press start.</mark>
              </h2>
            </div>

            <div className="home-faq__list animate-fade-up" style={{ animationDelay: '80ms' }}>
              {HOME_FAQ.map((item, index) => {
                const isOpen = openFaq === index;
                const panelId = `home-faq-panel-${index}`;
                return (
                  <div key={item.question} className={`home-faq__item ${isOpen ? 'is-open' : ''}`}>
                    <h3 className="home-faq__heading">
                      <button
                        type="button"
                        className="home-faq__trigger"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenFaq(isOpen ? null : index)}
                      >
                        <span>{item.question}</span>
                        <span className="home-faq__icon" aria-hidden="true">
                          <CaretDownIcon size={18} weight="bold" />
                        </span>
                      </button>
                    </h3>
                    <div id={panelId} className="home-faq__panel" hidden={!isOpen}>
                      <p className="home-faq__answer">{item.answer}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Closing call to action */}
        <section className="home-cta" aria-labelledby="home-cta-title">
          <div className="home-cta__inner">
            <div className="home-cta__panel animate-fade-up">
              <div>
                <span className="pixel-label text-ink-faint">Seven cabinets open</span>
                <h2 id="home-cta-title" className="home-cta__title">
                  Your Pokédex is waiting.
                </h2>
              </div>
              <div className="home-cta__actions">
                <Link
                  to="/games"
                  onClick={(event) => launch(event, '/games', 'cta-games')}
                  className={`btn btn-primary ${
                    launching === 'cta-games' ? 'is-launching' : ''
                  }`}
                >
                  <PlayIcon size={17} weight="fill" aria-hidden="true" />
                  Browse all games
                </Link>
                <Link
                  to="/leaderboard"
                  onClick={(event) => launch(event, '/leaderboard', 'cta-leaderboard')}
                  className={`btn bg-surface ${
                    launching === 'cta-leaderboard' ? 'is-launching' : ''
                  }`}
                >
                  <TrophyIcon size={17} weight="bold" aria-hidden="true" />
                  Leaderboard
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
