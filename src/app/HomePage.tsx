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
import Sprite from '@/components/ui/Sprite';
import { DEX_META } from '@/lib/pokemon';
import { GAMES } from './games';
import Leaderboard from './Leaderboard';

const SHOWCASE = [
  { id: 6, name: 'Charizard', tag: 'Base species' },
  { id: 10034, name: 'Mega Charizard X', tag: 'Mega Evolution' },
  { id: 10199, name: 'Gigantamax Pikachu', tag: 'Gigantamax' },
  { id: 10100, name: 'Alolan Raichu', tag: 'Regional form' },
];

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
    body: 'No account, no install. Every game loads the expanded dex and starts in seconds.',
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
        <section className="relative overflow-hidden">
          <div
            className="halftone pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_75%)]"
            aria-hidden="true"
          />
          <div className="relative mx-auto grid max-w-[1240px] items-center gap-10 px-5 pb-14 pt-12 sm:px-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12 lg:pb-20 lg:pt-16">
            <div className="animate-fade-up">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="chip border-line bg-sun text-sun-ink">Fan-made arcade</span>
                <span className="pixel-label text-ink-faint">7 games · no downloads</span>
              </div>

              <h1 className="mt-5 font-display text-[3.4rem] font-extrabold leading-[0.9] tracking-tight text-ink sm:text-6xl lg:text-[4.6rem]">
                Know your Pokédex{' '}
                <span className="mx-1 inline-block -rotate-1 bg-[linear-gradient(transparent_58%,var(--sun)_58%,var(--sun)_92%,transparent_92%)] px-1">
                  by heart?
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
                Seven fast Pokémon mini-games built to test your instincts. Compare stats, read
                silhouettes, spot the impostor, master the type chart, stack stats, solve a grid and
                dive into the abyss — now with Mega Evolutions, Gigantamax and regional forms.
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

              <dl className="mt-8 grid max-w-lg grid-cols-3 divide-x-2 divide-line-soft overflow-hidden rounded-2xl border-2 border-line bg-surface/80">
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

            {/* Dex showcase, built with local sprites and the expanded dataset */}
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
                      <span className="chip border-transparent bg-[#38BDF8] text-[#041826]">
                        Expanded dex
                      </span>
                      <span className="pixel-label text-cream/70">
                        {DEX_META.count.toLocaleString('en-US')} entries
                      </span>
                    </div>

                    <p className="mt-4 font-display text-xl font-extrabold leading-snug text-cream sm:text-2xl">
                      From Kanto classics to{' '}
                      <span className="text-sun">Mega</span>,{' '}
                      <span className="text-[#7DD3FC]">Gigantamax</span> and regional forms.
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                      {SHOWCASE.map((entry) => (
                        <div
                          key={entry.id}
                          className="flex flex-col items-center rounded-2xl border-2 border-[#3a4a68] bg-[#202c44] px-2 pb-3 pt-2"
                        >
                          <div className="flex h-24 w-full items-center justify-center rounded-xl bg-[radial-gradient(circle_at_50%_45%,rgba(56,189,248,0.22),transparent_68%)] sm:h-28">
                            <Sprite
                              id={entry.id}
                              alt={entry.name}
                              eager
                              className="h-24 w-24 sm:h-28 sm:w-28"
                            />
                          </div>
                          <p className="mt-1.5 text-center font-display text-sm font-bold leading-tight text-cream">
                            {entry.name}
                          </p>
                          <p className="mt-0.5 text-center font-pixel text-[10px] uppercase tracking-wider text-cream/55">
                            {entry.tag}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t-2 border-line bg-night px-5 py-3">
                  <span className="pixel-label text-cream/70">Free play · no account</span>
                  <span className="chip border-transparent bg-sun text-sun-ink">
                    <TrophyIcon size={14} weight="bold" aria-hidden="true" />7 cabinets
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
                  Start with a stat showdown, then work your way through the dex. Your best runs are
                  already waiting on the local leaderboard.
                </p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <Link to="/games/higher-or-lower" className="btn btn-sun">
                    Start with Higher or Lower
                    <ArrowRightIcon size={18} weight="bold" aria-hidden="true" />
                  </Link>
                  <Link to="/games" className="btn border-cream/30 bg-transparent text-cream shadow-none">
                    See all seven games
                  </Link>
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
