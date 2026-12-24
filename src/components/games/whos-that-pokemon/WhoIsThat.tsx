import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type SubmitEvent,
} from 'react';
import type { Icon } from '@phosphor-icons/react';
import {
  ArrowClockwiseIcon,
  BookOpenIcon,
  ChartBarIcon,
  CheckCircleIcon,
  EyeSlashIcon,
  FlagIcon,
  HeartIcon,
  LightbulbIcon,
  SquaresFourIcon,
  TrophyIcon,
  XCircleIcon,
} from '@phosphor-icons/react';
import GameHero from '@/components/games/GameHero';
import LoadError from '@/components/ui/LoadError';
import AnimatedScore from '@/components/games/AnimatedScore';
import Sprite from '@/components/ui/Sprite';
import {
  MAX_BASE_STAT,
  STAT_KEYS,
  STAT_META,
  loadDexEntries,
  loadPokedex,
  pokemonNumber,
  preloadSprite,
  type DexEntries,
  type Pokemon,
} from '@/lib/pokemon';
import { STORAGE_KEYS, readBest, saveBest } from '@/lib/storage';
import PixelArt from './PixelArt';
import PokemonAutocomplete from './PokemonAutocomplete';
import {
  MODE_INFO,
  QUIZ_CONFIG,
  WHO_IS_THAT_MODES,
  hintsForRound,
  pickQuizTarget,
  resolveAnswer,
  roundValue,
  type WhoIsThatMode,
} from './logic';

const MODE_ICONS: Record<WhoIsThatMode, Icon> = {
  silhouette: EyeSlashIcon,
  stats: ChartBarIcon,
  pokedex: BookOpenIcon,
  pixel: SquaresFourIcon,
};

const MODE_TAB_HINT: Record<WhoIsThatMode, string> = {
  silhouette: 'Shadow',
  stats: 'Bars only',
  pokedex: 'Censored text',
  pixel: 'Extreme zoom',
};

const FEEDBACK_MS = {
  correct: 1100,
  wrong: 1900,
} as const;

type DataState =
  | { status: 'loading' }
  | { status: 'ready'; pokemon: Pokemon[]; entries: DexEntries }
  | { status: 'error' };

interface Feedback {
  correct: boolean;
  target: Pokemon;
  points: number;
  answerName?: string;
}

type SummaryReason = 'complete' | 'no-lives' | 'surrender';

interface RunSummary {
  mode: WhoIsThatMode;
  score: number;
  correct: number;
  best: number;
  newRecord: boolean;
  reason: SummaryReason;
  target: Pokemon;
  livesLeft: number;
}

const SUMMARY_COPY: Record<SummaryReason, { chip: string; title: string }> = {
  complete: { chip: 'Run complete', title: 'Run complete!' },
  'no-lives': { chip: 'Out of lives', title: 'Out of lives!' },
  surrender: { chip: 'Surrendered', title: 'You surrendered.' },
};

const numberFormat = new Intl.NumberFormat('en-US');

function QuizSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading Who’s That Pokémon?">
      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="skeleton h-[62px] w-full rounded-2xl" />
        ))}
      </div>
      <div>
        <div className="arena-bg flex flex-wrap gap-2 border-b-2 border-line px-5 py-4">
          <div className="skeleton h-7 w-28" />
          <div className="skeleton h-7 w-24" />
          <div className="skeleton h-7 w-24" />
          <div className="skeleton h-7 w-28" />
        </div>
        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <div className="skeleton min-h-[340px] w-full rounded-[1.6rem]" />
          <div className="flex flex-col justify-center gap-4">
            <div className="skeleton h-7 w-32" />
            <div className="skeleton h-10 w-4/5" />
            <div className="skeleton h-5 w-full" />
            <div className="skeleton h-5 w-2/3" />
            <div className="skeleton mt-2 h-12 w-full rounded-2xl" />
            <div className="skeleton h-14 w-full rounded-2xl" />
            <div className="skeleton h-12 w-full rounded-2xl" />
          </div>
        </div>
      </div>
      <span className="sr-only">Loading the Pokédex…</span>
    </div>
  );
}

export default function WhoIsThat() {
  const [data, setData] = useState<DataState>({ status: 'loading' });
  const loadRequestRef = useRef(0);

  const loadAll = useCallback(() => {
    const requestId = ++loadRequestRef.current;
    setData({ status: 'loading' });
    Promise.all([loadPokedex(), loadDexEntries()])
      .then(([dataset, entries]) => {
        if (loadRequestRef.current !== requestId) return;
        setData({ status: 'ready', pokemon: dataset.pokemon, entries });
      })
      .catch(() => {
        if (loadRequestRef.current !== requestId) return;
        setData({ status: 'error' });
      });
  }, []);

  useEffect(() => {
    loadAll();
    return () => {
      loadRequestRef.current++;
    };
  }, [loadAll]);

  const [mode, setMode] = useState<WhoIsThatMode>('silhouette');
  const [target, setTarget] = useState<Pokemon | null>(null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [lives, setLives] = useState<number>(QUIZ_CONFIG.lives);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [best, setBest] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [summary, setSummary] = useState<RunSummary | null>(null);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);

  const lastTargetIdRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const summaryHeadingRef = useRef<HTMLHeadingElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  // Warm the reveal/reward sprite while the round is on screen so it is already
  // cached when the answer is shown next to the name.
  useEffect(() => {
    if (!target) return;
    preloadSprite(target.spriteId, 'artwork');
    if (mode === 'pixel') preloadSprite(target.spriteId, 'pixel');
  }, [mode, target]);

  const startRun = useCallback(
    (nextMode: WhoIsThatMode) => {
      if (data.status !== 'ready') {
        setMode(nextMode);
        return;
      }
      clearTimer();
      const nextTarget = pickQuizTarget(
        data.pokemon,
        nextMode,
        data.entries,
        lastTargetIdRef.current,
      );
      lastTargetIdRef.current = nextTarget.id;
      setMode(nextMode);
      setTarget(nextTarget);
      setRoundIndex(0);
      setLives(QUIZ_CONFIG.lives);
      setScore(0);
      setCorrectCount(0);
      setHintsUsed(0);
      setBest(readBest(STORAGE_KEYS.whoIsThat(nextMode)));
      setFeedback(null);
      setSummary(null);
      setQuery('');
      setSelectedId(null);
      setInputError(null);
    },
    [clearTimer, data],
  );

  // Start the first run as soon as the data is ready. It never restarts a run on its own.
  useEffect(() => {
    if (data.status === 'ready' && target === null && summary === null) {
      startRun(mode);
    }
  }, [data.status, mode, startRun, summary, target]);

  useEffect(() => {
    if (summary) summaryHeadingRef.current?.focus({ preventScroll: true });
  }, [summary]);

  const finishRun = useCallback(
    (
      reason: SummaryReason,
      finalScore: number,
      finalCorrect: number,
      livesLeft: number,
      revealedTarget: Pokemon,
    ) => {
      clearTimer();
      const key = STORAGE_KEYS.whoIsThat(mode);
      const newRecord = saveBest(key, finalScore);
      const nextBest = Math.max(readBest(key), finalScore);
      setBest(nextBest);
      setFeedback(null);
      setTarget(null);
      setSummary({
        mode,
        score: finalScore,
        correct: finalCorrect,
        best: nextBest,
        newRecord,
        reason,
        target: revealedTarget,
        livesLeft,
      });
    },
    [clearTimer, mode],
  );

  const advanceRound = useCallback(
    (currentTargetId: number) => {
      if (data.status !== 'ready') return;
      const nextTarget = pickQuizTarget(
        data.pokemon,
        mode,
        data.entries,
        currentTargetId,
      );
      lastTargetIdRef.current = nextTarget.id;
      setTarget(nextTarget);
      setRoundIndex((current) => current + 1);
      setHintsUsed(0);
      setFeedback(null);
      setQuery('');
      setSelectedId(null);
      setInputError(null);
    },
    [data, mode],
  );

  const answerRound = useCallback(
    (answer: Pokemon) => {
      if (!target || feedback !== null) return;
      setInputError(null);
      const isCorrect = answer.id === target.id;
      const points = roundValue(hintsUsed);
      const isLastRound = roundIndex + 1 >= QUIZ_CONFIG.rounds;

      if (isCorrect) {
        const nextScore = score + points;
        const nextCorrect = correctCount + 1;
        setScore(nextScore);
        setCorrectCount(nextCorrect);
        setFeedback({ correct: true, target, points });
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          if (isLastRound) {
            finishRun('complete', nextScore, nextCorrect, lives, target);
          } else {
            advanceRound(target.id);
          }
        }, FEEDBACK_MS.correct);
      } else {
        const nextLives = lives - 1;
        setLives(nextLives);
        setFeedback({ correct: false, target, points: 0, answerName: answer.name });
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          if (nextLives <= 0) {
            finishRun('no-lives', score, correctCount, 0, target);
          } else if (isLastRound) {
            finishRun('complete', score, correctCount, nextLives, target);
          } else {
            advanceRound(target.id);
          }
        }, FEEDBACK_MS.wrong);
      }
    },
    [advanceRound, correctCount, feedback, finishRun, hintsUsed, lives, roundIndex, score, target],
  );

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (data.status !== 'ready' || !target || feedback !== null || summary !== null) return;

    const answer = resolveAnswer(data.pokemon, query, selectedId);
    if (!answer) {
      setInputError(
        query.trim().length === 0
          ? 'Type a Pokémon name first.'
          : 'Pick a Pokémon from the list to answer.',
      );
      inputRef.current?.focus();
      return;
    }
    answerRound(answer);
  };

  const handleHint = () => {
    if (!target || feedback !== null || summary !== null) return;
    if (hintsUsed >= QUIZ_CONFIG.maxHints) return;
    setHintsUsed((current) => Math.min(QUIZ_CONFIG.maxHints, current + 1));
  };

  const handleSurrender = () => {
    if (!target || feedback !== null || summary !== null) return;
    finishRun('surrender', score, correctCount, lives, target);
  };

  const handleModeClick = (nextMode: WhoIsThatMode) => {
    if (nextMode === mode && target !== null && summary === null) return;
    startRun(nextMode);
  };

  const currentPoints = roundValue(hintsUsed);
  const isPixel = mode === 'pixel';
  const revealedHints = useMemo(
    () => (target ? hintsForRound(mode, target, hintsUsed) : []),
    [hintsUsed, mode, target],
  );
  const hidden = feedback === null;
  const bestShown = Math.max(best, score);
  const feedbackEndsRun =
    feedback !== null &&
    (feedback.correct
      ? roundIndex + 1 >= QUIZ_CONFIG.rounds
      : lives <= 0 || roundIndex + 1 >= QUIZ_CONFIG.rounds);

  return (
    <section
      aria-labelledby="wit-title"
      className="mx-auto w-full max-w-[1120px] px-5 pb-16 pt-8 sm:px-8 sm:pt-10"
    >
      <GameHero
        slug="whos-that-pokemon"
        number="02"
        kicker="Clue quiz · 10 rounds · 3 lives"
        title="Who’s That Pokémon?"
        titleId="wit-title"
        description="Silhouette, stats, field notes or pixel zoom. Read the clue, name the Pokémon and guard your three lives across ten rounds."
      />

      {data.status === 'loading' && <QuizSkeleton />}

      {data.status === 'error' && (
        <LoadError
          title="The Pokédex didn’t load."
          message="Who’s That Pokémon? needs the National Dex and its field notes. Check your connection and try again."
          onRetry={loadAll}
        />
      )}

      {data.status === 'ready' && (
        <>
          <div
            role="group"
            aria-label="Clue mode — switching modes starts a fresh run"
            className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4"
          >
            {WHO_IS_THAT_MODES.map((id) => {
              const info = MODE_INFO[id];
              const TabIcon = MODE_ICONS[id];
              const isActive = id === mode;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleModeClick(id)}
                  className={`flex h-full min-h-[62px] items-center gap-2.5 rounded-2xl border-2 border-line px-3 py-2.5 text-left transition-[transform,box-shadow,background-color,color] duration-150 sm:px-3.5 sm:py-3 ${
                    isActive
                      ? 'bg-brand text-brand-ink shadow-hard-sm'
                      : 'bg-surface text-ink-soft hover:-translate-y-0.5 hover:bg-surface hover:text-ink hover:shadow-hard-sm'
                  }`}
                >
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-xl border-2 ${
                      isActive
                        ? 'border-brand-ink/30 bg-brand-ink/15 text-brand-ink'
                        : 'border-line bg-surface-2 text-ink'
                    }`}
                    aria-hidden="true"
                  >
                    <TabIcon size={17} weight="bold" />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="font-display text-[14px] font-bold leading-tight sm:text-[15px]">
                      {info.tabLabel}
                    </span>
                    <span
                      className={`text-[11px] font-bold leading-tight sm:text-xs ${
                        isActive ? 'text-brand-ink/80' : 'text-ink-faint'
                      }`}
                    >
                      {MODE_TAB_HINT[id]}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {summary && (
            <div className="animate-fade-up" role="region" aria-label="Run summary">
              <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4 sm:px-7">
                <span
                  className={`chip border-line ${
                    summary.newRecord ? 'bg-sun text-sun-ink' : 'bg-night text-sun'
                  }`}
                >
                  {SUMMARY_COPY[summary.reason].chip}
                </span>
                <span className="pixel-label text-ink-faint hidden sm:inline">
                  {MODE_INFO[summary.mode].label}
                </span>
              </div>

              <div className="px-5 py-8 text-center sm:px-8 sm:py-10">
                <h2
                  ref={summaryHeadingRef}
                  tabIndex={-1}
                  className="font-display text-4xl font-extrabold leading-none tracking-tight text-ink outline-none sm:text-5xl"
                >
                  {SUMMARY_COPY[summary.reason].title}
                </h2>
                <p className="mx-auto mt-3 max-w-md text-[15px] text-ink-soft">
                  {summary.newRecord
                    ? `A new personal best in ${MODE_INFO[summary.mode].label}.`
                    : summary.reason === 'no-lives'
                      ? 'Three misses used up your lives. The reveal is below.'
                      : summary.reason === 'surrender'
                        ? 'Here’s the reveal — no hard feelings.'
                        : 'Ten rounds in the books. Pick another mode above for a new clue style.'}
                </p>

                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <div className="min-w-[9.5rem] rounded-2xl border-2 border-line bg-sun px-6 py-4 text-sun-ink">
                    <span className="pixel-label">Score</span>
                    <span className="mt-1 block font-pixel text-5xl font-bold leading-none">
                      {numberFormat.format(summary.score)}
                    </span>
                  </div>
                  <div className="min-w-[8.5rem] rounded-2xl border-2 border-line bg-canvas px-6 py-4">
                    <span className="pixel-label text-ink-faint">Best</span>
                    <span className="mt-1 block font-pixel text-5xl font-bold leading-none text-ink">
                      {numberFormat.format(summary.best)}
                    </span>
                  </div>
                  <div className="min-w-[8.5rem] rounded-2xl border-2 border-line bg-canvas px-6 py-4">
                    <span className="pixel-label text-ink-faint">Correct</span>
                    <span className="mt-1 block font-pixel text-5xl font-bold leading-none text-ink">
                      {summary.correct}
                      <span className="text-2xl text-ink-faint">/{QUIZ_CONFIG.rounds}</span>
                    </span>
                  </div>
                </div>

                {summary.newRecord && (
                  <p className="mt-4 inline-flex">
                    <span className="chip border-success bg-success-soft text-success">
                      <TrophyIcon size={14} weight="bold" aria-hidden="true" />
                      New best!
                    </span>
                  </p>
                )}

                <div className="mx-auto mt-6 flex max-w-md flex-col items-center gap-3 rounded-2xl border-2 border-line-soft bg-surface-2/70 px-5 py-4 text-center sm:flex-row sm:text-left">
                  <Sprite
                    id={summary.target.spriteId}
                    alt={summary.target.name}
                    eager
                    className="h-24 w-24 shrink-0"
                  />
                  <div>
                    <span className="pixel-label text-ink-faint">
                      {summary.reason === 'surrender' ? 'You stopped at' : 'The answer was'}
                    </span>
                    <p className="font-display text-2xl font-extrabold leading-tight text-ink">
                      {summary.target.name}
                    </p>
                    <p className="text-sm text-ink-soft">
                      {pokemonNumber(summary.target)} · {summary.target.genus}
                    </p>
                  </div>
                </div>

                <div className="mt-7 flex justify-center">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => startRun(mode)}
                  >
                    <ArrowClockwiseIcon size={18} weight="bold" aria-hidden="true" />
                    Play again
                  </button>
                </div>
              </div>
            </div>
          )}

          {!summary && target && (
            <div className="animate-fade-up">
              <div className="arena-bg flex flex-wrap items-center gap-2 border-b-2 border-line px-4 py-3.5 sm:px-6">
                <span className="chip border-line bg-night text-sun">
                  {MODE_INFO[mode].tabLabel}
                </span>
                <span className="chip border-line bg-surface text-ink">
                  Round{' '}
                  <strong className="font-pixel text-sm leading-none">
                    {roundIndex + 1}/{QUIZ_CONFIG.rounds}
                  </strong>
                </span>
                <span
                  key={`lives-${lives}`}
                  className={`chip border-line bg-surface text-ink ${
                    lives < QUIZ_CONFIG.lives ? 'animate-shake' : ''
                  }`}
                  aria-label={`${lives} of ${QUIZ_CONFIG.lives} lives left`}
                >
                  {Array.from({ length: QUIZ_CONFIG.lives }, (_, index) => {
                    const alive = index < lives;
                    return (
                      <HeartIcon
                        key={`${index}-${lives}`}
                        size={15}
                        weight="fill"
                        aria-hidden="true"
                        className={
                          alive
                            ? 'text-brand'
                            : `text-ink-faint/35 ${
                                index === lives ? 'animate-heart-lost' : ''
                              }`
                        }
                      />
                    );
                  })}
                </span>
                <span className="chip border-line bg-sun text-sun-ink">
                  Score{' '}
                  <AnimatedScore
                    value={score}
                    format={(value) => numberFormat.format(value)}
                    className="font-pixel text-sm font-bold leading-none"
                  />
                </span>
                <span className="chip border-line bg-surface text-ink">
                  <TrophyIcon size={14} weight="bold" aria-hidden="true" />
                  Best{' '}
                  <strong className="font-pixel text-sm leading-none">
                    {numberFormat.format(bestShown)}
                  </strong>
                </span>
              </div>

              <div className="grid gap-6 p-4 sm:p-7 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-8">
                {/* Clue stage */}
                <div>
                  <div
                    className={`relative flex min-h-[340px] items-center justify-center overflow-hidden rounded-[1.6rem] border-2 border-line p-4 sm:min-h-[400px] sm:p-6 ${
                      mode === 'pokedex' ? 'bg-surface-2' : 'arena-bg'
                    }`}
                  >
                    {mode === 'silhouette' && (
                      <div className="flex w-full max-w-[320px] flex-col items-center">
                        <div className="halftone relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[1.5rem] border-2 border-line bg-surface-2">
                          <div
                            className="absolute size-[76%] rounded-full bg-surface/70"
                            aria-hidden="true"
                          />
                          <Sprite
                            id={target.spriteId}
                            alt={hidden ? 'Mystery Pokémon' : target.name}
                            eager
                            className="relative z-10 h-[88%] w-[88%]"
                            imgClassName={
                              hidden
                                ? 'brightness-0 contrast-125'
                                : 'drop-shadow-[0_10px_0_rgba(17,24,39,0.12)]'
                            }
                          />
                          <span className="pixel-label absolute bottom-3 left-0 right-0 text-center text-ink-soft">
                            {hidden ? 'Who is it?' : target.name}
                          </span>
                        </div>
                      </div>
                    )}

                    {mode === 'stats' && (
                      <div className="w-full max-w-[380px]">
                        <div className="mb-4 flex items-center justify-between gap-2">
                          <span className="pixel-label text-ink-faint">Base stats</span>
                          <span className="pixel-label text-ink-faint">Scale 0–255</span>
                        </div>
                        <div className="space-y-3">
                          {STAT_KEYS.map((key, index) => {
                            const value = target.stats[index];
                            const percent = Math.max(
                              4,
                              Math.round((value / MAX_BASE_STAT) * 100),
                            );
                            return (
                              <div
                                key={key}
                                className="grid grid-cols-[2.9rem_minmax(0,1fr)_2.8rem] items-center gap-2.5"
                              >
                                <span className="pixel-label text-ink-soft">
                                  {STAT_META[key].short}
                                </span>
                                <div className="h-5 overflow-hidden rounded-full border-2 border-line bg-surface">
                                  <div
                                    className="h-full rounded-r-full bg-ink"
                                    style={{ width: `${percent}%` }}
                                  />
                                </div>
                                <span className="text-right font-pixel text-lg font-bold leading-none text-ink">
                                  {value}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {mode === 'pokedex' && (
                      <div className="flex w-full max-w-[430px] flex-col gap-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="pixel-label text-ink-faint">Field notes</span>
                          <span className="chip border-line bg-danger-soft text-danger">
                            Censored
                          </span>
                        </div>
                        <blockquote className="rounded-[1.4rem] border-2 border-dashed border-line bg-surface p-5 font-display text-[20px] font-semibold leading-snug text-ink sm:p-6 sm:text-[22px]">
                          “{data.entries[String(target.id)]}”
                        </blockquote>
                        <p className="text-sm leading-snug text-ink-soft">
                          Names and evolutions have been replaced with ████.
                        </p>
                      </div>
                    )}

                    {mode === 'pixel' && (
                      <div className="flex w-full max-w-[340px] flex-col items-center gap-3">
                        <div className="halftone relative aspect-square w-full overflow-hidden rounded-[1.5rem] border-2 border-line bg-surface-2">
                          <PixelArt
                            spriteId={target.spriteId}
                            alt={hidden ? 'Mystery pixelated Pokémon' : target.name}
                            hintsUsed={hintsUsed}
                            revealed={!hidden}
                            className="relative z-10"
                          />
                        </div>
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="pixel-label text-ink-faint">Clarity</span>
                          <div
                            className="flex items-center gap-1.5"
                            aria-label={`${hintsUsed} of ${QUIZ_CONFIG.maxHints} clarity hints used`}
                          >
                            {Array.from({ length: QUIZ_CONFIG.maxHints }, (_, index) => (
                              <span
                                key={index}
                                className={`h-2.5 w-7 rounded-full border border-line ${
                                  index < hintsUsed ? 'bg-sun' : 'bg-surface'
                                }`}
                                aria-hidden="true"
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {!isPixel && revealedHints.length > 0 && (
                    <ul
                      className="mt-3.5 flex flex-wrap justify-center gap-2"
                      aria-label="Revealed clues"
                    >
                      {revealedHints.map((hint) => (
                        <li
                          key={hint.id}
                          className="animate-pop inline-flex items-center gap-1.5 rounded-2xl border-2 border-line bg-surface px-3 py-1.5 text-[13px] font-bold leading-tight text-ink shadow-hard-sm"
                        >
                          <span className="text-ink-faint">{hint.label}:</span>
                          <span>{hint.value}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {isPixel && revealedHints.length > 0 && (
                    <p className="mt-3.5 text-center text-sm font-semibold text-ink-soft">
                      Picture clarity: {hintsUsed} of {QUIZ_CONFIG.maxHints} hints used.
                    </p>
                  )}
                </div>

                {/* Answer panel */}
                <div className="flex flex-col justify-center gap-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="pixel-label text-ink-faint">
                        Round {roundIndex + 1} of {QUIZ_CONFIG.rounds}
                      </span>
                      <span className="chip border-line bg-sun text-sun-ink">
                        Worth {numberFormat.format(currentPoints)} pts
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-[28px] font-extrabold leading-[1.05] tracking-tight text-ink sm:text-[34px]">
                      {MODE_INFO[mode].prompt}
                    </h2>
                    <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
                      {MODE_INFO[mode].description}
                    </p>
                  </div>

                  {feedback ? (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`flex items-start gap-3 rounded-2xl border-2 p-4 ${
                        feedback.correct
                          ? 'animate-pop border-success bg-success-soft'
                          : 'animate-wrong border-danger bg-danger-soft'
                      }`}
                    >
                      {feedback.correct ? (
                        <CheckCircleIcon
                          size={26}
                          weight="fill"
                          className="mt-0.5 shrink-0 text-success"
                          aria-hidden="true"
                        />
                      ) : (
                        <XCircleIcon
                          size={26}
                          weight="fill"
                          className="mt-0.5 shrink-0 text-danger"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p
                          className={`font-display text-2xl font-extrabold leading-tight ${
                            feedback.correct ? 'text-success' : 'text-danger'
                          }`}
                        >
                          {feedback.correct
                            ? `Correct! +${numberFormat.format(feedback.points)} pts`
                            : 'Not quite.'}
                        </p>
                        <p className="mt-1 text-[15px] font-semibold leading-snug text-ink-soft">
                          It’s <strong className="text-ink">{feedback.target.name}</strong>
                          {feedback.correct
                            ? '.'
                            : `. You answered ${feedback.answerName}.`}
                        </p>
                        <p className="mt-1.5 text-sm text-ink-faint">
                          {feedbackEndsRun ? 'Tallying your run…' : 'Next Pokémon coming up…'}
                        </p>
                      </div>
                      <div
                        className={`relative shrink-0 rounded-2xl border-2 p-1.5 shadow-hard-sm ${
                          feedback.correct
                            ? 'border-line bg-surface'
                            : 'border-danger bg-surface'
                        }`}
                      >
                        <Sprite
                          id={feedback.target.spriteId}
                          alt={feedback.target.name}
                          eager
                          className="h-20 w-20 sm:h-24 sm:w-24"
                        />
                        <span
                          className={`absolute -right-2 -top-2 flex size-7 items-center justify-center rounded-full border-2 border-line text-white shadow-hard-sm ${
                            feedback.correct ? 'bg-success' : 'bg-danger'
                          }`}
                        >
                          {feedback.correct ? (
                            <CheckCircleIcon size={16} weight="fill" aria-hidden="true" />
                          ) : (
                            <XCircleIcon size={16} weight="fill" aria-hidden="true" />
                          )}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} noValidate>
                      <PokemonAutocomplete
                        pool={data.pokemon}
                        query={query}
                        onQueryChange={(value) => {
                          setQuery(value);
                          setInputError(null);
                        }}
                        selectedId={selectedId}
                        onSelect={(pokemon) => {
                          setSelectedId(pokemon ? pokemon.id : null);
                          setInputError(null);
                        }}
                        disabled={!hidden}
                        error={inputError}
                        inputRef={inputRef}
                        showSprites={false}
                      />
                      <button
                        type="submit"
                        className="btn btn-primary mt-3.5 w-full py-3.5 text-lg"
                        disabled={!hidden}
                      >
                        <CheckCircleIcon size={20} weight="bold" aria-hidden="true" />
                        Check answer
                      </button>
                    </form>
                  )}

                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <button
                      type="button"
                      className="btn btn-sun min-w-0 flex-1 justify-between gap-2 px-4 py-3 text-[0.98rem]"
                      onClick={handleHint}
                      disabled={!hidden || hintsUsed >= QUIZ_CONFIG.maxHints}
                    >
                      <span className="flex items-center gap-2">
                        <LightbulbIcon size={18} weight="bold" aria-hidden="true" />
                        {hintsUsed >= QUIZ_CONFIG.maxHints
                          ? 'All hints used'
                          : `Hint (−${QUIZ_CONFIG.hintCost} pts)`}
                      </span>
                      <span className="font-pixel text-xs font-bold opacity-75">
                        {QUIZ_CONFIG.maxHints - hintsUsed} left
                      </span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost shrink-0 px-4 py-3 text-ink-soft hover:text-ink"
                      onClick={handleSurrender}
                      disabled={!hidden}
                    >
                      <FlagIcon size={16} weight="bold" aria-hidden="true" />
                      Surrender
                    </button>
                  </div>

                  <p className="text-sm leading-snug text-ink-faint">
                    {isPixel
                      ? 'Each hint sharpens the sprite and lowers this round’s value. Surrender ends the run.'
                      : 'Each hint adds a clue and lowers this round’s value by 200 points. Surrender ends the run.'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
