import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  ClockIcon,
  PlayIcon,
  TrophyIcon,
} from '@phosphor-icons/react';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import { DEX_META } from '@/lib/pokemon';
import { GAMES } from './games';
import Leaderboard from './Leaderboard';

const STEPS = [
  {
    number: '01',
    title: 'Pick a cabinet',
    body: 'Seven mini-games, each one testing a different corner of your Pokédex memory.',
    icon: PlayIcon,
  },
  {
    number: '02',
    title: 'Play in your browser',
    body: 'No account, no install. Every game loads the full dex and starts in seconds.',
    icon: ClockIcon,
  },
  {
    number: '03',
    title: 'Climb the leaderboard',
    body: 'Top runs stay on this device, so every round is a shot at a new personal best.',
    icon: TrophyIcon,
  },
];

export default function HomePage() {
  useEffect(() => {
    document.title = 'PokéArcade';
  }, []);

  return (
    <>
      <SiteHeader />

      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden border-b-2 border-line">
          <div
            className="halftone pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_80%)]"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-[1240px] px-5 pb-12 pt-12 sm:px-8 lg:pb-16 lg:pt-16">
            <div className="animate-fade-up">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="chip border-line bg-sun text-sun-ink">Fan-made arcade</span>
                <span className="pixel-label text-ink-faint">7 games · no downloads</span>
              </div>

              <h1 className="mt-5 max-w-4xl font-display text-[3.4rem] font-extrabold leading-[0.9] tracking-tight text-ink sm:text-6xl lg:text-[5rem]">
                Know your Pokédex{' '}
                <span className="mx-1 inline-block -rotate-1 bg-[linear-gradient(transparent_58%,var(--sun)_58%,var(--sun)_92%,transparent_92%)] px-1">
                  by heart?
                </span>
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
                Seven fast Pokémon mini-games built to test your instincts. Compare stats, read
                silhouettes, spot the impostor, master the type chart, stack stats, solve a grid and
                dive into the abyss — no account and no downloads.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link to="/games" className="btn btn-primary px-6 text-lg">
                  <PlayIcon size={19} weight="fill" aria-hidden="true" />
                  Browse all games
                </Link>
                <Link to="/games/type-quiz" className="btn bg-surface">
                  Try the Type Quiz
                  <ArrowRightIcon size={17} weight="bold" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <dl className="mt-10 grid max-w-2xl grid-cols-3 divide-x-2 divide-line-soft overflow-hidden rounded-2xl border-2 border-line bg-surface/80">
              {[
                { value: DEX_META.count.toLocaleString('en-US'), label: 'Dex entries' },
                { value: String(GAMES.length), label: 'Games' },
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
        </section>

        {/* Ticker */}
        <div className="overflow-hidden border-b-2 border-line bg-night py-3 text-cream" aria-hidden="true">
          <div className="animate-ticker flex w-max">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center gap-8 pr-8">
                {GAMES.map((game) => (
                  <span key={game.slug} className="inline-flex shrink-0 items-center gap-8">
                    <span className="font-pixel text-sm font-semibold uppercase tracking-[0.1em] sm:text-base">
                      {game.title}
                    </span>
                    <span className="font-pixel text-base text-sun">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* How it works */}
        <section
          id="how-it-works"
          className="relative scroll-mt-24 overflow-hidden border-b-2 border-line bg-surface-2/60"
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

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link to="/games" className="btn btn-primary">
                <PlayIcon size={18} weight="fill" aria-hidden="true" />
                See all seven games
              </Link>
              <Link to="/#leaderboard" className="btn bg-surface">
                Check the leaderboards
                <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        <Leaderboard />
      </main>

      <SiteFooter />
    </>
  );
}
