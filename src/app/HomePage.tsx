import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  CheckCircleIcon,
  ClockIcon,
  LockSimpleIcon,
  PlayIcon,
  SparkleIcon,
  TimerIcon,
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

export default function HomePage() {
  useEffect(() => {
    document.title = 'PokéArcade';
  }, []);

  const scores = useLocalScores();
  const played = scores
    ? GAMES.filter((game) => scores.records[RECORD_META[game.slug].key] > 0).length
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

  return (
    <>
      <SiteHeader />

      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden border-b-2 border-line">
          <div
            className="halftone animate-drift pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_82%)]"
            aria-hidden="true"
          />
          <div
            className="animate-float-slow pointer-events-none absolute -left-36 top-16 size-[22rem] rounded-full border-[3rem] border-brand/15"
            aria-hidden="true"
          />
          <div
            className="animate-float pointer-events-none absolute -right-24 bottom-[-8rem] size-[24rem] rounded-full border-[2.5rem] border-sun/30"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-[1240px] px-5 pb-14 pt-11 sm:px-8 lg:pb-20 lg:pt-16">
            <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-14">
              <div className="animate-fade-up">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="chip border-line bg-sun text-sun-ink">
                    <SparkleIcon size={13} weight="fill" aria-hidden="true" />
                    Fan-made arcade
                  </span>
                  <span className="pixel-label text-ink-faint">
                    Gen I–IX · {DEX_META.count.toLocaleString('en-US')} dex entries
                  </span>
                </div>

                <h1 className="mt-5 max-w-[13ch] font-display text-[3.35rem] font-extrabold leading-[0.88] tracking-tight text-ink sm:text-6xl lg:text-[5.1rem]">
                  Know your Pokédex{' '}
                  <span className="relative inline-block whitespace-nowrap">
                    <span className="relative z-10">by heart?</span>
                    <span
                      className="absolute inset-x-[-0.15rem] bottom-1 z-0 h-[38%] -rotate-1 bg-sun sm:bottom-2"
                      aria-hidden="true"
                    />
                  </span>
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
                  Seven fast mini-games built on the full National Dex. Call higher or lower, read
                  silhouettes, spot the impostor, crack the type chart, stack stats, solve a 3×3
                  grid and dive into the trench once a day.
                </p>
                <p className="mt-2.5 max-w-xl text-[15px] leading-relaxed text-ink-soft">
                  No sign-up, no downloads and no waiting room. Pick a game and play — every
                  personal best stays in this browser.
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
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

                <dl className="mt-9 grid max-w-xl grid-cols-3 divide-x-2 divide-line-soft overflow-hidden rounded-2xl border-2 border-line bg-surface/85">
                  {[
                    { value: DEX_META.count.toLocaleString('en-US'), label: 'Dex entries' },
                    { value: String(GAMES.length), label: 'Cabinets' },
                    { value: '0', label: 'Accounts' },
                  ].map((stat) => (
                    <div key={stat.label} className="flex flex-col-reverse px-3 py-3.5 sm:px-5">
                      <dt className="pixel-label mt-1.5 text-ink-faint">{stat.label}</dt>
                      <dd className="font-pixel text-[26px] font-bold leading-none text-ink sm:text-3xl">
                        {stat.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* Arcade pass */}
              <aside
                aria-labelledby="pass-title"
                className="animate-fade-up relative mx-auto w-full max-w-[30rem] overflow-hidden rounded-[1.85rem] border-2 border-line bg-night text-cream shadow-hard lg:mx-0 lg:max-w-none"
              >
                <div
                  className="pointer-events-none absolute inset-0 opacity-40"
                  style={{
                    backgroundImage:
                      'radial-gradient(rgba(255,255,255,0.16) 1.2px, transparent 1.2px)',
                    backgroundSize: '15px 15px',
                    maskImage: 'linear-gradient(to bottom, black, transparent 70%)',
                  }}
                  aria-hidden="true"
                />

                <div className="relative flex items-start justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-sun/70 bg-[#062335] px-2.5 py-1 font-pixel text-[10px] font-bold uppercase tracking-[0.12em] text-sun">
                      <span className="size-2 rounded-full bg-[#5eead4]" aria-hidden="true" />
                      Always open
                    </span>
                    <p className="mt-3 font-pixel text-[11px] font-bold uppercase tracking-[0.16em] text-cream/60">
                      PokéArcade · Local pass
                    </p>
                  </div>
                  <span className="rotate-6 rounded-lg border-2 border-sun/70 px-2.5 py-1 font-pixel text-[10px] font-bold uppercase tracking-[0.14em] text-sun">
                    Admit one
                  </span>
                </div>

                <div className="relative flex items-center gap-4 px-5 pb-5 pt-4 sm:gap-5 sm:px-6 sm:pb-6">
                  <span
                    className="poke-ball animate-float"
                    style={{ '--ball-size': '5.25rem' } as CSSProperties}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h2
                      id="pass-title"
                      className="font-display text-[30px] font-extrabold leading-[0.95] tracking-tight text-cream sm:text-[34px]"
                    >
                      Your arcade pass
                    </h2>
                    <p className="mt-1.5 text-sm leading-snug text-cream/75">
                      One browser, seven games and a record book that follows you between rounds.
                    </p>
                  </div>
                </div>

                <div className="relative mx-5 border-t-2 border-dashed border-cream/20 sm:mx-6" aria-hidden="true" />

                <div className="relative mt-5 rounded-t-[1.5rem] border-t-2 border-line bg-surface px-5 py-5 text-ink sm:px-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="pixel-label text-ink-faint">Today’s dive</span>
                      {diveUsedToday ? (
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-lg font-extrabold leading-tight text-ink">
                          <CheckCircleIcon
                            size={18}
                            weight="fill"
                            className="text-success"
                            aria-hidden="true"
                          />
                          Logged at{' '}
                          {formatRecordValue('poke-dive', daily?.depth ?? 0)}
                        </p>
                      ) : (
                        <p className="mt-1 flex items-center gap-1.5 font-display text-lg font-extrabold leading-tight text-ink">
                          <WavesIcon size={18} weight="bold" className="text-info" aria-hidden="true" />
                          Open below the surface
                        </p>
                      )}
                    </div>
                    <Link
                      to="/games/poke-dive"
                      className="btn btn-sm btn-primary"
                    >
                      {diveUsedToday ? 'View the log' : 'Start the dive'}
                      <ArrowRightIcon size={14} weight="bold" aria-hidden="true" />
                    </Link>
                  </div>

                  {diveUsedToday && (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-ink-faint">
                      <LockSimpleIcon size={13} weight="bold" aria-hidden="true" />
                      Next dive in {nextDiveIn}
                    </p>
                  )}

                  <div className="mt-4 border-t-2 border-line-soft pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="pixel-label text-ink-faint">Games played</span>
                      <span className="font-pixel text-lg font-bold leading-none text-ink">
                        {played === null ? (
                          <span className="skeleton inline-block h-4 w-12 align-middle" />
                        ) : (
                          <>
                            {played}
                            <span className="text-ink-faint"> / {GAMES.length}</span>
                          </>
                        )}
                      </span>
                    </div>
                    <div
                      className="mt-2 h-2.5 overflow-hidden rounded-full border-2 border-line bg-canvas"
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
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-faint">
                        <TimerIcon size={14} weight="bold" aria-hidden="true" />
                        {played === 0
                          ? 'Your record book is waiting for its first entry.'
                          : played === GAMES.length
                            ? 'Every game has a score. Clean sweep.'
                            : 'Beat a personal best to climb your table.'}
                      </span>
                      <Link
                        to="/leaderboard"
                        className="group inline-flex items-center gap-1 font-display text-sm font-bold text-ink underline-offset-4 hover:underline"
                      >
                        <TrophyIcon size={15} weight="bold" className="text-brand-strong" aria-hidden="true" />
                        Classification
                        <ArrowRightIcon
                          size={13}
                          weight="bold"
                          aria-hidden="true"
                          className="transition-transform duration-150 group-hover:translate-x-0.5"
                        />
                      </Link>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </section>

        {/* Ticker */}
        <div
          className="overflow-hidden border-b-2 border-line bg-night py-3 text-cream"
          aria-hidden="true"
        >
          <div className="animate-ticker flex w-max">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center gap-8 pr-8">
                {GAMES.map((game) => (
                  <span key={game.slug} className="inline-flex shrink-0 items-center gap-8">
                    <span className="inline-flex items-center gap-2.5 font-pixel text-sm font-semibold uppercase tracking-[0.1em] sm:text-base">
                      <span
                        className="size-2.5 rounded-full border border-cream/40"
                        style={{ backgroundColor: game.hex }}
                      />
                      {game.title}
                    </span>
                    <span className="font-pixel text-base text-sun">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Cabinet index */}
        <section aria-labelledby="home-cabinets-title" className="relative">
          <div
            className="dot-grid pointer-events-none absolute inset-0 opacity-70"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-[1240px] px-5 py-14 sm:px-8 lg:py-20">
            <div className="grid gap-9 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
              <div className="lg:sticky lg:top-28 lg:self-start">
                <span className="pixel-label text-brand-strong">Pick your next game</span>
                <h2
                  id="home-cabinets-title"
                  className="mt-2 max-w-[14ch] font-display text-4xl font-extrabold leading-[0.95] tracking-tight text-ink sm:text-5xl"
                >
                  Seven ways to prove your Pokédex memory.
                </h2>
                <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-soft sm:text-base">
                  From ten-second gut calls to three-minute logic grids, every game draws from the
                  full {DEX_META.count.toLocaleString('en-US')}-entry dex and remembers your best
                  run on this device.
                </p>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:flex-col">
                  <Link to="/games" className="btn btn-primary">
                    <PlayIcon size={18} weight="fill" aria-hidden="true" />
                    Browse every game
                  </Link>
                  <Link to="/leaderboard" className="btn bg-surface">
                    <TrophyIcon size={17} weight="bold" aria-hidden="true" />
                    View the classification table
                  </Link>
                </div>

                <div className="mt-8 hidden items-center gap-2.5 rounded-2xl border-2 border-dashed border-line-soft bg-surface/60 px-4 py-3 lg:flex">
                  <ClockIcon size={18} weight="bold" className="shrink-0 text-ink-faint" aria-hidden="true" />
                  <p className="text-sm font-semibold leading-snug text-ink-soft">
                    Short on time? A full dive takes under three minutes.
                  </p>
                </div>
              </div>

              <ol className="grid gap-3">
                {GAMES.map((game, index) => {
                  const GameIcon = game.icon;
                  const best = scores ? scores.records[RECORD_META[game.slug].key] : null;
                  return (
                    <li key={game.slug} className="animate-fade-up" style={{ animationDelay: `${index * 55}ms` }}>
                      <Link
                        to={`/games/${game.slug}`}
                        className="home-index-row group flex items-center gap-3.5 overflow-hidden rounded-2xl border-2 border-line bg-surface py-3.5 pl-5 pr-4 text-ink no-underline sm:gap-4 sm:pl-6 sm:pr-5"
                        style={{ '--row-accent': game.hex } as CSSProperties}
                      >
                        <span className="w-6 shrink-0 font-pixel text-lg font-bold leading-none text-ink-faint">
                          {game.number}
                        </span>
                        <span
                          className={`icon-wiggle flex size-11 shrink-0 items-center justify-center rounded-2xl border-2 border-line shadow-hard-sm sm:size-12 ${game.accent}`}
                          aria-hidden="true"
                        >
                          <GameIcon size={22} weight="bold" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                            <span className="font-display text-xl font-extrabold leading-tight tracking-tight text-ink sm:text-[22px]">
                              {game.title}
                            </span>
                            <span className="pixel-label hidden text-ink-faint sm:inline">
                              {game.meta}
                            </span>
                          </span>
                          <span className="mt-0.5 block text-sm font-semibold leading-snug text-ink-soft">
                            {game.blurb}
                          </span>
                        </span>
                        {best !== null && (
                          <span className="hidden shrink-0 items-center gap-1.5 rounded-xl border-2 border-line-soft bg-canvas px-2.5 py-1.5 font-pixel text-xs font-bold leading-none text-ink-soft md:inline-flex">
                            <TrophyIcon
                              size={13}
                              weight="bold"
                              className="text-brand-strong"
                              aria-hidden="true"
                            />
                            {best > 0 ? formatRecordValue(game.slug, best) : '—'}
                          </span>
                        )}
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-line bg-surface-2 text-ink transition-[transform,background-color,color] duration-150 group-hover:-rotate-45 group-hover:bg-night group-hover:text-sun">
                          <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>

        {/* Record book CTA */}
        <section className="relative overflow-hidden border-t-2 border-line bg-night text-cream">
          <div
            className="halftone pointer-events-none absolute inset-0 opacity-35 [mask-image:linear-gradient(to_right,black,transparent_78%)]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -right-20 -top-32 size-[24rem] rounded-full border-[3.2rem] border-brand/70"
            aria-hidden="true"
          />
          <div className="relative mx-auto flex max-w-[1240px] flex-col gap-8 px-5 py-12 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:py-16">
            <div className="max-w-2xl">
              <span className="chip border-transparent bg-sun text-sun-ink">
                <TrophyIcon size={14} weight="fill" aria-hidden="true" />
                Your record book
              </span>
              <h2 className="mt-4 font-display text-4xl font-extrabold leading-[0.95] tracking-tight sm:text-5xl">
                Every run earns a line in your{' '}
                <span className="text-sun">classification.</span>
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-cream/75">
                Your personal bests and top-five runs live in one table across all seven games.
                Everything is saved in this browser and updates the moment a run ends.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
              <Link to="/leaderboard" className="btn btn-sun">
                <TrophyIcon size={18} weight="bold" aria-hidden="true" />
                Open the classification table
              </Link>
              <Link
                to="/games"
                className="btn border-[#111827] bg-cream text-[#111827]"
              >
                Find a game to beat
                <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
