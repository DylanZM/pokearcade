import { useCallback, useEffect, useRef, useState } from 'react';
import type { Icon } from '@phosphor-icons/react';
import {
  ArrowClockwiseIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CheckCircleIcon,
  EqualsIcon,
  FlagIcon,
  HeartIcon,
  LightningIcon,
  PlayIcon,
  RulerIcon,
  ScalesIcon,
  ShuffleIcon,
  SwordIcon,
  TargetIcon,
  TrophyIcon,
  XCircleIcon,
} from '@phosphor-icons/react';
import Sprite from '@/components/ui/Sprite';
import AnimatedScore from '@/components/games/AnimatedScore';
import GameHero from '@/components/games/GameHero';
import LoadError from '@/components/ui/LoadError';
import { artworkUrl, pokemonNumber, type Pokemon } from '@/lib/pokemon';
import { readBest, saveBest } from '@/lib/storage';
import {
  STAT_IDS,
  getStatDef,
  recordKeyForStat,
  type HigherLowerStatDef,
  type HigherLowerStatId,
} from '@/lib/stats';
import { usePokedex } from '@/lib/usePokedex';
import {
  FEEDBACK_MS,
  describeOutcome,
  isCorrectChoice,
  pickNextChallenger,
  pickOpeningPair,
  resolveStat,
  type CompareChoice,
} from './logic';

const STAT_ICONS: Record<HigherLowerStatId, Icon> = {
  weight: ScalesIcon,
  height: RulerIcon,
  attack: SwordIcon,
  speed: LightningIcon,
  hp: HeartIcon,
  random: ShuffleIcon,
};

const STAT_TAGLINES: Record<HigherLowerStatId, string> = {
  weight: 'kg',
  height: 'm',
  attack: 'Base Atk',
  speed: 'Base Spe',
  hp: 'Base HP',
  random: 'Surprise me',
};

const CHOICE_COPY: Record<CompareChoice, { label: string; icon: Icon; keyHint: string; keyShortcut: string }> = {
  higher: { label: 'Higher', icon: ArrowUpIcon, keyHint: '↑', keyShortcut: 'ArrowUp' },
  equal: { label: 'Equal', icon: EqualsIcon, keyHint: '=', keyShortcut: '=' },
  lower: { label: 'Lower', icon: ArrowDownIcon, keyHint: '↓', keyShortcut: 'ArrowDown' },
};

const CHOICES: CompareChoice[] = ['higher', 'equal', 'lower'];

type Phase = 'setup' | 'playing' | 'gameover';

interface Feedback {
  choice: CompareChoice;
  correct: boolean;
  outcome: string;
}

interface RunResult {
  streak: number;
  best: number;
  newRecord: boolean;
  left: Pokemon;
  right: Pokemon;
  choice: CompareChoice;
  outcome: string;
  stat: HigherLowerStatDef;
}

function StatSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading Higher or Lower">
      <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4">
        <div className="skeleton h-8 w-40" />
        <div className="skeleton h-8 w-24" />
      </div>
      <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-7">
        {[0, 1].map((card) => (
          <div key={card} className="rounded-[1.4rem] border-2 border-line-soft p-5">
            <div className="skeleton mx-auto h-40 w-40 rounded-full" />
            <div className="skeleton mx-auto mt-4 h-7 w-32" />
            <div className="skeleton mx-auto mt-3 h-16 w-full" />
          </div>
        ))}
      </div>
      <div className="grid gap-3 px-5 pb-7 sm:grid-cols-3 sm:px-7">
        <div className="skeleton h-14 w-full" />
        <div className="skeleton h-14 w-full" />
        <div className="skeleton h-14 w-full" />
      </div>
      <span className="sr-only">Loading the Pokédex…</span>
    </div>
  );
}

export default function HigherLower() {
  const { state, retry } = usePokedex();
  const [selected, setSelected] = useState<HigherLowerStatId>('random');
  const [phase, setPhase] = useState<Phase>('setup');
  const [activeStat, setActiveStat] = useState<HigherLowerStatDef | null>(null);
  const [left, setLeft] = useState<Pokemon | null>(null);
  const [right, setRight] = useState<Pokemon | null>(null);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);

  const seenRef = useRef<Set<number>>(new Set());
  const timerRef = useRef<number | null>(null);
  const gameOverHeadingRef = useRef<HTMLHeadingElement>(null);

  const selectedDef = getStatDef(selected);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  useEffect(() => {
    if (state.status === 'ready' && phase === 'setup') {
      setBest(readBest(recordKeyForStat(selected)));
    }
  }, [state.status, phase, selected]);

  // Warm the next artwork in the background so the reveal never pops in late.
  useEffect(() => {
    if (state.status !== 'ready' || !right) return;
    const image = new Image();
    image.src = artworkUrl(right.spriteId);
  }, [right, state.status]);

  useEffect(() => {
    if (phase === 'gameover') {
      gameOverHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  const beginRun = useCallback(() => {
    if (state.status !== 'ready') return;
    clearTimer();
    const dataPool = state.data.pokemon;
    const stat = resolveStat(selected);
    const [first, second] = pickOpeningPair(dataPool);
    seenRef.current = new Set([first.id, second.id]);
    setActiveStat(stat);
    setLeft(first);
    setRight(second);
    setStreak(0);
    setFeedback(null);
    setResult(null);
    setBest(readBest(recordKeyForStat(selected)));
    setPhase('playing');
  }, [clearTimer, selected, state]);

  const finishRun = useCallback(
    (
      finalStreak: number,
      finalLeft: Pokemon,
      finalRight: Pokemon,
      choice: CompareChoice,
      outcome: string,
      stat: HigherLowerStatDef,
    ) => {
      const key = recordKeyForStat(selected);
      const newRecord = saveBest(key, finalStreak);
      const nextBest = Math.max(readBest(key), finalStreak);
      setBest(nextBest);
      setResult({
        streak: finalStreak,
        best: nextBest,
        newRecord,
        left: finalLeft,
        right: finalRight,
        choice,
        outcome,
        stat,
      });
      setFeedback(null);
      setPhase('gameover');
    },
    [selected],
  );

  const handleAnswer = useCallback(
    (choice: CompareChoice) => {
      if (
        phase !== 'playing' ||
        feedback !== null ||
        !left ||
        !right ||
        !activeStat ||
        state.status !== 'ready'
      ) {
        return;
      }

      const correct = isCorrectChoice(choice, activeStat.value(left), activeStat.value(right));
      const outcome = describeOutcome(left, right, activeStat);
      setFeedback({ choice, correct, outcome });

      if (correct) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        const { pokemon: nextRight, nextSeen } = pickNextChallenger(
          state.data.pokemon,
          seenRef.current,
          right.id,
        );
        timerRef.current = window.setTimeout(() => {
          seenRef.current = nextSeen;
          setLeft(right);
          setRight(nextRight);
          setFeedback(null);
          timerRef.current = null;
        }, FEEDBACK_MS.correct);
      } else {
        timerRef.current = window.setTimeout(() => {
          finishRun(streak, left, right, choice, outcome, activeStat);
          timerRef.current = null;
        }, FEEDBACK_MS.wrong);
      }
    },
    [activeStat, feedback, finishRun, left, phase, right, state, streak],
  );

  const handleQuit = useCallback(() => {
    if (phase !== 'playing') return;
    clearTimer();
    if (streak > 0) {
      saveBest(recordKeyForStat(selected), streak);
    }
    setFeedback(null);
    setResult(null);
    setLeft(null);
    setRight(null);
    setStreak(0);
    setPhase('setup');
  }, [clearTimer, phase, selected, streak]);

  const handleChangeStat = useCallback(() => {
    clearTimer();
    setFeedback(null);
    setResult(null);
    setLeft(null);
    setRight(null);
    setStreak(0);
    setPhase('setup');
  }, [clearTimer]);

  useEffect(() => {
    if (phase !== 'playing') return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        handleAnswer('higher');
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        handleAnswer('lower');
      } else if (event.key === '=' || event.key === '+') {
        event.preventDefault();
        handleAnswer('equal');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAnswer, phase]);

  const revealed = feedback !== null;
  const bestShown = Math.max(best, streak);

  return (
    <section
      aria-labelledby="hl-title"
      className="mx-auto w-full max-w-[1080px] px-5 pb-16 pt-8 sm:px-8 sm:pt-10"
    >
      <GameHero
        slug="higher-or-lower"
        number="01"
        kicker="Endless streak · stat duels"
        title="Higher or Lower"
        titleId="hl-title"
        description="Two Pokémon square up over one hidden stat. Call higher, equal or lower and keep your streak alive — one miss ends the run."
      />

      {state.status === 'loading' && <StatSkeleton />}

      {state.status === 'error' && (
        <LoadError
          title="The Pokédex didn’t load."
          message="Higher or Lower needs the National Dex data. Check your connection and try again."
          onRetry={retry}
        />
      )}

      {state.status === 'ready' && phase === 'setup' && (
        <div className="animate-fade-up">
          <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4 sm:px-7">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl border-2 border-line bg-night text-sun">
                <TargetIcon size={19} weight="bold" aria-hidden="true" />
              </span>
              <h2 className="font-display text-xl font-extrabold text-ink sm:text-2xl">
                Pick your stat
              </h2>
            </div>
            <span className="chip border-line bg-surface text-ink">
              <TrophyIcon size={14} weight="bold" aria-hidden="true" />
              Best {best}
            </span>
          </div>

          <div className="p-5 sm:p-7">
            <div
              role="group"
              aria-label="Choose which stat to compare"
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
            >
              {STAT_IDS.map((id) => {
                const def = getStatDef(id);
                const StatIcon = STAT_ICONS[id];
                const isSelected = id === selected;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelected(id)}
                    className={`flex min-h-[70px] items-center gap-3 rounded-2xl border-2 border-line px-3.5 py-3 text-left transition-[transform,box-shadow,background-color] duration-150 ${
                      id === 'random' ? 'col-span-2 sm:col-span-3 lg:col-span-2' : ''
                    } ${
                      isSelected
                        ? '-translate-y-0.5 bg-sun text-sun-ink shadow-hard-sm'
                        : 'bg-surface text-ink hover:-translate-y-0.5 hover:bg-surface-2 hover:shadow-hard-sm'
                    }`}
                  >
                    <span
                      className={`flex size-9 shrink-0 items-center justify-center rounded-xl border-2 border-line ${
                        isSelected ? 'bg-night text-sun' : 'bg-surface-2 text-ink'
                      }`}
                      aria-hidden="true"
                    >
                      <StatIcon size={19} weight="bold" />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="font-display text-[17px] font-bold leading-tight">
                        {def.label}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          isSelected ? 'text-sun-ink/75' : 'text-ink-faint'
                        }`}
                      >
                        {STAT_TAGLINES[id]}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex flex-col gap-4 border-y-2 border-line-soft py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:py-5">
              <div>
                <p className="font-display text-lg font-bold leading-tight text-ink">
                  {selected === 'random' ? 'Random stat' : selectedDef.label}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                  Ties count as equal.
                </p>
              </div>
              <button type="button" className="btn btn-primary shrink-0" onClick={beginRun}>
                <PlayIcon size={18} weight="fill" aria-hidden="true" />
                Start run
              </button>
            </div>
          </div>
        </div>
      )}

      {state.status === 'ready' && phase === 'playing' && left && right && activeStat && (
        <div className="animate-fade-up">
          <div className="arena-bg flex flex-wrap items-center justify-between gap-3 border-b-2 border-line px-4 py-3.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-2" aria-label="Run stats">
              <span className="chip border-line bg-night text-sun">
                {(() => {
                  const StatIcon = STAT_ICONS[activeStat.id];
                  return <StatIcon size={14} weight="bold" aria-hidden="true" />;
                })()}
                {activeStat.label}
              </span>
              <span className="chip border-line bg-surface text-ink">
                Streak <AnimatedScore value={streak} className="font-pixel text-sm font-bold leading-none" />
              </span>
              <span className="chip border-line bg-surface text-ink">
                <TrophyIcon size={14} weight="bold" aria-hidden="true" />
                Best <strong className="font-pixel text-sm leading-none">{bestShown}</strong>
              </span>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm px-2.5 text-ink-soft hover:text-ink"
              onClick={handleQuit}
              disabled={revealed}
            >
              <FlagIcon size={15} weight="bold" aria-hidden="true" />
              End run
            </button>
          </div>

          <div className="dot-grid p-4 sm:p-7">
            <div className="grid items-stretch gap-3 md:grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,1fr)] md:gap-0">
              {/* Current Pokémon */}
              <article
                key={`left-${left.id}`}
                className="animate-pop flex flex-col items-center rounded-[1.5rem] border-2 border-line bg-surface p-4 text-center shadow-hard-sm sm:p-5"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="pixel-label text-ink-faint">{pokemonNumber(left)}</span>
                  <span className="pixel-label text-ink-faint">Current</span>
                </div>
                <Sprite
                  id={left.spriteId}
                  alt={left.name}
                  eager
                  className="mt-1 h-36 w-36 sm:h-44 sm:w-44"
                  imgClassName="drop-shadow-[0_10px_0_rgba(17,24,39,0.08)]"
                />
                <h2 className="mt-1.5 font-display text-[26px] font-extrabold leading-tight text-ink">
                  {left.name}
                </h2>
                <div className="mt-3 w-full rounded-2xl border-2 border-line bg-canvas px-3 py-2.5">
                  <span className="pixel-label block text-[0.62rem] text-ink-faint">
                    {activeStat.label}
                  </span>
                  <span className="mt-1 block font-pixel text-[32px] font-bold leading-none text-ink">
                    {activeStat.format(activeStat.value(left))}
                  </span>
                </div>
              </article>

              <div className="flex items-center justify-center md:px-1.5" aria-hidden="true">
                <span className="flex size-10 items-center justify-center rounded-full border-2 border-line bg-sun font-pixel text-[11px] font-bold uppercase text-sun-ink shadow-hard-sm">
                  vs
                </span>
              </div>

              {/* Challenger */}
              <article
                key={`right-${right.id}`}
                className={`animate-slide-in-right relative flex flex-col items-center rounded-[1.5rem] border-2 bg-surface p-4 text-center sm:p-5 ${
                  revealed
                    ? feedback.correct
                      ? 'animate-success-pulse border-success'
                      : 'animate-shake border-danger'
                    : 'border-line shadow-hard-sm'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="pixel-label text-ink-faint">{pokemonNumber(right)}</span>
                  <span className="pixel-label text-ink-faint">Challenger</span>
                </div>
                <Sprite
                  id={right.spriteId}
                  alt={right.name}
                  eager
                  className="mt-1 h-36 w-36 sm:h-44 sm:w-44"
                  imgClassName="drop-shadow-[0_10px_0_rgba(17,24,39,0.08)]"
                />
                <h2 className="mt-1.5 font-display text-[26px] font-extrabold leading-tight text-ink">
                  {right.name}
                </h2>
                <div
                  className={`mt-3 w-full rounded-2xl border-2 px-3 py-2.5 transition-colors ${
                    revealed
                      ? feedback.correct
                        ? 'border-success bg-success-soft'
                        : 'border-danger bg-danger-soft'
                      : 'border-line bg-night'
                  }`}
                >
                  <span
                    className={`pixel-label block text-[0.62rem] ${
                      revealed ? 'text-ink-soft' : 'text-cream/70'
                    }`}
                  >
                    {activeStat.label}
                  </span>
                  <span
                    className={`mt-1 block font-pixel text-[32px] font-bold leading-none ${
                      revealed
                        ? feedback.correct
                          ? 'text-success'
                          : 'text-danger'
                        : 'text-sun'
                    }`}
                  >
                    {revealed ? activeStat.format(activeStat.value(right)) : '???'}
                  </span>
                </div>
              </article>
            </div>

            <div className="mt-4 min-h-[4.25rem]" aria-live="polite">
              {feedback ? (
                <div
                  className={`flex items-start gap-3 rounded-2xl border-2 px-4 py-3 ${
                    feedback.correct
                      ? 'animate-pop border-success bg-success-soft'
                      : 'animate-wrong border-danger bg-danger-soft'
                  }`}
                >
                  {feedback.correct ? (
                    <CheckCircleIcon
                      size={24}
                      weight="fill"
                      className="mt-0.5 shrink-0 text-success"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircleIcon
                      size={24}
                      weight="fill"
                      className="mt-0.5 shrink-0 text-danger"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      className={`font-display text-lg font-extrabold leading-tight ${
                        feedback.correct ? 'text-success' : 'text-danger'
                      }`}
                    >
                      {feedback.correct ? 'Correct!' : 'Not quite.'}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold leading-snug text-ink-soft">
                      {feedback.correct
                        ? feedback.outcome
                        : `${right.name}’s ${activeStat.label} was ${feedback.outcome}`}
                    </p>
                  </div>
                  <div className="relative hidden shrink-0 rounded-xl border-2 border-line bg-surface p-1 shadow-hard-sm sm:block">
                    <Sprite
                      id={right.spriteId}
                      alt={right.name}
                      eager
                      className="h-14 w-14"
                    />
                    <span
                      className={`absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full border-2 border-line text-white shadow-hard-sm ${
                        feedback.correct ? 'bg-success' : 'bg-danger'
                      }`}
                    >
                      {feedback.correct ? (
                        <CheckCircleIcon size={14} weight="fill" aria-hidden="true" />
                      ) : (
                        <XCircleIcon size={14} weight="fill" aria-hidden="true" />
                      )}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="flex min-h-[4.25rem] items-center justify-center text-center text-sm font-semibold text-ink-faint">
                  Make your call — one wrong answer ends the run.
                </p>
              )}
            </div>

            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              {CHOICES.map((choice) => {
                const copy = CHOICE_COPY[choice];
                const ChoiceIcon = copy.icon;
                return (
                  <button
                    key={choice}
                    type="button"
                    className="btn w-full justify-between px-4 py-3.5 text-lg sm:px-5"
                    onClick={() => handleAnswer(choice)}
                    disabled={revealed}
                    aria-keyshortcuts={copy.keyShortcut}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className="flex size-8 items-center justify-center rounded-lg border-2 border-line bg-surface-2 text-ink"
                        aria-hidden="true"
                      >
                        <ChoiceIcon size={17} weight="bold" />
                      </span>
                      {copy.label}
                    </span>
                    <kbd className="kbd hidden sm:inline-flex">{copy.keyHint}</kbd>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {state.status === 'ready' && phase === 'gameover' && result && (
        <div className="animate-fade-up">
          <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4 sm:px-7">
            <span className="chip border-line bg-night text-sun">Run over</span>
            <span className="pixel-label text-ink-faint">
              {result.stat.label} · Higher or Lower
            </span>
          </div>

          <div className="px-5 py-8 text-center sm:px-8 sm:py-10">
            <h2
              ref={gameOverHeadingRef}
              tabIndex={-1}
              className="font-display text-4xl font-extrabold leading-none tracking-tight text-ink outline-none sm:text-5xl"
            >
              Run over!
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[15px] text-ink-soft">
              {result.newRecord
                ? 'That’s a new personal best. The cabinet remembers.'
                : 'The next record is yours to take. One more run?'}
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <div className="min-w-[9.5rem] rounded-2xl border-2 border-line bg-canvas px-6 py-4">
                <span className="pixel-label text-ink-faint">Final streak</span>
                <span className="mt-1 block font-pixel text-5xl font-bold leading-none text-ink">
                  {result.streak}
                </span>
              </div>
              <div className="min-w-[9.5rem] rounded-2xl border-2 border-line bg-sun px-6 py-4 text-sun-ink">
                <span className="pixel-label">Best</span>
                <span className="mt-1 block font-pixel text-5xl font-bold leading-none">
                  {result.best}
                </span>
              </div>
            </div>

            {result.newRecord && (
              <p className="mt-4 inline-flex">
                <span className="chip border-success bg-success-soft text-success">
                  <TrophyIcon size={14} weight="bold" aria-hidden="true" />
                  New best!
                </span>
              </p>
            )}

            <div className="mx-auto mt-6 max-w-lg rounded-2xl border-2 border-line-soft bg-surface-2/70 px-4 py-4 text-left sm:px-5">
              <span className="pixel-label text-ink-faint">The reveal</span>
              <p className="mt-1 font-display text-xl font-extrabold leading-tight text-ink">
                {result.right.name}’s {result.stat.label} was{' '}
                {result.stat.format(result.stat.value(result.right))}.
              </p>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink-soft">
                {result.outcome} You called{' '}
                <strong className="text-ink">{CHOICE_COPY[result.choice].label.toLowerCase()}</strong>.
              </p>
            </div>

            <div className="mt-7 flex flex-col-reverse justify-center gap-3 sm:flex-row">
              <button type="button" className="btn btn-primary" onClick={beginRun}>
                <ArrowClockwiseIcon size={18} weight="bold" aria-hidden="true" />
                Try again
              </button>
              <button type="button" className="btn bg-surface" onClick={handleChangeStat}>
                Change stat
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
