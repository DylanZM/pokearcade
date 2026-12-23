import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Icon } from '@phosphor-icons/react';
import {
  ArrowRightIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ClockIcon,
  GaugeIcon,
  ListChecksIcon,
  MagnifyingGlassIcon,
  PlayIcon,
  SquaresFourIcon,
  TargetIcon,
  TrophyIcon,
} from '@phosphor-icons/react';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import TypeBadge from '@/components/ui/TypeBadge';
import { getHubRecords, type HubRecords } from '@/lib/records';

interface GameCard {
  to: string;
  number: string;
  meta: string;
  title: string;
  description: string;
  icon: Icon;
  accent: string;
  recordKey: keyof HubRecords;
  recordLabel: string;
}

const GAMES: GameCard[] = [
  {
    to: '/games/higher-or-lower',
    number: '01',
    meta: 'Endless streak',
    title: 'Higher or Lower',
    description:
      'Two Pokémon, one stat. Call it higher, equal or lower and keep the streak alive.',
    icon: TargetIcon,
    accent: 'bg-[#F5C542] text-[#221900]',
    recordKey: 'higherLower',
    recordLabel: 'Best streak',
  },
  {
    to: '/games/whos-that-pokemon',
    number: '02',
    meta: 'Ten rounds',
    title: 'Who’s That Pokémon?',
    description:
      'Name the Pokémon from a silhouette, base stats, a redacted Pokédex entry or a pixelated sprite.',
    icon: MagnifyingGlassIcon,
    accent: 'bg-[#5B8DEF] text-[#091630]',
    recordKey: 'whoIsThat',
    recordLabel: 'Best score',
  },
  {
    to: '/games/impostor',
    number: '03',
    meta: 'Odd one out',
    title: 'The Impostor',
    description:
      'Four Pokémon, one rule, ten seconds. Spot the one that does not belong before the timer runs out.',
    icon: SquaresFourIcon,
    accent: 'bg-[#34D399] text-[#05271C]',
    recordKey: 'impostor',
    recordLabel: 'Best streak',
  },
  {
    to: '/games/type-quiz',
    number: '04',
    meta: '60-second sprint',
    title: 'Type Quiz',
    description:
      'How effective is it? Pick the exact multiplier for single- and dual-type defenders.',
    icon: ChartBarIcon,
    accent: 'bg-[#F472B6] text-[#3A0A22]',
    recordKey: 'typeQuiz',
    recordLabel: 'Best hits',
  },
  {
    to: '/games/stat-stack',
    number: '05',
    meta: 'Order by stat',
    title: 'Stat Stack',
    description:
      'Four Pokémon, one stat. Tap them from lowest to highest value without losing all three lives.',
    icon: GaugeIcon,
    accent: 'bg-[#A78BFA] text-[#1E1245]',
    recordKey: 'statStack',
    recordLabel: 'Best rounds',
  },
];

const TICKER_ITEMS = [
  'Higher or Lower',
  'Who’s That Pokémon?',
  'The Impostor',
  'Type Quiz',
  'Stat Stack',
];

const TYPE_ANSWERS = [
  { label: 'x0', name: 'No effect' },
  { label: 'x0.25', name: 'Double resist' },
  { label: 'x0.5', name: 'Resists' },
  { label: 'x1', name: 'Neutral' },
  { label: 'x2', name: 'Weak' },
  { label: 'x4', name: 'Double weak' },
];

const STEPS = [
  {
    number: '01',
    title: 'Pick a cabinet',
    body: 'Five mini-games, each one tests a different corner of your Pokédex memory.',
    icon: PlayIcon,
  },
  {
    number: '02',
    title: 'Play in your browser',
    body: 'No account, no install. Every game loads the National Dex and starts in seconds.',
    icon: ClockIcon,
  },
  {
    number: '03',
    title: 'Beat your best',
    body: 'Records stay on this device, so every run is a shot at a new personal best.',
    icon: TrophyIcon,
  },
];

const CARD_SPANS = [
  'lg:col-span-2',
  'lg:col-span-2',
  'lg:col-span-2',
  'lg:col-span-3',
  'md:col-span-2 lg:col-span-3',
];

function useHubRecords(): HubRecords | null {
  const [records, setRecords] = useState<HubRecords | null>(null);
  useEffect(() => {
    setRecords(getHubRecords());
  }, []);
  return records;
}

function HomePage() {
  useEffect(() => {
    document.title = 'PokéArcade';
  }, []);

  const records = useHubRecords();

  return (
    <>
      <SiteHeader />

      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            className="halftone pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_75%)]"
            aria-hidden="true"
          />
          <div className="relative mx-auto grid max-w-[1240px] items-center gap-10 px-5 pb-14 pt-12 sm:px-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12 lg:pb-20 lg:pt-16">
            <div className="animate-fade-up">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="chip border-line bg-sun text-sun-ink">Fan-made arcade</span>
                <span className="pixel-label text-ink-faint">5 games · no downloads</span>
              </div>

              <h1 className="mt-5 font-display text-[3.4rem] font-extrabold leading-[0.9] tracking-tight text-ink sm:text-6xl lg:text-[4.6rem]">
                Know your Pokédex{' '}
                <span className="mx-1 inline-block -rotate-1 bg-[linear-gradient(transparent_58%,var(--sun)_58%,var(--sun)_92%,transparent_92%)] px-1">
                  by heart?
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
                Five fast Pokémon mini-games built to test your instincts. Compare stats, read
                silhouettes, spot the impostor, master the type chart and stack stats — all in
                short bursts.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <a href="#games" className="btn btn-primary px-6 text-lg">
                  <PlayIcon size={19} weight="fill" aria-hidden="true" />
                  Pick a game
                </a>
                <Link to="/games/type-quiz" className="btn bg-surface">
                  Try the Type Quiz
                  <ArrowRightIcon size={17} weight="bold" aria-hidden="true" />
                </Link>
              </div>

              <dl className="mt-8 grid max-w-lg grid-cols-3 divide-x-2 divide-line-soft overflow-hidden rounded-2xl border-2 border-line bg-surface/80">
                {[
                  { value: '1,025', label: 'Pokémon' },
                  { value: '5', label: 'Games' },
                  { value: '0', label: 'Accounts' },
                ].map((stat) => (
                  <div key={stat.label} className="flex flex-col-reverse px-3 py-3.5 sm:px-5">
                    <dt className="pixel-label mt-1.5 text-ink-faint">{stat.label}</dt>
                    <dd className="font-pixel text-3xl font-bold leading-none text-ink">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Arcade screen preview, built only with CSS and type badges */}
            <div className="relative mx-auto w-full max-w-[520px]">
              <div
                className="absolute inset-x-[7%] bottom-[4%] top-[7%] rounded-[2.2rem] border-2 border-line bg-sun shadow-hard-lg"
                aria-hidden="true"
              />
              <div className="panel relative overflow-hidden">
                <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-3">
                  <span className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="size-2.5 rounded-full border-2 border-line bg-brand" />
                    <span className="size-2.5 rounded-full border-2 border-line bg-sun" />
                    <span className="size-2.5 rounded-full border-2 border-line bg-success" />
                  </span>
                  <span className="pixel-label text-ink">Now showing</span>
                </div>

                <div className="dot-grid p-4 sm:p-6">
                  <div className="rounded-2xl border-2 border-line bg-night p-4 text-cream shadow-hard sm:p-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="chip border-transparent bg-[#F472B6] text-[#3A0A22]">
                        Game 04
                      </span>
                      <span className="pixel-label text-cream/70">Type Quiz · 60s</span>
                    </div>

                    <p className="mt-4 font-display text-xl font-extrabold leading-snug text-cream sm:text-2xl">
                      How effective is <TypeBadge type="ice" size="md" className="align-middle" />{' '}
                      against a defender that is
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <TypeBadge type="dragon" size="lg" />
                      <span className="font-pixel text-sm text-cream/60">+</span>
                      <TypeBadge type="flying" size="lg" />
                      <span className="ml-auto pixel-label text-cream/60">Pick one</span>
                    </div>

                    <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
                      {TYPE_ANSWERS.map((answer) => (
                        <span
                          key={answer.label}
                          className={`flex h-9 items-center justify-center rounded-lg border-2 font-pixel text-[11px] font-bold leading-none ${
                            answer.label === 'x4'
                              ? 'border-success bg-success-soft text-success'
                              : 'border-[#3a4a68] bg-[#202c44] text-cream/50'
                          }`}
                        >
                          {answer.label}
                        </span>
                      ))}
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border-2 border-line bg-surface px-3 py-2.5 text-ink">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                        <CheckCircleIcon
                          size={17}
                          weight="fill"
                          className="shrink-0 text-success"
                          aria-hidden="true"
                        />
                        Ice → Dragon/Flying
                      </span>
                      <span className="font-pixel text-lg font-bold leading-none text-success">
                        x4
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t-2 border-line bg-night px-5 py-3">
                  <span className="pixel-label text-cream/70">Free play · no account</span>
                  <span className="chip border-transparent bg-sun text-sun-ink">
                    <ListChecksIcon size={14} weight="bold" aria-hidden="true" />5 cabinets
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Ticker */}
        <div className="overflow-hidden border-y-2 border-line bg-night py-3 text-cream" aria-hidden="true">
          <div className="animate-ticker flex w-max">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center gap-8 pr-8">
                {TICKER_ITEMS.map((item) => (
                  <span key={item} className="inline-flex shrink-0 items-center gap-8">
                    <span className="font-pixel text-sm font-semibold uppercase tracking-[0.14em] sm:text-base">
                      {item}
                    </span>
                    <span className="font-pixel text-base text-sun">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Games */}
        <section id="games" className="scroll-mt-24">
          <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 lg:py-20">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="pixel-label text-brand-strong">Choose your cabinet</span>
                <h2 className="mt-2 font-display text-4xl font-extrabold leading-[0.98] tracking-tight text-ink sm:text-5xl">
                  Five games, one Pokédex.
                </h2>
              </div>
              <p className="max-w-sm text-[15px] leading-relaxed text-ink-soft sm:text-right">
                Each game takes under a minute to learn. Records save automatically on this device.
              </p>
            </div>

            <div className="mt-9 grid gap-5 md:grid-cols-2 lg:grid-cols-6">
              {GAMES.map((game, index) => {
                const GameIcon = game.icon;
                const best = records ? records[game.recordKey] : null;

                return (
                  <Link
                    key={game.to}
                    to={game.to}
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
                            <>
                              {game.recordLabel}:{' '}
                              <strong className="font-pixel text-base leading-none text-ink">
                                {best}
                              </strong>
                            </>
                          ) : (
                            'No record yet'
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

        {/* How it works */}
        <section
          id="how-it-works"
          className="relative scroll-mt-24 overflow-hidden border-y-2 border-line bg-surface-2/60"
        >
          <div className="dot-grid absolute inset-0" aria-hidden="true" />
          <div className="relative mx-auto max-w-[1240px] px-5 py-14 sm:px-8 lg:py-20">
            <span className="pixel-label text-brand-strong">How it works</span>
            <h2 className="mt-2 max-w-2xl font-display text-4xl font-extrabold leading-[0.98] tracking-tight text-ink sm:text-5xl">
              No coins, no sign-up, just play
            </h2>

            <ol className="mt-9 grid gap-5 md:grid-cols-3">
              {STEPS.map((step) => {
                const StepIcon = step.icon;
                return (
                  <li key={step.number} className="panel flex flex-col p-6">
                    <div className="flex items-center justify-between">
                      <span className="flex size-11 items-center justify-center rounded-2xl border-2 border-line bg-night text-sun">
                        <StepIcon size={21} weight="bold" aria-hidden="true" />
                      </span>
                      <span className="font-pixel text-3xl font-bold leading-none text-line-soft">
                        {step.number}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-xl font-extrabold leading-tight text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-ink-soft">{step.body}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Records */}
        <section id="records" className="scroll-mt-24">
          <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 lg:py-20">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="pixel-label text-brand-strong">Hall of fame</span>
                <h2 className="mt-2 font-display text-4xl font-extrabold leading-[0.98] tracking-tight text-ink sm:text-5xl">
                  Your local records.
                </h2>
              </div>
              <p className="max-w-sm text-[15px] leading-relaxed text-ink-soft sm:text-right">
                One best per game, stored in this browser. Clear your browser data and the record
                book resets.
              </p>
            </div>

            <div className="panel mt-8 overflow-hidden">
              <div className="arena-bg flex flex-wrap items-center justify-between gap-3 border-b-2 border-line px-5 py-4 sm:px-7">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-xl border-2 border-line bg-night text-sun">
                    <TrophyIcon size={19} weight="bold" aria-hidden="true" />
                  </span>
                  <span className="font-display text-xl font-extrabold text-ink sm:text-2xl">
                    Personal bests
                  </span>
                </div>
                <span className="chip border-line bg-surface text-ink">This device only</span>
              </div>

              <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 sm:p-6 lg:grid-cols-5">
                {GAMES.map((game) => (
                  <div
                    key={game.to}
                    className="flex flex-col rounded-2xl border-2 border-line-soft bg-canvas px-4 py-4"
                  >
                    <span className="pixel-label text-ink-faint">{game.recordLabel}</span>
                    <span className="mt-1 font-pixel text-4xl font-bold leading-none text-ink">
                      {records ? records[game.recordKey] : '—'}
                    </span>
                    <Link
                      to={game.to}
                      className="mt-2 inline-flex w-fit items-center gap-1 text-sm font-semibold text-ink-soft underline-offset-4 transition-colors hover:text-ink hover:underline"
                    >
                      {game.title}
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="mx-auto max-w-[1240px] px-5 pb-16 sm:px-8 sm:pb-20">
          <div className="panel relative overflow-hidden bg-night text-cream shadow-hard-lg">
            <div className="dot-grid absolute inset-0 opacity-40" aria-hidden="true" />
            <div
              className="absolute -right-16 -top-16 size-64 rounded-full border-2 border-line bg-sun/90"
              aria-hidden="true"
            />
            <div className="relative flex flex-col items-start gap-6 px-6 py-9 sm:px-10 sm:py-12 md:flex-row md:items-center md:justify-between">
              <div className="max-w-xl">
                <span className="chip border-sun/40 bg-transparent text-sun">Ready when you are</span>
                <h2 className="mt-4 font-display text-4xl font-extrabold leading-[0.96] tracking-tight text-cream sm:text-5xl">
                  Pick a cabinet. Beat your best.
                </h2>
                <p className="mt-3 text-base leading-relaxed text-cream/75">
                  Start with a stat showdown, then work your way through the dex. Your records are
                  already waiting in the hall of fame.
                </p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <Link to="/games/higher-or-lower" className="btn btn-sun">
                    Start with Higher or Lower
                    <ArrowRightIcon size={18} weight="bold" aria-hidden="true" />
                  </Link>
                  <a href="#games" className="btn border-cream/30 bg-transparent text-cream shadow-none">
                    See all five games
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}

export default HomePage;
