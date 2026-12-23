import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  CheckCircleIcon,
  ClockIcon,
  EyeSlashIcon,
  HeartIcon,
  LockSimpleIcon,
  MagnifyingGlassIcon,
  PlayIcon,
  SparkleIcon,
  TimerIcon,
  TrophyIcon,
  WavesIcon,
} from '@phosphor-icons/react';
import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import TypeBadge from '@/components/ui/TypeBadge';
import { DEX_META } from '@/lib/pokemon';
import { STORAGE_KEYS, readRaw } from '@/lib/storage';
import {
  formatCountdown,
  isDailyDiveUsed,
  msUntilNextLocalMidnight,
  parseDailyDive,
  type DailyDiveRecord,
} from '@/components/games/poke-dive/daily';
import bubasaurArt from '@/assets/pokemon/1.png';
import squirtleArt from '@/assets/pokemon/7.png';
import pikachuArt from '@/assets/pokemon/25.png';
import gengarArt from '@/assets/pokemon/94.png';
import eeveeArt from '@/assets/pokemon/133.png';
import snorlaxArt from '@/assets/pokemon/143.png';
import dragoniteArt from '@/assets/pokemon/149.png';
import { GAMES, type GameMeta, type GameSlug } from './games';
import { RECORD_META, formatRecordValue } from './gameScores';
import { useLocalScores } from './useLocalScores';

const CARD_SPAN: Record<GameSlug, string> = {
  'higher-or-lower': 'md:col-span-1 lg:col-span-7',
  'whos-that-pokemon': 'md:col-span-1 lg:col-span-5',
  impostor: 'md:col-span-1 lg:col-span-4',
  'type-quiz': 'md:col-span-1 lg:col-span-4',
  'stat-stack': 'md:col-span-1 lg:col-span-4',
  pokedoku: 'md:col-span-1 lg:col-span-5',
  'poke-dive': 'md:col-span-2 lg:col-span-7',
};

const CARD_SHELL =
  'group panel flex flex-col overflow-hidden text-ink no-underline transition-[transform,box-shadow] duration-150 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-hard-lg focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-focus';

/** Decorative miniature poster for each cabinet on the hub. */
function CabinetArt({ slug }: { slug: GameSlug }) {
  if (slug === 'higher-or-lower') {
    return (
      <div className="cabinet-art cabinet-art--hl" aria-hidden="true">
        <div className="halftone absolute inset-0 opacity-45" />
        <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none font-display text-[10rem] font-extrabold leading-none text-sun-ink/10">
          VS
        </span>
        <div className="relative mx-auto flex h-full w-full max-w-[440px] items-center justify-between gap-3">
          <div className="art-fighter -rotate-2">
            <span className="pixel-label text-ink-faint">Current</span>
            <img src={pikachuArt.src} alt="" className="mx-auto h-[84px] w-[84px] object-contain" />
            <span className="block rounded-lg border-2 border-line bg-surface-2 px-2 py-1 font-display text-sm font-extrabold leading-none text-ink">
              Pikachu
            </span>
            <span className="mt-1.5 block rounded-lg bg-night px-2 py-1 font-pixel text-base font-bold leading-none text-sun">
              0.4 m
            </span>
          </div>

          <div className="relative z-10 flex shrink-0 flex-col items-center gap-2">
            <span className="flex size-12 items-center justify-center rounded-full border-2 border-line bg-brand font-display text-lg font-extrabold text-brand-ink shadow-hard-sm">
              VS
            </span>
            <span className="hidden items-center gap-1 rounded-full border-2 border-line bg-surface px-2.5 py-1 font-pixel text-[11px] font-bold uppercase tracking-wide text-ink sm:inline-flex">
              <ArrowUpIcon size={11} weight="bold" />
              or
              <ArrowDownIcon size={11} weight="bold" />
            </span>
          </div>

          <div className="art-fighter rotate-2">
            <span className="pixel-label text-ink-faint">Challenger</span>
            <img src={snorlaxArt.src} alt="" className="mx-auto h-[84px] w-[84px] object-contain" />
            <span className="block rounded-lg border-2 border-line bg-surface-2 px-2 py-1 font-display text-sm font-extrabold leading-none text-ink">
              Snorlax
            </span>
            <span className="mt-1.5 block rounded-lg bg-night px-2 py-1 font-pixel text-base font-bold leading-none text-sun">
              ???
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'whos-that-pokemon') {
    return (
      <div className="cabinet-art cabinet-art--wit" aria-hidden="true">
        <div className="halftone absolute inset-0 opacity-30" />
        <span className="pointer-events-none absolute -right-3 -top-7 select-none font-display text-[11rem] font-extrabold leading-none text-white/10">
          ?
        </span>
        <div className="relative flex h-full flex-col items-center justify-center gap-2.5">
          <div className="wit-tv relative flex h-[118px] w-[190px] items-center justify-center overflow-hidden rounded-2xl border-2 border-line bg-[#bcd6ff] shadow-hard">
            <div className="absolute inset-0 halftone opacity-50" />
            <span className="absolute inset-x-0 top-0 flex items-center justify-between border-b-2 border-line/20 bg-white/55 px-2.5 py-1 font-pixel text-[9px] font-bold uppercase tracking-[0.14em] text-[#0b1b3a]">
              <span>Channel 02</span>
              <span>Live clue</span>
            </span>
            <span className="absolute select-none font-display text-8xl font-extrabold leading-none text-white/60">
              ?
            </span>
            <img
              src={gengarArt.src}
              alt=""
              className="relative z-10 h-[96px] w-[96px] translate-y-2 object-contain brightness-0 contrast-125"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-line bg-sun px-2.5 py-1 font-pixel text-[10px] font-bold uppercase tracking-wide text-sun-ink">
              <EyeSlashIcon size={12} weight="bold" />
              Silhouette
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-line bg-surface px-2.5 py-1 font-pixel text-[10px] font-bold uppercase tracking-wide text-ink">
              <HeartIcon size={11} weight="fill" className="text-brand" />3 lives
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'impostor') {
    const suspects = [bubasaurArt, eeveeArt, squirtleArt, gengarArt];
    return (
      <div className="cabinet-art cabinet-art--imp" aria-hidden="true">
        <div className="imp-lineup-bg absolute inset-0 opacity-70" />
        <div className="relative flex h-full flex-col items-center justify-center gap-3">
          <div className="flex items-end gap-2">
            {suspects.map((src, index) => {
              const odd = index === 3;
              return (
                <div
                  key={index}
                  className={`relative flex size-[66px] flex-col items-center justify-center rounded-2xl border-2 border-line bg-surface shadow-hard-sm sm:size-[72px] ${
                    odd ? 'imp-odd-card' : ''
                  }`}
                >
                  <img src={src.src} alt="" className="h-12 w-12 object-contain sm:h-14 sm:w-14" />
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
          <span className="rounded-md border-y-2 border-line bg-sun px-3 py-1 font-pixel text-[10px] font-bold uppercase tracking-[0.12em] text-sun-ink">
            3 follow the rule · 1 breaks it
          </span>
        </div>
      </div>
    );
  }

  if (slug === 'type-quiz') {
    return (
      <div className="cabinet-art cabinet-art--tq" aria-hidden="true">
        <div className="halftone absolute inset-0 opacity-30" />
        <span className="pointer-events-none absolute -bottom-9 -left-3 select-none font-display text-[9rem] font-extrabold leading-none text-white/18">
          ×4
        </span>
        <div className="relative flex h-full flex-col items-center justify-center gap-2.5">
          <div className="flex items-center gap-2">
            <TypeBadge type="electric" size="lg" />
            <ArrowRightIcon size={18} weight="bold" className="text-ink" />
            <TypeBadge type="water" size="lg" />
          </div>
          <div className="flex items-end gap-2 rounded-2xl border-2 border-line bg-surface px-4 py-1.5 shadow-hard-sm">
            <span className="font-pixel text-5xl font-bold leading-none text-ink">×2</span>
            <span className="pixel-label mb-1.5 text-ink-faint">super effective</span>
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
      </div>
    );
  }

  if (slug === 'stat-stack') {
    const bars = [
      { height: '38%', label: '1' },
      { height: '56%', label: '2' },
      { height: '76%', label: '3' },
      { height: '96%', label: '4' },
    ];
    return (
      <div className="cabinet-art cabinet-art--ss" aria-hidden="true">
        <div className="halftone absolute inset-0 opacity-25" />
        <span className="pointer-events-none absolute right-4 top-3 select-none font-display text-2xl font-extrabold uppercase tracking-[0.18em] text-sun/25">
          Collect · order · repeat
        </span>
        <div className="relative mx-auto flex h-full w-full max-w-[330px] items-end justify-center gap-3 pb-5 pt-5">
          {bars.map((bar, index) => (
            <div
              key={bar.label}
              className="ss-art-bar relative flex w-[54px] flex-col items-center justify-between rounded-t-2xl rounded-b-lg border-2 border-line bg-surface px-2 pb-2 pt-1.5 shadow-hard-sm"
              style={{ height: bar.height }}
            >
              <span className="font-pixel text-2xl font-bold leading-none text-ink">
                {bar.label}
              </span>
              <span
                className={`flex size-7 items-center justify-center rounded-lg border-2 border-line ${
                  index === 3 ? 'bg-sun text-sun-ink' : 'bg-surface-2 text-ink'
                }`}
              >
                {index === 3 ? (
                  <SparkleIcon size={14} weight="fill" />
                ) : (
                  <span className="font-pixel text-[10px] font-bold">?</span>
                )}
              </span>
            </div>
          ))}
          <ArrowUpIcon
            size={22}
            weight="bold"
            className="absolute right-1 top-7 text-sun"
            aria-hidden="true"
          />
        </div>
      </div>
    );
  }

  if (slug === 'pokedoku') {
    const filled = [pikachuArt, eeveeArt, bubasaurArt];
    return (
      <div className="cabinet-art cabinet-art--pdk" aria-hidden="true">
        <div className="pdk-ruled absolute inset-0 opacity-50" />
        <div className="relative flex h-full items-center justify-center gap-4 sm:gap-6">
          <div className="hidden rotate-[-2deg] flex-col gap-1.5 sm:flex">
            <span className="pixel-label text-ink-faint">Row clues</span>
            <span className="rounded-lg border-2 border-line bg-[#f7d02c] px-2.5 py-1.5 font-pixel text-[11px] font-bold uppercase text-[#2b2100]">
              Electric
            </span>
            <span className="rounded-lg border-2 border-line bg-surface px-2.5 py-1.5 font-pixel text-[11px] font-bold uppercase text-ink">
              Gen I
            </span>
            <span className="rounded-lg border-2 border-line bg-surface px-2.5 py-1.5 font-pixel text-[11px] font-bold uppercase text-ink">
              3-stage evo
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl border-2 border-line bg-surface p-2 shadow-hard">
            {Array.from({ length: 9 }, (_, index) => {
              const filledIndex = [0, 4, 8].indexOf(index);
              const sprite = filledIndex >= 0 ? filled[filledIndex] : null;
              return (
                <span
                  key={index}
                  className={`flex size-11 items-center justify-center rounded-lg border-2 border-line sm:size-12 ${
                    sprite
                      ? 'bg-success-soft'
                      : index === 2
                        ? 'bg-sun text-sun-ink'
                        : 'bg-surface-2/70 text-ink-faint'
                  }`}
                >
                  {sprite ? (
                    <img src={sprite.src} alt="" className="h-9 w-9 object-contain" />
                  ) : (
                    <span className="font-pixel text-lg font-bold">{index === 2 ? '?' : '·'}</span>
                  )}
                </span>
              );
            })}
          </div>
          <div className="hidden rotate-[2deg] flex-col items-start gap-2 lg:flex">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-line bg-brand px-3 py-1.5 font-pixel text-[11px] font-bold uppercase text-brand-ink">
              <CheckCircleIcon size={13} weight="fill" />
              3 of 9 filled
            </span>
            <span className="text-sm font-bold text-ink-soft">Every cell crosses</span>
            <span className="text-sm font-bold text-ink-soft">two clues.</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cabinet-art cabinet-art--dive" aria-hidden="true">
      <div className="dive-art-waves absolute inset-0 opacity-70" />
      <span className="pointer-events-none absolute -left-2 top-2 select-none font-display text-[8rem] font-extrabold leading-none text-white/5">
        7,000
      </span>
      <div className="relative flex h-full flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-sun/60 bg-[#062335] px-2.5 py-1 font-pixel text-[10px] font-bold uppercase tracking-[0.12em] text-sun">
            <TimerIcon size={12} weight="bold" />
            7 prompts · 20 seconds each
          </span>
          <p className="mt-2.5 font-display text-3xl font-extrabold leading-none text-cream sm:text-4xl">
            0 m <span className="text-lg text-[#7dd3fc]">→</span> 7,000 m
          </p>
          <div className="mt-3 flex max-w-[300px] items-center gap-2">
            <span className="pixel-label text-[#bfe6f7]/70">Surface</span>
            <span className="relative h-2.5 flex-1 overflow-hidden rounded-full border-2 border-[#5bb8d9]/50 bg-[#062335]">
              <span className="absolute inset-y-0 left-0 w-[62%] rounded-r-full bg-[linear-gradient(90deg,#38bdf8,#fde047)]" />
            </span>
            <span className="pixel-label text-[#bfe6f7]/70">Trench</span>
          </div>
        </div>
        <div className="relative mx-auto flex size-[112px] shrink-0 items-center justify-center sm:mx-0 sm:size-[124px]">
          <span className="dive-sonar absolute inset-0 rounded-full border-2 border-dashed border-[#7dd3fc]/45" />
          <span className="dive-sonar dive-sonar--slow absolute inset-3 rounded-full border-2 border-[#7dd3fc]/35" />
          <img
            src={dragoniteArt.src}
            alt=""
            className="relative z-10 size-[82px] object-contain drop-shadow-[0_8px_0_rgba(2,16,25,0.35)] sm:size-[90px]"
          />
          <span className="absolute right-0 top-2 size-3 rounded-full border-2 border-[#7dd3fc]/60 bg-[#0b3d58]" />
          <span className="absolute bottom-1 left-1 size-2 rounded-full border-2 border-[#7dd3fc]/60 bg-[#0b3d58]" />
        </div>
      </div>
    </div>
  );
}

export default function GamesPage() {
  useEffect(() => {
    document.title = 'Games · PokéArcade';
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
  const dailyDepth = daily?.depth ?? 0;

  const renderBest = (game: GameMeta) => {
    const meta = RECORD_META[game.slug];
    const best = scores ? scores.records[meta.key] : null;
    return (
      <span className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-ink-soft">
        <TrophyIcon size={16} weight="bold" className="shrink-0 text-brand-strong" aria-hidden="true" />
        {best === null ? (
          <span className="skeleton inline-block h-4 w-24 align-middle" />
        ) : best > 0 ? (
          <span className="truncate">
            {meta.label}:{' '}
            <strong className="font-pixel text-base leading-none text-ink">
              {formatRecordValue(game.slug, best)}
            </strong>
          </span>
        ) : (
          <span className="truncate text-ink-faint">No record yet — set the pace</span>
        )}
      </span>
    );
  };

  return (
    <>
      <SiteHeader />

      <main id="main">
        {/* Hub hero */}
        <section className="relative overflow-hidden border-b-2 border-line">
          <div
            className="halftone animate-drift pointer-events-none absolute inset-0 opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_88%)]"
            aria-hidden="true"
          />
          <div
            className="animate-float-slow pointer-events-none absolute -left-32 top-10 size-80 rounded-full border-[2.5rem] border-sun/35"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-[1240px] px-5 pb-12 pt-10 sm:px-8 lg:pb-16 lg:pt-14">
            <div className="grid items-stretch gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12">
              <div className="animate-fade-up flex flex-col justify-center">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="chip border-line bg-sun text-sun-ink">Arcade hub</span>
                  <span className="pixel-label text-ink-faint">
                    Gen I–IX · {DEX_META.count.toLocaleString('en-US')} dex entries
                  </span>
                </div>
                <h1 className="mt-4 max-w-2xl font-display text-5xl font-extrabold leading-[0.9] tracking-tight text-ink sm:text-6xl lg:text-[4.7rem]">
                  Pick a cabinet.{' '}
                  <span className="relative inline-block whitespace-nowrap">
                    Chase a record.
                    <span
                      className="absolute inset-x-0 bottom-1.5 -z-10 h-4 -rotate-1 bg-sun sm:h-5"
                      aria-hidden="true"
                    />
                  </span>
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
                  Seven fast games built on the full National Dex — from ten-second gut calls to a
                  three-minute logic grid. Every cabinet pulls from{' '}
                  {DEX_META.count.toLocaleString('en-US')} entries ({DEX_META.speciesCount.toLocaleString('en-US')}{' '}
                  species plus {DEX_META.formCount} Mega, Gigantamax and regional forms) and keeps
                  your best run in this browser.
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-bold text-ink-soft">
                  <span className="inline-flex items-center gap-1.5">
                    <SparkleIcon size={16} weight="fill" className="text-brand-strong" aria-hidden="true" />
                    {GAMES.length} cabinets
                  </span>
                  <span className="text-line-soft" aria-hidden="true">
                    /
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircleIcon size={16} weight="fill" className="text-success" aria-hidden="true" />
                    {played === null ? 'Loading your records…' : `${played} of ${GAMES.length} with a personal best`}
                  </span>
                </div>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <a href="#cabinets" className="btn btn-primary px-6 text-lg">
                    <PlayIcon size={19} weight="fill" aria-hidden="true" />
                    Jump to the cabinets
                  </a>
                  <Link to="/leaderboard" className="btn bg-surface">
                    <TrophyIcon size={18} weight="bold" aria-hidden="true" />
                    Classification table
                  </Link>
                </div>
              </div>

              {/* Daily challenge spotlight */}
              <aside
                aria-labelledby="daily-dive-title"
                className="games-marquee animate-fade-up mx-auto w-full max-w-xl overflow-hidden rounded-[1.75rem] border-2 border-line text-cream shadow-hard lg:mx-0 lg:max-w-none"
              >
                <div className="relative flex h-full flex-col justify-between gap-6 p-5 sm:p-6">
                  <div className="dive-art-waves pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
                  <span
                    className="pointer-events-none absolute -right-6 -top-10 select-none font-display text-[11rem] font-extrabold leading-none text-white/5"
                    aria-hidden="true"
                  >
                    07
                  </span>

                  <div className="relative flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-sun/70 bg-[#062335] px-3 py-1 font-pixel text-[11px] font-bold uppercase tracking-[0.1em] text-sun">
                      <WavesIcon size={14} weight="bold" aria-hidden="true" />
                      Daily challenge
                    </span>
                    <span className="font-pixel text-[11px] font-bold uppercase tracking-[0.12em] text-[#bfe6f7]/70">
                      Spotlight · Cabinet 07
                    </span>
                  </div>

                  <div className="relative">
                    <h2
                      id="daily-dive-title"
                      className="font-display text-5xl font-extrabold leading-[0.9] tracking-tight text-cream sm:text-6xl"
                    >
                      Poké Dive
                    </h2>
                    <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-[#c9e5f2]">
                      Seven prompts, twenty seconds each, one run a day. Rarer answers take the
                      sub deeper — how far can today’s dive go?
                    </p>
                  </div>

                  <div className="relative rounded-2xl border-2 border-[#3f88a6]/60 bg-[#052538] p-4">
                    {diveUsedToday ? (
                      <div className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 font-display text-lg font-bold text-cream">
                            <CheckCircleIcon size={20} weight="fill" className="text-[#5eead4]" aria-hidden="true" />
                            Today’s dive is logged
                          </span>
                          <span className="rounded-full border-2 border-[#3f88a6]/60 px-2.5 py-1 font-pixel text-sm font-bold text-sun">
                            {formatRecordValue('poke-dive', dailyDepth)}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#3f88a6]/40 pt-3 text-sm font-semibold text-[#bfe6f7]/80">
                          <span className="inline-flex items-center gap-1.5">
                            <LockSimpleIcon size={15} weight="bold" aria-hidden="true" />
                            Next dive in
                          </span>
                          <span className="font-pixel text-base font-bold leading-none text-cream">
                            {nextDiveIn}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-display text-lg font-bold leading-tight text-cream">
                            Today’s dive is open
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-[#bfe6f7]/80">
                            One run. Fresh prompts at local midnight.
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#3f88a6]/60 px-3 py-1.5 font-pixel text-[11px] font-bold uppercase tracking-wide text-[#7dd3fc]">
                          <ClockIcon size={13} weight="bold" aria-hidden="true" />
                          20s per prompt
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="relative flex flex-wrap items-center gap-3">
                    <Link to="/games/poke-dive" className="btn btn-sm bg-sun text-sun-ink">
                      {diveUsedToday ? 'View today’s log' : 'Start today’s dive'}
                      <ArrowRightIcon size={15} weight="bold" aria-hidden="true" />
                    </Link>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#bfe6f7]/70">
                      <TimerIcon size={14} weight="bold" aria-hidden="true" />
                      Typos within a letter or two are forgiven.
                    </span>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </section>

        {/* Cabinet cards */}
        <section id="cabinets" aria-labelledby="games-grid-title" className="scroll-mt-24">
          <div className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8 lg:py-16">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="pixel-label text-brand-strong">Choose your cabinet</span>
                <h2
                  id="games-grid-title"
                  className="mt-2 font-display text-4xl font-extrabold leading-[0.98] tracking-tight text-ink sm:text-5xl"
                >
                  Choose your next challenge.
                </h2>
              </div>
              <p className="max-w-sm text-[15px] leading-relaxed text-ink-soft sm:text-right">
                Every card shows your personal best for that game. Open one to check the rules and
                play — your record updates the moment a run ends.
              </p>
            </div>

            <div className="mt-9 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12">
              {GAMES.map((game, index) => {
                const GameIcon = game.icon;
                return (
                  <Link
                    key={game.slug}
                    to={`/games/${game.slug}`}
                    className={`${CARD_SHELL} ${CARD_SPAN[game.slug]} cabinet-card cabinet-card--${game.theme} animate-fade-up`}
                    style={{ animationDelay: `${index * 70}ms` }}
                  >
                    <CabinetArt slug={game.slug} />

                    <div className="flex flex-1 flex-col p-5 sm:p-6">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`icon-wiggle flex size-11 shrink-0 items-center justify-center rounded-2xl border-2 border-line shadow-hard-sm ${game.accent}`}
                            aria-hidden="true"
                          >
                            <GameIcon size={22} weight="bold" />
                          </span>
                          <div className="min-w-0">
                            <p className="pixel-label text-ink-faint">Game {game.number}</p>
                            <p className="mt-0.5 font-display text-sm font-bold text-ink-soft">
                              {game.meta}
                            </p>
                          </div>
                        </div>
                        <span className="card-arrow inline-flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-line bg-surface text-ink transition-[transform,background-color,color] duration-150 group-hover:-rotate-45 group-hover:bg-night group-hover:text-sun">
                          <ArrowRightIcon size={17} weight="bold" aria-hidden="true" />
                        </span>
                      </div>

                      <h3 className="mt-4 font-display text-[28px] font-extrabold leading-[1.02] tracking-tight text-ink sm:text-3xl">
                        {game.title}
                      </h3>
                      <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-soft">
                        {game.description}
                      </p>

                      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t-2 border-line-soft pt-4 sm:pt-5">
                        {renderBest(game)}
                        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 border-line px-3 py-2 font-display text-sm font-extrabold leading-none shadow-hard-sm transition-transform duration-150 group-hover:-translate-y-0.5 ${game.accent}`}>
                          {game.action}
                          <ArrowRightIcon size={14} weight="bold" aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
