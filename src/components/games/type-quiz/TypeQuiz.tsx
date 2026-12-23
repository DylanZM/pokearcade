import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowClockwiseIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  ClockIcon,
  CursorClickIcon,
  FlagIcon,
  GaugeIcon,
  LightningIcon,
  PlayIcon,
  TagIcon,
  TrophyIcon,
  XCircleIcon,
} from '@phosphor-icons/react';
import LoadError from '@/components/ui/LoadError';
import Sprite from '@/components/ui/Sprite';
import TypeBadge from '@/components/ui/TypeBadge';
import { TYPE_META, versionedNumber } from '@/lib/pokemon';
import { STORAGE_KEYS, readBest, saveBest } from '@/lib/storage';
import { MULTIPLIER_LABELS, type MultiplierKey } from '@/lib/type-chart';
import { usePokedex } from '@/lib/usePokedex';
import QuizTimer from './QuizTimer';
import {
  ANSWER_COPY,
  ANSWER_ORDER,
  QUIZ_DURATION_MS,
  breakdownSteps,
  explainAnswer,
  pickQuestion,
  type TypeQuestion,
} from './logic';

const FEEDBACK_MS = {
  correct: 600,
  wrong: 1700,
} as const;

const numberFormat = new Intl.NumberFormat('en-US');

type Phase = 'setup' | 'playing' | 'gameover';
type FinishReason = 'time' | 'quit';

interface Feedback {
  chosen: MultiplierKey;
  correct: boolean;
}

interface RunResult {
  hits: number;
  best: number;
  newRecord: boolean;
  reason: FinishReason;
}

function QuizSkeleton() {
  return (
    <div className="panel overflow-hidden" aria-busy="true" aria-label="Loading Type Quiz">
      <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4 sm:px-7">
        <div className="skeleton h-8 w-44" />
        <div className="skeleton h-8 w-24" />
      </div>
      <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-7 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div key={item} className="skeleton h-20 w-full rounded-2xl" />
        ))}
      </div>
      <div className="px-5 pb-7 sm:px-7">
        <div className="skeleton h-14 w-full rounded-2xl" />
      </div>
      <span className="sr-only">Loading the Pokédex…</span>
    </div>
  );
}

export default function TypeQuiz() {
  const { state, retry } = usePokedex();
  const pool = state.status === 'ready' ? state.data.pokemon : null;

  const [phase, setPhase] = useState<Phase>('setup');
  const [question, setQuestion] = useState<TypeQuestion | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [hits, setHits] = useState(0);
  const [best, setBest] = useState(0);
  const [runKey, setRunKey] = useState(0);
  const [result, setResult] = useState<RunResult | null>(null);

  const phaseRef = useRef<Phase>('setup');
  const previousRef = useRef<{ signature: string | null; defenderId: number | null }>({
    signature: null,
    defenderId: null,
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
      setBest(readBest(STORAGE_KEYS.typeQuiz));
    }
  }, [phase, state.status]);

  useEffect(() => {
    if (phase === 'gameover') {
      resultHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  const spawnQuestion = useCallback(() => {
    if (!pool) return;
    const next = pickQuestion(pool, Math.random, previousRef.current);
    previousRef.current = { signature: next.signature, defenderId: next.defender.id };
    setQuestion(next);
    setFeedback(null);
  }, [pool]);

  const finishRun = useCallback(
    (reason: FinishReason) => {
      clearAdvanceTimer();
      const key = STORAGE_KEYS.typeQuiz;
      const newRecord = saveBest(key, hits);
      const nextBest = Math.max(readBest(key), hits);
      setBest(nextBest);
      setResult({ hits, best: nextBest, newRecord, reason });
      setFeedback(null);
      setQuestion(null);
      phaseRef.current = 'gameover';
      setPhase('gameover');
    },
    [clearAdvanceTimer, hits],
  );

  const handleTimeUp = useCallback(() => {
    if (phaseRef.current !== 'playing' || feedback !== null) return;
    finishRun('time');
  }, [feedback, finishRun]);

  const beginRun = useCallback(() => {
    if (!pool) return;
    clearAdvanceTimer();
    previousRef.current = { signature: null, defenderId: null };
    const first = pickQuestion(pool);
    previousRef.current = { signature: first.signature, defenderId: first.defender.id };
    setHits(0);
    setBest(readBest(STORAGE_KEYS.typeQuiz));
    setResult(null);
    setFeedback(null);
    setQuestion(first);
    setRunKey((current) => current + 1);
    phaseRef.current = 'playing';
    setPhase('playing');
  }, [clearAdvanceTimer, pool]);

  const handleAnswer = useCallback(
    (choice: MultiplierKey) => {
      if (phaseRef.current !== 'playing' || feedback !== null || !question) return;
      const correct = choice === question.answer;
      if (correct) setHits((current) => current + 1);
      setFeedback({ chosen: choice, correct });
      clearAdvanceTimer();
      advanceTimerRef.current = window.setTimeout(
        () => {
          advanceTimerRef.current = null;
          spawnQuestion();
        },
        correct ? FEEDBACK_MS.correct : FEEDBACK_MS.wrong,
      );
    },
    [clearAdvanceTimer, feedback, question, spawnQuestion],
  );

  const handleQuit = useCallback(() => {
    if (phaseRef.current !== 'playing' || feedback !== null) return;
    finishRun('quit');
  }, [feedback, finishRun]);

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
      if (feedback !== null) return;
      if (!/^[1-6]$/.test(event.key)) return;
      const choice = ANSWER_ORDER[Number(event.key) - 1];
      if (!choice) return;
      event.preventDefault();
      handleAnswer(choice);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [feedback, handleAnswer, phase]);

  const revealed = feedback !== null;
  const bestShown = Math.max(best, hits);
  const secondsTotal = QUIZ_DURATION_MS / 1000;

  return (
    <section
      aria-labelledby="type-quiz-title"
      className="mx-auto w-full max-w-[1120px] px-5 pb-16 pt-8 sm:px-8 sm:pt-10"
    >
      <header className="mb-7">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="chip border-transparent bg-[#F472B6] text-[#3A0A22]">Game 04</span>
          <span className="pixel-label text-ink-faint">Type math</span>
        </div>
        <h1
          id="type-quiz-title"
          className="mt-3 font-display text-5xl font-extrabold leading-[0.95] tracking-tight text-ink sm:text-6xl"
        >
          Type Quiz
        </h1>
        <p className="mt-2.5 max-w-xl text-[15px] leading-relaxed text-ink-soft sm:text-base">
          Sixty seconds, eighteen attacking types and one question: how effective is it?
        </p>
      </header>

      {state.status === 'loading' && <QuizSkeleton />}

      {state.status === 'error' && (
        <LoadError
          title="The Pokédex didn’t load."
          message="Type Quiz needs the National Dex to choose defending Pokémon. Check your connection and try again."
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
                How it works
              </h2>
            </div>
            <span className="chip border-line bg-surface text-ink">
              <TrophyIcon size={14} weight="bold" aria-hidden="true" />
              Best {numberFormat.format(best)} hits
            </span>
          </div>

          <div className="p-5 sm:p-7">
            <p className="max-w-2xl text-[15px] leading-relaxed text-ink-soft">
              Every question shows one attacking type and one defending Pokémon. Pick the exact
              multiplier from the Gen VI+ chart — dual types multiply, so 2× × 2× = 4× and 0.5× ×
              0.5× = 0.25×. Each correct call is one hit; the 60-second clock pauses while feedback
              is on screen.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {ANSWER_ORDER.map((key) => (
                <div
                  key={key}
                  className="flex flex-col items-center gap-1 rounded-2xl border-2 border-line-soft bg-surface-2/60 px-3 py-3 text-center"
                >
                  <span className="font-pixel text-2xl font-bold leading-none text-ink">
                    {MULTIPLIER_LABELS[key]}
                  </span>
                  <span className="text-[11px] font-extrabold leading-tight text-ink-faint">
                    {ANSWER_COPY[key]}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-col gap-4 rounded-2xl border-2 border-line-soft bg-canvas p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-5">
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-ink-soft">
                <span className="inline-flex items-center gap-1.5">
                  <ClockIcon size={16} weight="bold" aria-hidden="true" />
                  {secondsTotal} seconds
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <TagIcon size={16} weight="bold" aria-hidden="true" />
                  18 attacking types
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CursorClickIcon size={16} weight="bold" aria-hidden="true" />
                  Keys 1–6 answer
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

      {state.status === 'ready' && phase === 'playing' && question && (
        <div className="panel animate-fade-up overflow-hidden">
          <div className="arena-bg flex flex-wrap items-center justify-between gap-2 border-b-2 border-line px-4 py-3.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-2" aria-label="Run stats">
              <span className="chip border-line bg-night text-sun">
                <LightningIcon size={14} weight="bold" aria-hidden="true" />
                Type sprint
              </span>
              <span className="chip border-line bg-sun text-sun-ink">
                Hits <strong className="font-pixel text-sm leading-none">{hits}</strong>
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

          <QuizTimer
            running={phase === 'playing' && feedback === null}
            resetKey={runKey}
            onExpire={handleTimeUp}
          />

          <div className="dot-grid p-4 sm:p-7">
            <div className="text-center">
              <span className="pixel-label text-ink-faint">Your question</span>
              <h2 className="mt-1 font-display text-[28px] font-extrabold leading-[1.05] tracking-tight text-ink sm:text-[34px]">
                What’s the multiplier?
              </h2>
              <p className="mx-auto mt-1.5 max-w-xl text-[15px] leading-relaxed text-ink-soft">
                How effective is the attacking type against this defender?
              </p>
            </div>

            {/* Matchup board */}
            <div className="mx-auto mt-5 flex w-full max-w-[780px] flex-col items-center gap-3 rounded-[1.6rem] border-2 border-line bg-surface p-4 shadow-hard-sm sm:flex-row sm:justify-center sm:gap-6 sm:p-5">
              <div className="flex shrink-0 flex-col items-center gap-2">
                <span className="pixel-label text-ink-faint">Attacking type</span>
                <span
                  className="inline-flex select-none items-center justify-center rounded-2xl border-2 border-line px-5 py-2.5 font-display text-[28px] font-extrabold leading-none shadow-hard-sm"
                  style={{
                    backgroundColor: TYPE_META[question.attack].color,
                    color: TYPE_META[question.attack].ink,
                  }}
                >
                  {TYPE_META[question.attack].label}
                </span>
              </div>

              <ArrowRightIcon
                size={26}
                weight="bold"
                aria-hidden="true"
                className="shrink-0 rotate-90 text-ink-faint sm:rotate-0"
              />

              <div
                key={question.defender.id}
                className="animate-pop flex min-w-0 flex-1 items-center gap-2 sm:gap-4"
              >
                <Sprite
                  id={question.defender.spriteId}
                  alt={question.defender.name}
                  eager
                  className="h-24 w-24 shrink-0 sm:h-32 sm:w-32"
                  imgClassName="drop-shadow-[0_10px_0_rgba(17,24,39,0.08)]"
                />
                <div className="min-w-0 text-left">
                  <span className="pixel-label text-ink-faint">
                    Defender · {versionedNumber(question.defender.id)}
                  </span>
                  <h3 className="font-display text-[24px] font-extrabold leading-tight text-ink sm:text-[28px]">
                    {question.defender.name}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {question.defender.types.map((type) => (
                      <TypeBadge key={type} type={type} size="md" />
                    ))}
                  </div>
                  {revealed && (
                    <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Type breakdown">
                      {breakdownSteps(question).map((step) => (
                        <li
                          key={step}
                          className="animate-pop rounded-full border-2 border-line-soft bg-canvas px-2.5 py-0.5 text-[11px] font-extrabold leading-tight text-ink-soft"
                        >
                          {step}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>

            {/* Answer grid */}
            <div
              role="group"
              aria-label="Answer choices"
              className="mx-auto mt-4 grid w-full max-w-[780px] grid-cols-3 gap-2.5 sm:gap-3 lg:grid-cols-6"
            >
              {ANSWER_ORDER.map((key, index) => {
                const isAnswer = key === question.answer;
                const isChosen = feedback?.chosen === key;
                const showCorrect = revealed && isAnswer;
                const showWrong = revealed && isChosen && !isAnswer;

                let tone =
                  'border-line bg-surface text-ink shadow-hard-sm hover:-translate-y-0.5 hover:bg-surface-2 hover:shadow-hard active:translate-y-0';
                let helperTone = 'text-ink-soft';
                if (showCorrect) {
                  tone = 'border-success bg-success-soft text-success animate-success-pulse';
                  helperTone = 'text-success';
                } else if (showWrong) {
                  tone = 'border-danger bg-danger-soft text-danger animate-shake';
                  helperTone = 'text-danger';
                } else if (revealed) {
                  tone = 'border-line-soft bg-surface text-ink-faint opacity-55';
                  helperTone = 'text-ink-faint';
                }

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleAnswer(key)}
                    disabled={revealed}
                    aria-keyshortcuts={String(index + 1)}
                    className={`flex flex-col items-center rounded-2xl border-2 px-2 py-2.5 transition-[transform,box-shadow,border-color,background-color,color,opacity] duration-150 sm:py-3 ${tone}`}
                  >
                    <span className="flex h-5 w-full items-center justify-between">
                      <kbd className="kbd hidden sm:inline-flex" aria-hidden="true">
                        {index + 1}
                      </kbd>
                      {showCorrect ? (
                        <CheckCircleIcon
                          size={18}
                          weight="fill"
                          className="ml-auto text-success"
                          aria-hidden="true"
                        />
                      ) : showWrong ? (
                        <XCircleIcon
                          size={18}
                          weight="fill"
                          className="ml-auto text-danger"
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                    <span className="mt-1 font-pixel text-[26px] font-bold leading-none sm:text-[28px]">
                      {MULTIPLIER_LABELS[key]}
                    </span>
                    <span
                      className={`mt-1 text-[11px] font-extrabold leading-tight sm:text-xs ${helperTone}`}
                    >
                      {ANSWER_COPY[key]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mx-auto mt-4 min-h-[5.25rem] w-full max-w-[780px]" aria-live="polite">
              {feedback ? (
                <div
                  role="status"
                  className={`animate-pop flex items-start gap-3 rounded-2xl border-2 px-4 py-3.5 ${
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
                      className={`font-display text-xl font-extrabold leading-tight ${
                        feedback.correct ? 'text-success' : 'text-danger'
                      }`}
                    >
                      {feedback.correct
                        ? 'Correct! +1 hit'
                        : `Not quite — it’s ${MULTIPLIER_LABELS[question.answer]}.`}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold leading-snug text-ink-soft">
                      {explainAnswer(question)}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-ink-faint">
                      {feedback.correct
                        ? 'Next question coming up…'
                        : 'Clock paused while you read — next question coming up…'}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="flex min-h-[5.25rem] items-center justify-center text-center text-sm font-semibold text-ink-faint">
                  Pick the exact multiplier — or press 1–6. The clock pauses while feedback is
                  shown.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {state.status === 'ready' && phase === 'gameover' && result && (
        <div className="panel animate-fade-up overflow-hidden">
          <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4 sm:px-7">
            <span
              className={`chip border-line ${
                result.newRecord ? 'bg-sun text-sun-ink' : 'bg-night text-sun'
              }`}
            >
              {result.reason === 'quit' ? 'Ended early' : 'Time’s up'}
            </span>
            <span className="pixel-label hidden text-ink-faint sm:inline">Type Quiz</span>
          </div>

          <div className="px-5 py-8 text-center sm:px-8 sm:py-10">
            <h2
              ref={resultHeadingRef}
              tabIndex={-1}
              className="font-display text-4xl font-extrabold leading-none tracking-tight text-ink outline-none sm:text-5xl"
            >
              {result.reason === 'quit' ? 'Run ended.' : 'Time’s up!'}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[15px] text-ink-soft">
              {result.newRecord
                ? 'A new personal best — that’s sharp type knowledge.'
                : result.reason === 'quit'
                  ? 'You stepped out of the sprint. The next run is waiting.'
                  : 'Sixty seconds on the clock. Ready for another sprint?'}
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <div className="min-w-[9.5rem] rounded-2xl border-2 border-line bg-sun px-6 py-4 text-sun-ink">
                <span className="pixel-label">Hits</span>
                <span className="mt-1 block font-pixel text-5xl font-bold leading-none">
                  {result.hits}
                </span>
              </div>
              <div className="min-w-[9.5rem] rounded-2xl border-2 border-line bg-canvas px-6 py-4">
                <span className="pixel-label text-ink-faint">Best</span>
                <span className="mt-1 block font-pixel text-5xl font-bold leading-none text-ink">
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
              Gen VI+ chart · 18 attacking types · dual types multiply
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
