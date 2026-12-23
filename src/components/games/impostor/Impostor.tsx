import { useCallback, useEffect, useRef, useState } from 'react';
import type { Icon } from '@phosphor-icons/react';
import {
  ArrowClockwiseIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  ClockIcon,
  FlagIcon,
  HeartIcon,
  HourglassIcon,
  LightningIcon,
  ListChecksIcon,
  PlayIcon,
  RulerIcon,
  ScalesIcon,
  SwordIcon,
  TagIcon,
  TrophyIcon,
  XCircleIcon,
} from '@phosphor-icons/react';
import LoadError from '@/components/ui/LoadError';
import Sprite from '@/components/ui/Sprite';
import { versionedNumber, type Pokemon } from '@/lib/pokemon';
import { STORAGE_KEYS, readBest, saveBest } from '@/lib/storage';
import { usePokedex } from '@/lib/usePokedex';
import RoundTimer from './RoundTimer';
import {
  IMPOSTOR_CONFIG,
  IMPOSTOR_RULES,
  pickPuzzle,
  type ImpostorPuzzle,
  type ImpostorRuleId,
} from './logic';

const RULE_ICONS: Record<ImpostorRuleId, Icon> = {
  generation: HourglassIcon,
  'shared-type': TagIcon,
  heaviest: ScalesIcon,
  tallest: RulerIcon,
  fastest: LightningIcon,
  attack: SwordIcon,
};

const FEEDBACK_MS = {
  correct: 1500,
  wrong: 3200,
} as const;

const KEY_HINTS = ['1', '2', '3', '4'] as const;

const numberFormat = new Intl.NumberFormat('en-US');

type Phase = 'setup' | 'playing' | 'gameover';
type FinishReason = 'out-of-lives' | 'quit';

interface Feedback {
  chosenId: number | null;
  correct: boolean;
  timedOut: boolean;
}

interface RunResult {
  streak: number;
  best: number;
  newRecord: boolean;
  reason: FinishReason;
}

function ImpostorSkeleton() {
  return (
    <div className="panel overflow-hidden" aria-busy="true" aria-label="Loading The Impostor">
      <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4 sm:px-7">
        <div className="skeleton h-8 w-44" />
        <div className="skeleton h-8 w-24" />
      </div>
      <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-7 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div key={item} className="skeleton h-24 w-full rounded-2xl" />
        ))}
      </div>
      <div className="px-5 pb-7 sm:px-7">
        <div className="skeleton h-14 w-full rounded-2xl" />
      </div>
      <span className="sr-only">Loading the Pokédex…</span>
    </div>
  );
}

export default function Impostor() {
  const { state, retry } = usePokedex();
  const pool = state.status === 'ready' ? state.data.pokemon : null;

  const [phase, setPhase] = useState<Phase>('setup');
  const [puzzle, setPuzzle] = useState<ImpostorPuzzle | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [lives, setLives] = useState<number>(IMPOSTOR_CONFIG.lives);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [roundNumber, setRoundNumber] = useState(0);
  const [roundKey, setRoundKey] = useState(0);
  const [result, setResult] = useState<RunResult | null>(null);

  const previousRef = useRef<{ ruleId: ImpostorRuleId | null; signature: string | null }>({
    ruleId: null,
    signature: null,
  });
  const advanceTimerRef = useRef<number | null>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);

  const clearAdvanceTimer = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearAdvanceTimer, [clearAdvanceTimer]);

  useEffect(() => {
    if (state.status === 'ready' && phase === 'setup') {
      setBest(readBest(STORAGE_KEYS.impostor));
    }
  }, [phase, state.status]);

  useEffect(() => {
    if (phase === 'gameover') {
      resultHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  const spawnPuzzle = useCallback(() => {
    if (!pool) return;
    const next = pickPuzzle(pool, Math.random, {
      ruleId: previousRef.current.ruleId,
      signature: previousRef.current.signature,
    });
    previousRef.current = { ruleId: next.rule.id, signature: next.signature };
    setPuzzle(next);
    setFeedback(null);
    setRoundNumber((current) => current + 1);
    setRoundKey((current) => current + 1);
  }, [pool]);

  const finishRun = useCallback(
    (reason: FinishReason, finalStreak: number) => {
      clearAdvanceTimer();
      const key = STORAGE_KEYS.impostor;
      const newRecord = saveBest(key, finalStreak);
      const nextBest = Math.max(readBest(key), finalStreak);
      setBest(nextBest);
      setResult({ streak: finalStreak, best: nextBest, newRecord, reason });
      setFeedback(null);
      setPuzzle(null);
      setPhase('gameover');
    },
    [clearAdvanceTimer],
  );

  const proceed = useCallback(
    (nextLives: number, nextStreak: number) => {
      clearAdvanceTimer();
      if (nextLives <= 0) {
        finishRun('out-of-lives', nextStreak);
        return;
      }
      spawnPuzzle();
    },
    [clearAdvanceTimer, finishRun, spawnPuzzle],
  );

  const scheduleProceed = useCallback(
    (delay: number, nextLives: number, nextStreak: number) => {
      clearAdvanceTimer();
      advanceTimerRef.current = window.setTimeout(() => {
        advanceTimerRef.current = null;
        proceed(nextLives, nextStreak);
      }, delay);
    },
    [clearAdvanceTimer, proceed],
  );

  const beginRun = useCallback(() => {
    if (!pool) return;
    clearAdvanceTimer();
    previousRef.current = { ruleId: null, signature: null };
    const first = pickPuzzle(pool);
    previousRef.current = { ruleId: first.rule.id, signature: first.signature };
    setLives(IMPOSTOR_CONFIG.lives);
    setStreak(0);
    setBest(readBest(STORAGE_KEYS.impostor));
    setResult(null);
    setFeedback(null);
    setPuzzle(first);
    setRoundNumber(1);
    setRoundKey((current) => current + 1);
    setPhase('playing');
  }, [clearAdvanceTimer, pool]);

  const handleTimeout = useCallback(() => {
    if (phase !== 'playing' || feedback !== null || !puzzle) return;
    const nextLives = lives - 1;
    setLives(nextLives);
    setFeedback({ chosenId: null, correct: false, timedOut: true });
    scheduleProceed(FEEDBACK_MS.wrong, nextLives, streak);
  }, [feedback, lives, phase, puzzle, scheduleProceed, streak]);

  const handleChoice = useCallback(
    (pokemon: Pokemon) => {
      if (phase !== 'playing' || feedback !== null || !puzzle) return;
      const correct = pokemon.id === puzzle.impostorId;
      if (correct) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        setFeedback({ chosenId: pokemon.id, correct: true, timedOut: false });
        scheduleProceed(FEEDBACK_MS.correct, lives, nextStreak);
      } else {
        const nextLives = lives - 1;
        setLives(nextLives);
        setFeedback({ chosenId: pokemon.id, correct: false, timedOut: false });
        scheduleProceed(FEEDBACK_MS.wrong, nextLives, streak);
      }
    },
    [feedback, lives, phase, puzzle, scheduleProceed, streak],
  );

  const handleNextNow = useCallback(() => {
    if (phase !== 'playing' || feedback === null || !puzzle) return;
    proceed(lives, streak);
  }, [feedback, lives, phase, proceed, puzzle, streak]);

  const handleQuit = useCallback(() => {
    if (phase !== 'playing' || feedback !== null) return;
    finishRun('quit', streak);
  }, [feedback, finishRun, phase, streak]);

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
      if (feedback !== null || !puzzle) return;
      const index = KEY_HINTS.indexOf(event.key as (typeof KEY_HINTS)[number]);
      if (index === -1) return;
      const option = puzzle.options[index];
      if (!option) return;
      event.preventDefault();
      handleChoice(option);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [feedback, handleChoice, phase, puzzle]);

  const revealed = feedback !== null;
  const bestShown = Math.max(best, streak);
  const chosenPokemon =
    feedback && feedback.chosenId !== null && puzzle
      ? (puzzle.options.find((pokemon) => pokemon.id === feedback.chosenId) ?? null)
      : null;

  return (
    <section
      aria-labelledby="impostor-title"
      className="mx-auto w-full max-w-[1120px] px-5 pb-16 pt-8 sm:px-8 sm:pt-10"
    >
      <header className="mb-7">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="chip border-transparent bg-[#34D399] text-[#05271C]">Game 03</span>
          <span className="pixel-label text-ink-faint">Odd one out</span>
        </div>
        <h1
          id="impostor-title"
          className="mt-3 font-display text-5xl font-extrabold leading-[0.95] tracking-tight text-ink sm:text-6xl"
        >
          The Impostor
        </h1>
        <p className="mt-2.5 max-w-xl text-[15px] leading-relaxed text-ink-soft sm:text-base">
          Four Pokémon, one rule, ten seconds. Spot the one that doesn’t belong.
        </p>
      </header>

      {state.status === 'loading' && <ImpostorSkeleton />}

      {state.status === 'error' && (
        <LoadError
          title="The Pokédex didn’t load."
          message="The Impostor needs the National Dex data to build its boards. Check your connection and try again."
          onRetry={retry}
        />
      )}

      {state.status === 'ready' && phase === 'setup' && (
        <div className="panel animate-fade-up overflow-hidden">
          <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4 sm:px-7">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl border-2 border-line bg-night text-sun">
                <ListChecksIcon size={19} weight="bold" aria-hidden="true" />
              </span>
              <h2 className="font-display text-xl font-extrabold text-ink sm:text-2xl">
                How it works
              </h2>
            </div>
            <span className="chip border-line bg-surface text-ink">
              <TrophyIcon size={14} weight="bold" aria-hidden="true" />
              Best {numberFormat.format(best)}
            </span>
          </div>

          <div className="p-5 sm:p-7">
            <p className="max-w-2xl text-[15px] leading-relaxed text-ink-soft">
              Four Pokémon show up. Three follow a rule, one breaks it. Every round names the
              rule — tap the impostor before the clock runs out. A correct call keeps your streak
              alive; a miss or a timeout costs a life. Three lives, endless rounds.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {IMPOSTOR_RULES.map((rule) => {
                const RuleIcon = RULE_ICONS[rule.id];
                return (
                  <div
                    key={rule.id}
                    className="flex items-start gap-3 rounded-2xl border-2 border-line-soft bg-surface-2/60 p-3.5"
                  >
                    <span
                      className="flex size-9 shrink-0 items-center justify-center rounded-xl border-2 border-line bg-surface text-ink"
                      aria-hidden="true"
                    >
                      <RuleIcon size={18} weight="bold" />
                    </span>
                    <div>
                      <p className="font-display text-[17px] font-bold leading-tight text-ink">
                        {rule.label}
                      </p>
                      <p className="mt-0.5 text-sm leading-snug text-ink-soft">{rule.short}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-col gap-4 rounded-2xl border-2 border-line-soft bg-canvas p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-5">
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-ink-soft">
                <span className="inline-flex items-center gap-1.5">
                  <HeartIcon
                    size={16}
                    weight="fill"
                    className="text-brand"
                    aria-hidden="true"
                  />
                  {IMPOSTOR_CONFIG.lives} lives
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ClockIcon size={16} weight="bold" aria-hidden="true" />
                  {IMPOSTOR_CONFIG.roundMs / 1000} seconds per round
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <LightningIcon size={16} weight="bold" aria-hidden="true" />
                  Endless streak
                </span>
              </div>
              <button type="button" className="btn btn-primary shrink-0" onClick={beginRun}>
                <PlayIcon size={18} weight="fill" aria-hidden="true" />
                Start run
              </button>
            </div>
          </div>
        </div>
      )}

      {state.status === 'ready' && phase === 'playing' && puzzle && (
        <>
          <div className="panel animate-fade-up overflow-hidden">
            <div className="arena-bg flex flex-wrap items-center justify-between gap-2 border-b-2 border-line px-4 py-3.5 sm:px-6">
              <div className="flex flex-wrap items-center gap-2" aria-label="Run stats">
                <span className="chip border-line bg-night text-sun">
                  {(() => {
                    const RuleIcon = RULE_ICONS[puzzle.rule.id];
                    return <RuleIcon size={14} weight="bold" aria-hidden="true" />;
                  })()}
                  {puzzle.rule.label}
                </span>
                <span className="chip border-line bg-surface text-ink">
                  Round <strong className="font-pixel text-sm leading-none">{roundNumber}</strong>
                </span>
                <span
                  className="chip border-line bg-surface text-ink"
                  aria-label={`${lives} of ${IMPOSTOR_CONFIG.lives} lives left`}
                >
                  {Array.from({ length: IMPOSTOR_CONFIG.lives }, (_, index) => (
                    <HeartIcon
                      key={index}
                      size={15}
                      weight="fill"
                      aria-hidden="true"
                      className={index < lives ? 'text-brand' : 'text-ink-faint/35'}
                    />
                  ))}
                </span>
                <span className="chip border-line bg-sun text-sun-ink">
                  Streak <strong className="font-pixel text-sm leading-none">{streak}</strong>
                </span>
                <span className="chip border-line bg-surface text-ink">
                  <TrophyIcon size={14} weight="bold" aria-hidden="true" />
                  Best{' '}
                  <strong className="font-pixel text-sm leading-none">
                    {numberFormat.format(bestShown)}
                  </strong>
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

            <RoundTimer
              durationMs={IMPOSTOR_CONFIG.roundMs}
              running={phase === 'playing' && feedback === null}
              resetKey={roundKey}
              onExpire={handleTimeout}
            />

            <div className="dot-grid p-4 sm:p-7">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <span className="pixel-label text-ink-faint">Find the impostor</span>
                  <h2 className="mt-1 font-display text-[28px] font-extrabold leading-[1.05] tracking-tight text-ink sm:text-[34px]">
                    {puzzle.rule.label} — who doesn’t belong?
                  </h2>
                  <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-ink-soft">
                    {puzzle.rule.instruction}
                  </p>
                </div>
                <span className="chip hidden shrink-0 border-line bg-surface text-ink-soft lg:inline-flex">
                  Press <kbd className="kbd">1</kbd>–<kbd className="kbd">4</kbd> to pick
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {puzzle.options.map((pokemon, index) => {
                  const isImpostor = pokemon.id === puzzle.impostorId;
                  const isChosen = feedback?.chosenId === pokemon.id;
                  const showCorrect = revealed && isImpostor;
                  const showWrong = revealed && isChosen && !isImpostor;

                  let cardTone =
                    'border-line bg-surface shadow-hard-sm hover:-translate-y-1 hover:shadow-hard active:translate-y-0';
                  let factTone = 'border-line-soft bg-canvas text-ink-soft';
                  if (showCorrect) {
                    cardTone = 'border-success bg-success-soft/70 animate-success-pulse';
                    factTone = 'border-success bg-surface text-success';
                  } else if (showWrong) {
                    cardTone = 'border-danger bg-danger-soft/70 animate-shake';
                    factTone = 'border-danger bg-surface text-danger';
                  } else if (revealed) {
                    cardTone = 'border-line-soft bg-surface opacity-70';
                  }

                  return (
                    <button
                      key={pokemon.id}
                      type="button"
                      onClick={() => handleChoice(pokemon)}
                      disabled={revealed}
                      aria-keyshortcuts={KEY_HINTS[index]}
                      className={`relative flex flex-col items-center rounded-[1.5rem] border-2 p-3 text-center transition-[transform,box-shadow,border-color,background-color,opacity] duration-150 sm:p-4 ${cardTone}`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <kbd
                          className="kbd hidden sm:inline-flex"
                          aria-hidden="true"
                        >
                          {KEY_HINTS[index]}
                        </kbd>
                        <span className="sr-only">Option {index + 1}.</span>
                        <span className="pixel-label ml-auto text-ink-faint">
                          {versionedNumber(pokemon.id)}
                        </span>
                      </div>

                      <Sprite
                        id={pokemon.spriteId}
                        alt={pokemon.name}
                        eager
                        className="mt-0.5 h-28 w-28 sm:h-32 sm:w-32 lg:h-36 lg:w-36"
                        imgClassName="drop-shadow-[0_10px_0_rgba(17,24,39,0.08)]"
                      />
                      <h3 className="mt-1 font-display text-xl font-extrabold leading-tight text-ink sm:text-[22px]">
                        {pokemon.name}
                      </h3>

                      {revealed ? (
                        <span
                          className={`mt-2 inline-flex h-7 items-center rounded-full border-2 px-2.5 text-xs font-extrabold leading-none ${factTone}`}
                        >
                          {puzzle.facts[pokemon.id]}
                        </span>
                      ) : (
                        <span className="mt-2 h-7" aria-hidden="true" />
                      )}

                      {showCorrect && (
                        <span className="absolute -right-2 -top-2 flex size-9 items-center justify-center rounded-full border-2 border-line bg-success text-white shadow-hard-sm">
                          <CheckCircleIcon size={20} weight="fill" aria-hidden="true" />
                        </span>
                      )}
                      {showWrong && (
                        <span className="absolute -right-2 -top-2 flex size-9 items-center justify-center rounded-full border-2 border-line bg-danger text-white shadow-hard-sm">
                          <XCircleIcon size={20} weight="fill" aria-hidden="true" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 min-h-[4.5rem]" aria-live="polite">
                {feedback ? (
                  <div
                    role="status"
                    className={`flex flex-col gap-3 rounded-2xl border-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 ${
                      feedback.correct
                        ? 'border-success bg-success-soft'
                        : 'border-danger bg-danger-soft'
                    }`}
                  >
                    <div className="flex items-start gap-3">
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
                          className={`font-display text-xl font-extrabold leading-tight ${
                            feedback.correct ? 'text-success' : 'text-danger'
                          }`}
                        >
                          {feedback.correct
                            ? `Correct! Streak ${streak}`
                            : feedback.timedOut
                              ? 'Time’s up!'
                              : 'Not quite.'}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold leading-snug text-ink-soft">
                          {feedback.timedOut
                            ? 'The clock ran out. '
                            : !feedback.correct && chosenPokemon
                              ? `You picked ${chosenPokemon.name}. `
                              : ''}
                          {puzzle.explanation}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn shrink-0 self-start bg-surface px-3.5 py-2 text-sm sm:self-center"
                      onClick={handleNextNow}
                    >
                      {lives <= 0 ? 'See results' : 'Next round'}
                      <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <p className="flex min-h-[4.5rem] items-center justify-center text-center text-sm font-semibold text-ink-faint">
                    Tap the Pokémon that doesn’t fit the rule. One miss or timeout costs a life.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border-2 border-line-soft bg-surface-2/60 px-4 py-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="pixel-label mr-1 text-ink-faint">Rule book</span>
              {IMPOSTOR_RULES.map((rule) => {
                const active = rule.id === puzzle.rule.id;
                const RuleIcon = RULE_ICONS[rule.id];
                return (
                  <span
                    key={rule.id}
                    className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-[13px] font-bold leading-none ${
                      active
                        ? 'border-line bg-night text-sun'
                        : 'border-line-soft bg-surface text-ink-soft'
                    }`}
                  >
                    <RuleIcon size={14} weight="bold" aria-hidden="true" />
                    {rule.label}
                    {active && <span className="sr-only"> (current rule)</span>}
                  </span>
                );
              })}
            </div>
          </div>
        </>
      )}

      {state.status === 'ready' && phase === 'gameover' && result && (
        <div className="panel animate-fade-up overflow-hidden">
          <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4 sm:px-7">
            <span
              className={`chip border-line ${
                result.newRecord ? 'bg-sun text-sun-ink' : 'bg-night text-sun'
              }`}
            >
              {result.reason === 'quit' ? 'Run ended' : 'Out of lives'}
            </span>
            <span className="pixel-label hidden text-ink-faint sm:inline">The Impostor</span>
          </div>

          <div className="px-5 py-8 text-center sm:px-8 sm:py-10">
            <h2
              ref={resultHeadingRef}
              tabIndex={-1}
              className="font-display text-4xl font-extrabold leading-none tracking-tight text-ink outline-none sm:text-5xl"
            >
              {result.reason === 'quit' ? 'Run ended.' : 'Out of lives!'}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[15px] text-ink-soft">
              {result.newRecord
                ? 'That’s a new personal best — the arcade will remember that streak.'
                : result.reason === 'quit'
                  ? 'You stepped away from the table. The next streak is waiting.'
                  : 'Three misses ended the run. The next streak is yours to take.'}
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <div className="min-w-[9.5rem] rounded-2xl border-2 border-line bg-canvas px-6 py-4">
                <span className="pixel-label text-ink-faint">Final streak</span>
                <span className="mt-1 block font-pixel text-5xl font-bold leading-none text-ink">
                  {numberFormat.format(result.streak)}
                </span>
              </div>
              <div className="min-w-[9.5rem] rounded-2xl border-2 border-line bg-sun px-6 py-4 text-sun-ink">
                <span className="pixel-label">Best</span>
                <span className="mt-1 block font-pixel text-5xl font-bold leading-none">
                  {numberFormat.format(result.best)}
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

            <div className="mt-7 flex justify-center">
              <button type="button" className="btn btn-primary" onClick={beginRun}>
                <ArrowClockwiseIcon size={18} weight="bold" aria-hidden="true" />
                Play again
              </button>
            </div>
            <p className="mt-4 text-sm text-ink-faint">
              Rules stay the same every run — only the boards change.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
