import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Icon } from '@phosphor-icons/react';
import {
  ArrowRightIcon,
  ChartBarIcon,
  ClockIcon,
  ListChecksIcon,
  MagnifyingGlassIcon,
  PlayIcon,
  SquaresFourIcon,
  TargetIcon,
  TrophyIcon,
} from '@phosphor-icons/react';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import { getHubRecords, type HubRecords } from '@/lib/records';
import pikachu from '@/assets/pokemon/25.png';
import eevee from '@/assets/pokemon/133.png';
import snorlax from '@/assets/pokemon/143.png';
import gengar from '@/assets/pokemon/94.png';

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
];

const HERO_POKEMON = [
  { image: pikachu, name: 'Pikachu', tag: 'Electric', float: 'animate-float' },
  { image: eevee, name: 'Eevee', tag: 'Normal', float: 'animate-float-slow' },
  { image: snorlax, name: 'Snorlax', tag: 'Normal', float: 'animate-float-slow' },
  { image: gengar, name: 'Gengar', tag: 'Ghost', float: 'animate-float' },
];

const STEPS = [
  {
    number: '01',
    title: 'Pick a cabinet',
    body: 'Four mini-games, each one tests a different corner of your Pokédex memory.',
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
        <section className="mx-auto grid max-w-[1240px] items-center gap-10 px-5 pb-14 pt-12 sm:px-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-14 lg:pb-20 lg:pt-16">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="chip border-transparent bg-sun text-sun-ink">Fan-made arcade</span>
              <span className="pixel-label text-ink-faint">4 games · no downloads</span>
            </div>

            <h1 className="mt-4 font-display text-5xl font-extrabold leading-[0.95] tracking-tight text-ink sm:text-6xl lg:text-7xl">
              Know your Pokédex <span className="text-brand">by heart?</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
              Four fast Pokémon mini-games built to test your instincts. Compare stats, read
              silhouettes, spot the impostor and master the type chart — all in short bursts.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <a href="#games" className="btn btn-primary">
                <PlayIcon size={18} weight="fill" aria-hidden="true" />
                Pick a game
              </a>
              <Link to="/games/type-quiz" className="btn bg-surface">
                Try the Type Quiz
                <ArrowRightIcon size={17} weight="bold" aria-hidden="true" />
              </Link>
            </div>

            <dl className="mt-9 grid max-w-lg grid-cols-3 gap-3">
              {[
                { value: '1,025', label: 'Pokémon' },
                { value: '4', label: 'Games' },
                { value: '0', label: 'Accounts' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border-2 border-line bg-surface px-4 py-3 shadow-hard-sm"
                >
                  <dt className="pixel-label text-ink-faint">{stat.label}</dt>
                  <dd className="mt-1 font-pixel text-3xl font-bold leading-none text-ink">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Arcade cabinet panel */}
          <div className="relative">
            <div className="panel overflow-hidden">
              <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-3">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="size-2.5 rounded-full border-2 border-line bg-brand" />
                  <span className="size-2.5 rounded-full border-2 border-line bg-sun" />
                  <span className="size-2.5 rounded-full border-2 border-line bg-success" />
                </div>
                <span className="pixel-label text-ink-soft">Player 1 ready</span>
              </div>

              <div className="dot-grid grid grid-cols-2 gap-3 p-4 sm:p-5">
                {HERO_POKEMON.map((mon) => {
                  const src = typeof mon.image === 'string' ? mon.image : mon.image.src;
                  return (
                  <div
                    key={mon.name}
                    className="flex flex-col items-center rounded-[1.4rem] border-2 border-line bg-surface px-3 pb-3 pt-2 shadow-hard-sm"
                  >
                    <img
                      src={src}
                      alt={mon.name}
                      draggable={false}
                      className={`h-28 w-28 object-contain drop-shadow-[0_8px_0_rgba(17,24,39,0.08)] sm:h-32 sm:w-32 ${mon.float}`}
                    />
                    <span className="font-display text-lg font-extrabold leading-tight text-ink">
                      {mon.name}
                    </span>
                    <span className="pixel-label mt-0.5 text-ink-faint">{mon.tag}</span>
                  </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3 border-t-2 border-line bg-night px-5 py-3">
                <span className="pixel-label text-cream/70">Insert coin</span>
                <span className="chip border-transparent bg-sun text-sun-ink">
                  <ListChecksIcon size={14} weight="bold" aria-hidden="true" />
                  Free play
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Games */}
        <section id="games" className="scroll-mt-24 border-t-2 border-line bg-surface-2/50">
          <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 lg:py-20">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="pixel-label text-ink-faint">Choose your cabinet</span>
                <h2 className="mt-2 font-display text-4xl font-extrabold leading-none tracking-tight text-ink sm:text-5xl">
                  Four games, one arcade
                </h2>
              </div>
              <p className="max-w-sm text-[15px] leading-relaxed text-ink-soft">
                Each game takes under a minute to learn. Records save automatically on this device.
              </p>
            </div>

            <div className="mt-9 grid gap-5 md:grid-cols-2">
              {GAMES.map((game) => {
                const GameIcon = game.icon;
                const best = records ? records[game.recordKey] : null;

                return (
                  <Link
                    key={game.to}
                    to={game.to}
                    className="group panel flex flex-col overflow-hidden text-ink no-underline transition-[transform,box-shadow] duration-150 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-hard-lg"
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
        <section id="how-it-works" className="scroll-mt-24 border-t-2 border-line">
          <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 lg:py-20">
            <span className="pixel-label text-ink-faint">How it works</span>
            <h2 className="mt-2 max-w-2xl font-display text-4xl font-extrabold leading-none tracking-tight text-ink sm:text-5xl">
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
        <section id="records" className="scroll-mt-24 border-t-2 border-line bg-surface">
          <div className="mx-auto max-w-[1240px] px-5 py-14 sm:px-8 lg:py-20">
            <div className="panel overflow-hidden">
              <div className="arena-bg flex flex-wrap items-center justify-between gap-3 border-b-2 border-line px-5 py-4 sm:px-7">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-xl border-2 border-line bg-night text-sun">
                    <TrophyIcon size={19} weight="bold" aria-hidden="true" />
                  </span>
                  <h2 className="font-display text-xl font-extrabold text-ink sm:text-2xl">
                    Your local records
                  </h2>
                </div>
                <span className="chip border-line bg-surface text-ink">This device only</span>
              </div>

              <dl className="grid grid-cols-2 gap-0 divide-x-2 divide-y-2 divide-line-soft sm:grid-cols-4 sm:divide-y-0">
                {GAMES.map((game) => (
                  <div key={game.to} className="flex flex-col gap-1 px-5 py-6 sm:px-6">
                    <dt className="pixel-label text-ink-faint">{game.recordLabel}</dt>
                    <dd className="font-pixel text-4xl font-bold leading-none text-ink">
                      {records ? records[game.recordKey] : '—'}
                    </dd>
                    <Link
                      to={game.to}
                      className="mt-2 inline-flex w-fit items-center gap-1 text-sm font-semibold text-ink-soft underline-offset-4 transition-colors hover:text-ink hover:underline"
                    >
                      {game.title}
                    </Link>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}

export default HomePage;
