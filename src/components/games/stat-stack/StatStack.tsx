import { useCallback, useEffect, useRef, useState } from 'react';
import type { Icon } from '@phosphor-icons/react';
import {
  ArrowClockwiseIcon,
  CheckCircleIcon,
  FlagIcon,
  GaugeIcon,
  HeartIcon,
  LightningIcon,
  PlayIcon,
  RulerIcon,
  ScalesIcon,
  SwordIcon,
  TargetIcon,
  TrophyIcon,
  XCircleIcon,
} from '@phosphor-icons/react';
import LoadError from '@/components/ui/LoadError';
import Sprite from '@/components/ui/Sprite';
import { versionedNumber, type Pokemon } from '@/lib/pokemon';
import { STORAGE_KEYS, readBest, saveBest } from '@/lib/storage';
import { usePokedex } from '@/lib/usePokedex';
import {
  FEEDBACK_MS,
  STACK_SIZE,
  START_LIVES,
  buildRound,
  describeOrder,
  formatStatValue,
  isCorrectOrder,
  type StackRound,
  type StackStatId,
} from './logic';

const STAT_ICONS: Record<StackStatId, Icon> = {
  weight: ScalesIcon,
  height: RulerIcon,
  attack: SwordIcon,
  speed: LightningIcon,
  hp: HeartIcon,
  capture: TargetIcon,
};

type Phase = 'setup' | 'playing' | 'gameover';

interface Feedback {
  correct: boolean;
}

interface RunResult {
  score: number;
  best: number;
  newRecord: boolean;
}

function StackSkeleton() {
  return (
    <div className="panel overflow-hidden" aria-busy="true" aria-label="Loading Stat Stack">
      <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4">
        <div className="skeleton h-8 w-40" />
        <div className="skeleton h-8 w-24" />
      </div>
      <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-7 lg:grid-cols-4">
        {[0, 1, 2, 3].map((card) => (
          <div key={card} className="rounded-[1.4rem] border-2 border-line-soft p-5">
            <div className="skeleton mx-auto h-28 w-28 rounded-full" />
            <div className="skeleton mx-auto mt-4 h-7 w-28" />
            <div className="skeleton mx-auto mt-3 h-14 w-full" />
          </div>
        ))}
      </div>
      <div className="px-5 pb-7 sm:px-7">
        <div className="skeleton h-14 w-full rounded-2xl" />
      </div>
      <span className="sr-only">Loading the Pokédex…</span>
    </div>
  );
}

export default function StatStack() {
  const { state, retry } = usePokedex();
  const [phase, setPhase] = useState<Phase>('setup');
  const [round, setRound] = useState<StackRound | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(START_LIVES);
  const [best, setBest] = useState(0);
  const [result, setResult] = useState<RunResult | null>(null);

  const timerRef = useRef<number | null>(null);
  const previousStatRef = useRef<StackStatId | undefined>(undefined);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  useEffect(() => {
    if (state.status === 'ready' && phase === 'setup') {
      setBest(readBest(STORAGE_KEYS.statStack));
    }
  }, [phase, state.status]);

  useEffect(() => {
    if (phase === 'gameover') {
      resultHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  const startRound = useCallback((pool: readonly Pokemon[]) => {
    const next = buildRound(pool, Math.random, previousStatRef.current);
    previousStatRef.current = next.stat.id as StackStatId;
    setRound(next);
    setPicked([]);
    setFeedback(null);
  }, []);

  const beginRun = useCallback(() => {
    if (state.status !== 'ready') return;
    clearTimer();
    previousStatRef.current = undefined;
    setScore(0);
    setLives(START_LIVES);
    setResult(null);
    setBest(readBest(STORAGE_KEYS.statStack));
    startRound(state.data.pokemon);
    setPhase('playing');
  }, [clearTimer, startRound, state]);

  const finishRun = useCallback((finalScore: number) => {
    const key = STORAGE_KEYS.statStack;
    const newRecord = finalScore > 0 ? saveBest(key, finalScore) : false;
    const nextBest = Math.max(readBest(key), finalScore);
    setBest(nextBest);
    setResult({ score: finalScore, best: nextBest, newRecord });
    setFeedback(null);
    setPhase('gameover');
  }, []);

  const handlePick = useCallback(
    (pokemon: Pokemon) => {
      if (phase !== 'playing' || feedback !== null || !round || state.status !== 'ready') return;

      const nextPicked = picked.includes(pokemon.id)
        ? picked.filter((id) => id !== pokemon.id)
        : [...picked, pokemon.id];
      setPicked(nextPicked);

      if (nextPicked.length < STACK_SIZE) return;

      const pickedPokemon = nextPicked.map((id) => {
        const found = round.cards.find((card) => card.id === id);
        if (!found) throw new Error(`Unknown card ${id}`);
        return found;
      });
      const correct = isCorrectOrder(pickedPokemon, round.stat);
      setFeedback({ correct });

      const nextScore = correct ? score + 1 : score;
      const nextLives = correct ? lives : lives - 1;
      if (correct) setScore(nextScore);
      else setLives(nextLives);

      timerRef.current = window.setTimeout(
        () => {
          timerRef.current = null;
          if (nextLives <= 0) {
            finishRun(nextScore);
          } else {
            startRound(state.data.pokemon);
          }
        },
        correct ? FEEDBACK_MS.correct : FEEDBACK_MS.wrong,
      );
    },
    [feedback, finishRun, lives, phase, picked, round, score, startRound, state],
  );

  const handleQuit = useCallback(() => {
    if (phase !== 'playing' && phase !== 'gameover') return;
    clearTimer();
    if (phase === 'playing' && score > 0) {
      saveBest(STORAGE_KEYS.statStack, score);
      setBest(readBest(STORAGE_KEYS.statStack));
    }
    setRound(null);
    setPicked([]);
    setFeedback(null);
    setScore(0);
    setLives(START_LIVES);
    setResult(null);
    setPhase('setup');
  }, [clearTimer, phase, score]);

  useEffect(() => {
    if (phase !== 'playing' || feedback !== null || !round) return;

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

      const index = Number(event.key) - 1;
      if (Number.isInteger(index) && index >= 0 && index < STACK_SIZE) {
        const card = round.cards[index];
        if (card) {
          event.preventDefault();
          handlePick(card);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [feedback, handlePick, phase, round]);

  const revealed = feedback !== null;
  const bestShown = Math.max(best, score);

  return (
    <section
      aria-labelledby="stack-title"
      className="mx-auto w-full max-w-[1120px] px-5 pb-16 pt-8 sm:px-8 sm:pt-10"
    >
      <header className="mb-7">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="chip border-transparent bg-[#A78BFA] text-[#1E1245]">Game 05</span>
          <span className="pixel-label text-ink-faint">Order by stat</span>
        </div>
        <h1
          id="stack-title"
          className="mt-3 font-display text-5xl font-extrabold leading-[0.95] tracking-tight text-ink sm:text-6xl"
        >
          Stat Stack
        </h1>
        <p className="mt-2.5 max-w-xl text-[15px] leading-relaxed text-ink-soft sm:text-base">
          Four Pokémon, one stat. Tap them from lowest to highest before you second-guess yourself.
        </p>
      </header>

      {state.status === 'loading' && <StackSkeleton />}

      {state.status === 'error' && (
        <LoadError
          title="The Pokédex didn’t load."
          message="Stat Stack needs the National Dex data to build its rounds. Check your connection and try again."
          onRetry={retry}
        />
      )}

      {state.status === 'ready' && phase === 'setup' && (
        <div className="panel animate-fade-up overflow-hidden">
          <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4 sm:px-7">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl border-2 border-line bg-night text-sun">
                <GaugeIcon size={19} weight="bold" aria-hidden="true" />
              </span>
              <h2 className="font-display text-xl font-extrabold text-ink sm:text-2xl">
                How high can you stack?
              </h2>
            </div>
            <span className="chip border-line bg-surface text-ink">
              <TrophyIcon size={14} weight="bold" aria-hidden="true" />
              Best {best}
            </span>
          </div>

          <div className="p-5 sm:p-7">
            <p className="max-w-2xl text-[15px] leading-relaxed text-ink-soft">
              Each round picks one stat and four Pokémon. Tap the cards from lowest to highest value,
              then lock in your order. A perfect stack scores one point. A wrong order costs one of
              your three lives. Stats change every round.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                {
                  icon: TargetIcon,
                  title: 'Four cards',
                  body: 'Tap a card to place it. Tap it again to take it back before you pick the fourth.',
                },
                {
                  icon: HeartIcon,
                  title: 'Three lives',
                  body: 'Every round has four different values, so there are no ties to argue about.',
                },
                {
                  icon: LightningIcon,
                  title: 'Six stats',
                  body: 'Weight, height, Attack, Speed, HP and catch rate rotate as you play.',
                },
              ].map((rule) => {
                const RuleIcon = rule.icon;
                return (
                  <div
                    key={rule.title}
                    className="rounded-2xl border-2 border-line-soft bg-surface-2/60 p-4"
                  >
                    <span
                      className="flex size-9 items-center justify-center rounded-xl border-2 border-line bg-night text-sun"
                      aria-hidden="true"
                    >
                      <RuleIcon size={18} weight="bold" />
                    </span>
                    <p className="mt-3 font-display text-lg font-bold leading-tight text-ink">
                      {rule.title}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{rule.body}</p>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-col gap-4 rounded-2xl border-2 border-line-soft bg-surface-2/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-5">
              <div>
                <p className="font-display text-lg font-bold leading-tight text-ink">
                  Ready to sort?
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                  Use keys 1–4 for the four cards if you prefer the keyboard.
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

      {state.status === 'ready' && phase === 'playing' && round && (
        <div className="panel animate-fade-up overflow-hidden">
          <div className="arena-bg flex flex-wrap items-center justify-between gap-3 border-b-2 border-line px-4 py-3.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-2" aria-label="Run stats">
              <span className="chip border-line bg-night text-sun">
                {(() => {
                  const StatIcon = STAT_ICONS[round.stat.id as StackStatId];
                  return <StatIcon size={14} weight="bold" aria-hidden="true" />;
                })()}
                {round.stat.label}
              </span>
              <span className="chip border-line bg-surface text-ink">
                Solved <strong className="font-pixel text-sm leading-none">{score}</strong>
              </span>
              <span
                className="chip border-line bg-surface text-ink"
                aria-label={`${lives} of ${START_LIVES} lives left`}
              >
                {Array.from({ length: START_LIVES }, (_, index) => (
                  <HeartIcon
                    key={index}
                    size={14}
                    weight="fill"
                    aria-hidden="true"
                    className={index < lives ? 'text-danger' : 'text-line-soft'}
                  />
                ))}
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
            >
              <FlagIcon size={15} weight="bold" aria-hidden="true" />
              End run
            </button>
          </div>

          <div className="dot-grid p-4 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-lg font-bold text-ink sm:text-xl">
                Order from lowest to highest{' '}
                <span className="text-brand-strong">{round.stat.label.toLowerCase()}</span>
              </p>
              <span className="pixel-label text-ink-faint">
                {picked.length}/{STACK_SIZE} picked
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {round.cards.map((card, index) => {
                const playerRank = picked.indexOf(card.id);
                const isPicked = playerRank >= 0;
                const correctRank = round.ordered.findIndex((entry) => entry.id === card.id);
                const wasRight = revealed && playerRank === correctRank;

                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => handlePick(card)}
                    disabled={revealed}
                    aria-pressed={isPicked}
                    aria-keyshortcuts={String(index + 1)}
                    aria-label={`${card.name}${isPicked ? `, pick ${playerRank + 1}` : ''}`}
                    className={`relative flex flex-col items-center rounded-[1.4rem] border-2 bg-surface p-3 text-center transition-[transform,box-shadow,border-color,background-color] duration-150 sm:p-4 ${
                      revealed
                        ? wasRight
                          ? 'border-success'
                          : 'border-danger'
                        : isPicked
                          ? '-translate-y-1 border-line shadow-hard-sm ring-2 ring-sun'
                          : 'border-line shadow-hard-sm hover:-translate-y-0.5 hover:shadow-hard'
                    } disabled:cursor-default`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="pixel-label text-[0.6rem] text-ink-faint">
                        {versionedNumber(card.id)}
                      </span>
                      {revealed ? (
                        <span
                          className={`chip border-transparent px-2 py-0.5 ${
                            wasRight
                              ? 'bg-success-soft text-success'
                              : 'bg-danger-soft text-danger'
                          }`}
                        >
                          #{correctRank + 1}
                        </span>
                      ) : isPicked ? (
                        <span className="chip border-transparent bg-sun px-2 py-0.5 text-sun-ink">
                          Pick {playerRank + 1}
                        </span>
                      ) : (
                        <span className="chip border-line-soft bg-canvas px-2 py-0.5 text-ink-faint">
                          {index + 1}
                        </span>
                      )}
                    </div>

                    <Sprite
                      id={card.spriteId}
                      alt={card.name}
                      eager
                      className="mt-1 h-24 w-24 sm:h-28 sm:w-28"
                    />
                    <h2 className="mt-1 font-display text-xl font-extrabold leading-tight text-ink">
                      {card.name}
                    </h2>

                    <div
                      className={`mt-2.5 w-full rounded-xl border-2 px-2 py-2 ${
                        revealed
                          ? wasRight
                            ? 'border-success bg-success-soft'
                            : 'border-danger bg-danger-soft'
                          : isPicked
                            ? 'border-line bg-canvas'
                            : 'border-line bg-night'
                      }`}
                    >
                      <span
                        className={`pixel-label block text-[0.58rem] ${
                          revealed || isPicked ? 'text-ink-faint' : 'text-cream/70'
                        }`}
                      >
                        {round.stat.shortLabel}
                      </span>
                      <span
                        className={`mt-0.5 block font-pixel text-2xl font-bold leading-none ${
                          revealed
                            ? wasRight
                              ? 'text-success'
                              : 'text-danger'
                            : isPicked
                              ? 'text-ink'
                              : 'text-sun'
                        }`}
                      >
                        {revealed ? formatStatValue(round.stat, card) : '???'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 min-h-[4.25rem]" aria-live="polite">
              {feedback ? (
                <div
                  className={`flex items-start gap-3 rounded-2xl border-2 px-4 py-3 ${
                    feedback.correct
                      ? 'border-success bg-success-soft'
                      : 'border-danger bg-danger-soft'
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
                  <div className="min-w-0">
                    <p
                      className={`font-display text-lg font-extrabold leading-tight ${
                        feedback.correct ? 'text-success' : 'text-danger'
                      }`}
                    >
                      {feedback.correct ? 'Perfect stack!' : 'Not quite.'}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold leading-snug text-ink-soft">
                      {describeOrder(round.ordered, round.stat)}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="flex min-h-[4.25rem] items-center justify-center text-center text-sm font-semibold text-ink-faint">
                  Tap the cards from lowest to highest. Tap a picked card to undo it.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {state.status === 'ready' && phase === 'gameover' && result && (
        <div className="panel animate-fade-up overflow-hidden">
          <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4 sm:px-7">
            <span className="chip border-line bg-night text-sun">Out of lives</span>
            <span className="pixel-label text-ink-faint">Stat Stack</span>
          </div>

          <div className="px-5 py-8 text-center sm:px-8 sm:py-10">
            <h2
              ref={resultHeadingRef}
              tabIndex={-1}
              className="font-display text-4xl font-extrabold leading-none tracking-tight text-ink outline-none sm:text-5xl"
            >
              Stack toppled!
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[15px] text-ink-soft">
              {result.newRecord
                ? 'That’s a new personal best. The cabinet remembers.'
                : 'One more run to beat your best?'}
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <div className="min-w-[9.5rem] rounded-2xl border-2 border-line bg-canvas px-6 py-4">
                <span className="pixel-label text-ink-faint">Rounds solved</span>
                <span className="mt-1 block font-pixel text-5xl font-bold leading-none text-ink">
                  {result.score}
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

            <div className="mt-7 flex flex-col-reverse justify-center gap-3 sm:flex-row">
              <button type="button" className="btn btn-primary" onClick={beginRun}>
                <ArrowClockwiseIcon size={18} weight="bold" aria-hidden="true" />
                Try again
              </button>
              <button type="button" className="btn bg-surface" onClick={handleQuit}>
                Back to rules
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
