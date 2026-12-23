import {
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  HeartIcon,
  MagnifyingGlassIcon,
  SparkleIcon,
} from '@phosphor-icons/react';
import TypeBadge from '@/components/ui/TypeBadge';
import type { GameSlug } from '@/app/games';
import bubasaurArt from '@/assets/pokemon/1.png';
import squirtleArt from '@/assets/pokemon/7.png';
import pikachuArt from '@/assets/pokemon/25.png';
import gengarArt from '@/assets/pokemon/94.png';
import eeveeArt from '@/assets/pokemon/133.png';
import snorlaxArt from '@/assets/pokemon/143.png';
import dragoniteArt from '@/assets/pokemon/149.png';

interface GameHeroProps {
  slug: GameSlug;
  number: string;
  kicker: string;
  title: string;
  titleId: string;
  description: string;
}

/** Small themed illustration shown on the right side of each game banner. */
function HeroArt({ slug }: { slug: GameSlug }) {
  if (slug === 'higher-or-lower') {
    return (
      <div className="flex items-center gap-2.5">
        <div className="flex w-[86px] -rotate-2 flex-col items-center gap-1 rounded-2xl border-2 border-line bg-surface p-2 shadow-hard-sm">
          <img src={pikachuArt.src} alt="" className="h-16 w-16 object-contain" />
          <span className="font-display text-xs font-extrabold leading-none text-ink">
            Pikachu
          </span>
          <span className="rounded-md bg-night px-1.5 py-0.5 font-pixel text-xs font-bold leading-none text-sun">
            0.4 m
          </span>
        </div>
        <span className="flex flex-col items-center gap-1">
          <span className="flex size-10 items-center justify-center rounded-full border-2 border-line bg-brand font-display text-sm font-extrabold text-brand-ink shadow-hard-sm">
            VS
          </span>
          <span className="inline-flex items-center gap-0.5 rounded-full border-2 border-line bg-surface px-1.5 py-0.5 font-pixel text-[9px] font-bold uppercase text-ink">
            <ArrowUpIcon size={9} weight="bold" />
            <ArrowDownIcon size={9} weight="bold" />
          </span>
        </span>
        <div className="flex w-[86px] rotate-2 flex-col items-center gap-1 rounded-2xl border-2 border-line bg-surface p-2 shadow-hard-sm">
          <img src={snorlaxArt.src} alt="" className="h-16 w-16 object-contain" />
          <span className="font-display text-xs font-extrabold leading-none text-ink">
            Snorlax
          </span>
          <span className="rounded-md bg-night px-1.5 py-0.5 font-pixel text-xs font-bold leading-none text-sun">
            ???
          </span>
        </div>
      </div>
    );
  }

  if (slug === 'whos-that-pokemon') {
    return (
      <div className="relative flex h-[132px] w-[220px] items-center justify-center overflow-hidden rounded-2xl border-2 border-line bg-[#bcd6ff] shadow-hard">
        <div className="halftone absolute inset-0 opacity-50" />
        <span className="absolute inset-x-0 top-0 flex items-center justify-between border-b-2 border-line/20 bg-white/60 px-3 py-1 font-pixel text-[9px] font-bold uppercase tracking-[0.14em] text-[#0b1b3a]">
          <span>Channel 02</span>
          <span>Live clue</span>
        </span>
        <span className="absolute select-none font-display text-7xl font-extrabold leading-none text-white/65">
          ?
        </span>
        <img
          src={gengarArt.src}
          alt=""
          className="relative z-10 h-20 w-20 translate-y-2 object-contain brightness-0 contrast-125"
        />
        <span className="absolute bottom-2 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1 rounded-full border-2 border-line bg-sun px-2 py-0.5 font-pixel text-[9px] font-bold uppercase tracking-wide text-sun-ink">
          <HeartIcon size={10} weight="fill" className="text-brand" />3 lives
        </span>
      </div>
    );
  }

  if (slug === 'impostor') {
    const suspects = [bubasaurArt, eeveeArt, squirtleArt, gengarArt];
    return (
      <div className="flex flex-col items-center gap-2.5">
        <div className="flex items-end gap-2">
          {suspects.map((src, index) => {
            const odd = index === 3;
            return (
              <div
                key={index}
                className={`relative flex size-[58px] items-center justify-center rounded-2xl border-2 border-line bg-surface shadow-hard-sm ${
                  odd ? 'rotate-3 border-sun' : ''
                }`}
              >
                <img src={src.src} alt="" className="h-11 w-11 object-contain" />
                <span className="absolute -left-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full border-2 border-line bg-surface font-pixel text-[9px] font-bold text-ink">
                  {index + 1}
                </span>
                {odd && (
                  <span className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full border-2 border-line bg-brand text-brand-ink">
                    <MagnifyingGlassIcon size={12} weight="bold" />
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <span className="rounded-md border-2 border-line bg-sun px-2.5 py-1 font-pixel text-[9px] font-bold uppercase tracking-[0.12em] text-sun-ink">
          3 follow the rule · 1 breaks it
        </span>
      </div>
    );
  }

  if (slug === 'type-quiz') {
    return (
      <div className="flex flex-col items-center gap-2.5">
        <div className="flex items-center gap-2">
          <TypeBadge type="electric" size="lg" />
          <ArrowRightIcon size={16} weight="bold" className="text-ink" />
          <TypeBadge type="water" size="lg" />
        </div>
        <div className="flex items-end gap-2 rounded-2xl border-2 border-line bg-surface px-4 py-1.5 shadow-hard-sm">
          <span className="font-pixel text-4xl font-bold leading-none text-ink">×2</span>
          <span className="pixel-label mb-1 text-ink-faint">super effective</span>
        </div>
        <div className="flex items-center gap-1.5">
          {['#64748b', '#7dd3fc', '#86efac', '#e2e8f0', '#fdba74', '#fda4af'].map((color) => (
            <span
              key={color}
              className="size-3.5 rounded-md border-2 border-line"
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (slug === 'stat-stack') {
    const bars = [
      { height: '46%', label: '1' },
      { height: '62%', label: '2' },
      { height: '80%', label: '3' },
      { height: '98%', label: '4' },
    ];
    return (
      <div className="flex h-[136px] w-[210px] items-end justify-center gap-2.5 pb-1">
        {bars.map((bar, index) => (
          <div
            key={bar.label}
            className="flex w-[42px] flex-col items-center justify-between rounded-t-2xl rounded-b-lg border-2 border-line bg-surface px-1.5 pb-1.5 pt-1 shadow-hard-sm"
            style={{ height: bar.height }}
          >
            <span className="font-pixel text-xl font-bold leading-none text-ink">{bar.label}</span>
            <span
              className={`flex size-6 items-center justify-center rounded-lg border-2 border-line ${
                index === 3 ? 'bg-sun text-sun-ink' : 'bg-surface-2 text-ink'
              }`}
            >
              {index === 3 ? (
                <SparkleIcon size={12} weight="fill" />
              ) : (
                <span className="font-pixel text-[9px] font-bold">?</span>
              )}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (slug === 'pokedoku') {
    const filled = [pikachuArt, eeveeArt, bubasaurArt];
    return (
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border-2 border-line bg-surface p-2 shadow-hard">
        {Array.from({ length: 9 }, (_, index) => {
          const filledIndex = [0, 4, 8].indexOf(index);
          const sprite = filledIndex >= 0 ? filled[filledIndex] : null;
          return (
            <span
              key={index}
              className={`flex size-10 items-center justify-center rounded-lg border-2 border-line ${
                sprite
                  ? 'bg-success-soft'
                  : index === 2
                    ? 'bg-sun text-sun-ink'
                    : 'bg-surface-2/70 text-ink-faint'
              }`}
            >
              {sprite ? (
                <img src={sprite.src} alt="" className="h-8 w-8 object-contain" />
              ) : (
                <span className="font-pixel text-base font-bold">{index === 2 ? '?' : '·'}</span>
              )}
            </span>
          );
        })}
      </div>
    );
  }

  return (
    <div className="relative flex h-[136px] w-[220px] items-center justify-center overflow-hidden rounded-2xl border-2 border-line bg-[#072a42] shadow-hard">
      <div className="dive-art-waves absolute inset-0 opacity-70" />
      <span
        className="dive-sonar absolute size-24 rounded-full border-2 border-dashed border-[#7dd3fc]/45"
        aria-hidden="true"
      />
      <img
        src={dragoniteArt.src}
        alt=""
        className="relative z-10 size-20 object-contain drop-shadow-[0_8px_0_rgba(2,16,25,0.35)]"
      />
      <span className="absolute bottom-2 left-1/2 z-10 -translate-x-1/2 rounded-full border-2 border-sun/70 bg-[#062335] px-2.5 py-0.5 font-pixel text-[9px] font-bold uppercase tracking-[0.1em] text-sun">
        0 m → 7,000 m
      </span>
    </div>
  );
}

export default function GameHero({
  slug,
  number,
  kicker,
  title,
  titleId,
  description,
}: GameHeroProps) {
  return (
    <header className="game-hero relative mb-7 overflow-hidden rounded-[1.85rem] border-2 border-line shadow-hard">
      <div className="halftone pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" />
      <div className="relative flex flex-col gap-6 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div className="min-w-0 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="game-hero__chip">Game {number}</span>
            <span className="pixel-label text-ink-soft">{kicker}</span>
          </div>
          <h1
            id={titleId}
            className="mt-3 font-display text-4xl font-extrabold leading-[0.92] tracking-tight text-ink sm:text-5xl lg:text-[3.6rem]"
          >
            {title}
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-soft sm:text-base">
            {description}
          </p>
        </div>
        <div className="hidden shrink-0 sm:block">
          <HeroArt slug={slug} />
        </div>
      </div>
    </header>
  );
}
