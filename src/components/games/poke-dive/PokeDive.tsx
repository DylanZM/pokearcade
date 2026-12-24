import { useCallback, useEffect, useRef, useState, type SubmitEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AnchorIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  FlagIcon,
  LockSimpleIcon,
  PlayIcon,
  TimerIcon,
  TrophyIcon,
  WavesIcon,
  XCircleIcon,
} from '@phosphor-icons/react';
import AnimatedScore from '@/components/games/AnimatedScore';
import GameHero from '@/components/games/GameHero';
import LoadError from '@/components/ui/LoadError';
import TypeBadge from '@/components/ui/TypeBadge';
import PokemonNameField from '@/components/games/PokemonNameField';
import Sprite from '@/components/ui/Sprite';
import { formatCandidateList, matchPokemonName } from '@/lib/pokemon-name';
import type { Pokemon } from '@/lib/pokemon';
import { STORAGE_KEYS, readBest, readRaw, saveBest, writeRaw } from '@/lib/storage';
import { usePokedex } from '@/lib/usePokedex';
import DiveTimer from './DiveTimer';
import {
  formatCountdown,
  isDailyDiveUsed,
  localDateKey,
  msUntilNextLocalMidnight,
  parseDailyDive,
  serializeDailyDive,
  type DailyDiveRecord,
} from './daily';
import {
  DIVE_CONFIG,
  diveZone,
  pickDivePrompts,
  scoreAnswer,
  type DivePrompt,
} from './logic';

type Phase = 'setup' | 'playing' | 'gameover';
type DiveMode = 'daily' | 'practice';

interface DiveHistoryEntry {
  prompt: DivePrompt;
  answerName: string | null;
  /** Set when a forgiving name match accepted a near-miss spelling. */
  typedName?: string;
  gained: number;
  tier: string | null;
}

interface Feedback {
  kind: 'success' | 'miss';
  title: string;
  detail: string;
  pokemon?: Pokemon;
  gained?: number;
}

interface DiveResult {
  depth: number;
  best: number;
  newRecord: boolean;
  history: DiveHistoryEntry[];
}

function formatMetres(value: number): string {
  return `${new Intl.NumberFormat('en-US').format(value)} m`;
}

export default function PokeDive() {
  const { state, retry } = usePokedex();
  const pool = state.status === 'ready' ? state.data.pokemon : null;

  const [phase, setPhase] = useState<Phase>('setup');
  const [mode, setMode] = useState<DiveMode>('daily');
  const [prompts, setPrompts] = useState<DivePrompt[]>([]);
  const [promptIndex, setPromptIndex] = useState(0);
  const [depth, setDepth] = useState(0);
  const [history, setHistory] = useState<DiveHistoryEntry[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [best, setBest] = useState(0);
  const [result, setResult] = useState<DiveResult | null>(null);
  const [runKey, setRunKey] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [dailyRecord, setDailyRecord] = useState<DailyDiveRecord | null>(null);

  const timeoutRef = useRef<number | null>(null);
  const resolvedRef = useRef(false);
  const depthRef = useRef(0);
  const historyRef = useRef<DiveHistoryEntry[]>([]);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);

  const clearTimer = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  // One local-calendar tick per second keeps the countdown accurate and
  // unlocks a fresh dive right after local midnight.
  useEffect(() => {
    const sync = () => {
      setNow(new Date());
      setDailyRecord(parseDailyDive(readRaw(STORAGE_KEYS.pokeDiveDaily)));
    };
    sync();
    const interval = window.setInterval(sync, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const persistDaily = useCallback((nextDepth: number, completed: boolean) => {
    const record: DailyDiveRecord = {
      date: localDateKey(new Date()),
      depth: Math.max(0, Math.floor(nextDepth)),
      completed,
    };
    writeRaw(STORAGE_KEYS.pokeDiveDaily, serializeDailyDive(record));
    setDailyRecord(record);
  }, []);

  const usedToday = isDailyDiveUsed(dailyRecord, now);
  const nextDiveIn = formatCountdown(msUntilNextLocalMidnight(now));

  useEffect(() => {
    if (state.status === 'ready' && phase === 'setup') {
      setBest(readBest(STORAGE_KEYS.pokeDive));
    }
  }, [phase, state.status]);

  useEffect(() => {
    if (phase === 'gameover') {
      resultHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  const finishDive = () => {
    const finalDepth = depthRef.current;
    const key = STORAGE_KEYS.pokeDive;
    if (mode === 'daily') {
      const newRecord = finalDepth > 0 ? saveBest(key, finalDepth) : false;
      const nextBest = Math.max(readBest(key), finalDepth);
      setBest(nextBest);
      persistDaily(finalDepth, true);
      setResult({
        depth: finalDepth,
        best: nextBest,
        newRecord,
        history: historyRef.current,
      });
    } else {
      setResult({
        depth: finalDepth,
        best: readBest(key),
        newRecord: false,
        history: historyRef.current,
      });
    }
    setFeedback(null);
    setPhase('gameover');
  };

  const completePrompt = (
    entry: DiveHistoryEntry,
    currentIndex: number,
    feedbackValue: Feedback,
    delay: number,
  ) => {
    resolvedRef.current = true;
    const nextDepth = Math.min(DIVE_CONFIG.maxDepth, depthRef.current + entry.gained);
    depthRef.current = nextDepth;
    historyRef.current = [...historyRef.current, entry];
    setDepth(nextDepth);
    setHistory(historyRef.current);
    if (mode === 'daily') persistDaily(nextDepth, false);
    setFeedback(feedbackValue);
    setError(null);

    timeoutRef.current = window.setTimeout(() => {
      timeoutRef.current = null;
      if (currentIndex + 1 >= prompts.length) {
        finishDive();
      } else {
        resolvedRef.current = false;
        setPromptIndex(currentIndex + 1);
        setQuery('');
        setError(null);
        setFeedback(null);
      }
    }, delay);
  };

  const startDive = (nextMode: DiveMode = 'daily') => {
    if (!pool) return;
    if (nextMode === 'daily') {
      const storedRecord = parseDailyDive(readRaw(STORAGE_KEYS.pokeDiveDaily));
      if (isDailyDiveUsed(storedRecord, new Date())) {
        setDailyRecord(storedRecord);
        setNow(new Date());
        return;
      }
    }
    clearTimer();
    let nextPrompts: DivePrompt[];
    try {
      nextPrompts = pickDivePrompts(pool);
    } catch {
      setError('Could not build a dive. Reload the page and try again.');
      return;
    }

    // Consume the daily attempt before the first prompt so refreshing or
    // closing the tab cannot unlock a second run on the same day.
    if (nextMode === 'daily') persistDaily(0, false);
    setMode(nextMode);
    resolvedRef.current = false;
    depthRef.current = 0;
    historyRef.current = [];
    setPrompts(nextPrompts);
    setPromptIndex(0);
    setDepth(0);
    setHistory([]);
    setFeedback(null);
    setQuery('');
    setError(null);
    setResult(null);
    setBest(readBest(STORAGE_KEYS.pokeDive));
    setRunKey((current) => current + 1);
    setPhase('playing');
  };

  const handleQuit = () => {
    if (phase !== 'playing' && phase !== 'gameover') return;
    clearTimer();
    if (phase === 'playing' && mode === 'daily') {
      if (depthRef.current > 0) {
        saveBest(STORAGE_KEYS.pokeDive, depthRef.current);
        setBest(readBest(STORAGE_KEYS.pokeDive));
      }
      persistDaily(depthRef.current, true);
    }
    setMode('daily');
    resolvedRef.current = false;
    depthRef.current = 0;
    historyRef.current = [];
    setPrompts([]);
    setPromptIndex(0);
    setDepth(0);
    setHistory([]);
    setFeedback(null);
    setQuery('');
    setError(null);
    setResult(null);
    setPhase('setup');
  };

  const handleExpire = () => {
    if (phase !== 'playing' || resolvedRef.current || feedback !== null) return;
    const prompt = prompts[promptIndex];
    if (!prompt) return;
    completePrompt(
      { prompt, answerName: null, gained: 0, tier: null },
      promptIndex,
      {
        kind: 'miss',
        title: 'Out of time!',
        detail: 'The sub moves on to the next prompt with no depth gained.',
      },
      1400,
    );
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (phase !== 'playing' || feedback !== null || resolvedRef.current || !pool) return;
    const prompt = prompts[promptIndex];
    if (!prompt) return;

    const rawQuery = query.trim();
    if (rawQuery.length === 0) {
      setError('Type a Pokémon name first.');
      return;
    }
    const match = matchPokemonName(pool, rawQuery);
    if (match.kind === 'none') {
      setError(`We don’t recognize “${rawQuery}”. Check the spelling and try again.`);
      return;
    }
    if (match.kind === 'ambiguous') {
      setError(
        `“${rawQuery}” could mean ${formatCandidateList(match.candidates)}. Type a little more.`,
      );
      return;
    }
    const answer = match.pokemon;
    const corrected = match.kind === 'fuzzy';

    if (!prompt.matches(answer)) {
      setError(
        corrected
          ? `“${rawQuery}” counted as ${answer.name}, which doesn’t fit this prompt. Wrong guesses are free — keep digging!`
          : `${answer.name} doesn’t fit this prompt. Wrong guesses are free — keep digging!`,
      );
      setQuery('');
      return;
    }

    const score = scoreAnswer(pool, prompt, answer);
    if (!score) {
      setError(`${answer.name} does not fit this prompt.`);
      return;
    }

    setQuery('');
    completePrompt(
      {
        prompt,
        answerName: answer.name,
        typedName: corrected ? rawQuery : undefined,
        gained: score.depth,
        tier: score.tier,
      },
      promptIndex,
      {
        kind: 'success',
        title: `${answer.name} fits! +${formatMetres(score.depth)}`,
        detail: `${corrected ? `“${rawQuery}” counted as ${answer.name}. ` : ''}${score.tier} pick — the sub dives deeper.`,
        pokemon: answer,
        gained: score.depth,
      },
      1600,
    );
  };

  const currentPrompt = prompts[promptIndex];
  const zone = diveZone(depth);
  const progress = Math.max(0, Math.min(100, (depth / DIVE_CONFIG.maxDepth) * 100));

  return (
    <section
      aria-labelledby="poke-dive-title"
      className="mx-auto w-full max-w-[1080px] px-5 pb-16 pt-8 sm:px-8 sm:pt-10"
    >
      <GameHero
        slug="poke-dive"
        number="07"
        kicker="7 prompts · 20s each · one dive a day"
        title="Poké Dive"
        titleId="poke-dive-title"
        description="Name any Pokémon that fits the prompt before the clock runs out. Rarer picks carry your sub deeper toward 7,000 m."
      />

      {state.status === 'loading' && (
        <div aria-busy="true" aria-label="Loading Poké Dive">
          <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4">
            <div className="skeleton h-8 w-44" />
            <div className="skeleton h-8 w-28" />
          </div>
          <div className="grid gap-4 p-5 sm:p-7">
            <div className="skeleton h-6 w-64" />
            <div className="skeleton h-14 w-full rounded-2xl" />
            <div className="skeleton h-14 w-48 rounded-2xl" />
          </div>
          <span className="sr-only">Loading the Pokédex…</span>
        </div>
      )}

      {state.status === 'error' && (
        <LoadError
          title="The Pokédex didn’t load."
          message="Poké Dive needs the National Dex data for its prompts. Check your connection and try again."
          onRetry={retry}
        />
      )}

      {state.status === 'ready' && phase === 'setup' && (
        <div className="animate-fade-up">
          <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4 sm:px-7">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl border-2 border-line bg-night text-sun">
                <AnchorIcon size={19} weight="bold" aria-hidden="true" />
              </span>
              <h2 className="font-display text-xl font-extrabold text-ink sm:text-2xl">
                How deep can you go?
              </h2>
            </div>
            <span className="chip border-line bg-surface text-ink">
              <TrophyIcon size={14} weight="bold" aria-hidden="true" />
              Best {formatMetres(best)}
            </span>
          </div>

          <div className="p-5 sm:p-7">
            {usedToday ? (
              <div className="mt-5 border-y-2 border-line-soft py-4 sm:py-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                  <div className="flex items-start gap-3">
                    <span
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-line bg-night text-sun"
                      aria-hidden="true"
                    >
                      <LockSimpleIcon size={19} weight="bold" />
                    </span>
                    <div>
                      <p className="font-display text-lg font-bold leading-tight text-ink">
                        Today’s dive is logged
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                        Poké Dive is once per day. A fresh run unlocks at local midnight.
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-end">
                    <span className="chip border-line bg-surface text-ink">
                      Today · {formatMetres(dailyRecord?.depth ?? 0)}
                    </span>
                    <span className="chip border-line bg-night text-sun">
                      Next dive in{' '}
                      <strong className="font-pixel text-sm leading-none">{nextDiveIn}</strong>
                    </span>
                  </div>
                </div>
                <div className="mt-4 flex flex-col-reverse gap-2 border-t-2 border-line-soft pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm font-semibold text-ink-soft">
                    {dailyRecord?.completed
                      ? 'Your result is saved in today’s dive log.'
                      : 'Today’s dive was started. A fresh run unlocks after midnight.'}
                  </p>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Link to="/games" className="btn btn-sm bg-surface">
                      Back to games
                    </Link>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => startDive('practice')}
                    >
                      <PlayIcon size={15} weight="fill" aria-hidden="true" />
                      Practice mode
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 flex flex-col gap-4 border-y-2 border-line-soft py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:py-5">
                <div>
                  <p className="font-display text-lg font-bold leading-tight text-ink">
                    Ready to dive?
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                    Seven fresh prompts wait below the surface. You get one dive per day.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => startDive('daily')}
                  >
                    <PlayIcon size={18} weight="fill" aria-hidden="true" />
                    Start dive
                  </button>
                  <button
                    type="button"
                    className="btn bg-surface"
                    onClick={() => startDive('practice')}
                  >
                    Practice mode
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {state.status === 'ready' && phase === 'playing' && currentPrompt && (
        <div className="animate-fade-up">
          <div className="arena-bg flex flex-wrap items-center justify-between gap-3 border-b-2 border-line px-4 py-3.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-2" aria-label="Dive status">
              <span className="chip border-line bg-night text-sun">
                <AnchorIcon size={14} weight="bold" aria-hidden="true" />
                <AnimatedScore
                  value={depth}
                  format={(value) => formatMetres(value)}
                />
              </span>
              <span className="chip border-line bg-surface text-ink">
                Prompt{' '}
                <strong className="font-pixel text-sm leading-none">
                  {promptIndex + 1}/{prompts.length}
                </strong>
              </span>
              <span className="chip border-line bg-surface text-ink">
                <TrophyIcon size={14} weight="bold" aria-hidden="true" />
                Best {formatMetres(best)}
              </span>
              {mode === 'practice' && (
                <span className="chip border-line bg-sun text-sun-ink">Practice</span>
              )}
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm px-2.5 text-ink-soft hover:text-ink"
              onClick={handleQuit}
            >
              <FlagIcon size={15} weight="bold" aria-hidden="true" />
              End dive
            </button>
          </div>

          <div className="dot-grid p-4 sm:p-7">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-5">
              {/* Dive panel */}
              <div className="flex flex-col gap-4 rounded-[1.5rem] border-2 border-line bg-surface p-4 shadow-hard-sm sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="pixel-label text-ink-faint">Current depth</span>
                    <p className="mt-1 font-pixel text-5xl font-bold leading-none text-ink sm:text-6xl">
                      <AnimatedScore
                        value={depth}
                        format={(value) => new Intl.NumberFormat('en-US').format(value)}
                      />
                      <span className="ml-1 text-2xl text-ink-soft">m</span>
                    </p>
                    <span className="chip mt-2 border-line bg-surface-2 text-ink">
                      <WavesIcon size={14} weight="bold" aria-hidden="true" />
                      {zone}
                    </span>
                  </div>

                  <div className="flex flex-col items-center gap-1.5">
                    <span className="pixel-label text-ink-faint">Time left</span>
                    <div className="rounded-full border-2 border-line bg-surface p-1.5">
                      <DiveTimer
                        durationMs={DIVE_CONFIG.promptMs}
                        running={feedback === null}
                        resetKey={`${runKey}-${promptIndex}`}
                        onExpire={handleExpire}
                      />
                    </div>
                  </div>
                </div>

                {/* Depth gauge */}
                <div>
                  <div
                    className="relative h-5 overflow-hidden rounded-full border-2 border-line bg-canvas"
                    role="progressbar"
                    aria-label="Depth progress"
                    aria-valuemin={0}
                    aria-valuemax={DIVE_CONFIG.maxDepth}
                    aria-valuenow={depth}
                  >
                    <div
                      className="h-full rounded-r-full bg-brand transition-[width] duration-500"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between font-pixel text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
                    <span>0 m</span>
                    <span>3,500 m</span>
                    <span>7,000 m</span>
                  </div>
                </div>

                {/* Prompt dots */}
                <ol className="flex items-center gap-2" aria-label="Prompt progress">
                  {prompts.map((prompt, index) => {
                    const done = history[index];
                    const state =
                      done && done.answerName
                        ? 'bg-success'
                        : done
                          ? 'bg-danger'
                          : index === promptIndex
                            ? 'bg-sun'
                            : 'bg-surface-3';
                    return (
                      <li
                        key={prompt.id}
                        aria-label={`Prompt ${index + 1}: ${
                          done
                            ? done.answerName
                              ? 'answered'
                              : 'missed'
                            : index === promptIndex
                              ? 'current'
                              : 'upcoming'
                        }`}
                        className={`h-2.5 flex-1 rounded-full ${state}`}
                      />
                    );
                  })}
                </ol>

                <p className="mt-auto border-t-2 border-line-soft pt-3 text-sm font-semibold leading-snug text-ink-soft">
                  Name the Pokémon that fits each prompt. Wrong guesses are free — the clock costs
                  the depth.
                </p>
              </div>

              {/* Prompt card */}
              <div className="flex flex-col rounded-[1.5rem] border-2 border-line bg-surface p-4 shadow-hard-sm sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="pixel-label text-ink-faint">
                    Prompt {promptIndex + 1} of {prompts.length}
                  </span>
                  {currentPrompt.type && <TypeBadge type={currentPrompt.type} size="md" />}
                </div>
                <h2 className="mt-2 font-display text-3xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-4xl">
                  Name {currentPrompt.label}.
                </h2>

                {feedback ? (
                  feedback.kind === 'success' && feedback.pokemon ? (
                    <div
                      aria-live="polite"
                      className="animate-pop mt-4 overflow-hidden rounded-2xl border-2 border-success bg-success-soft"
                    >
                      <div className="flex items-center gap-4 p-4">
                        <div className="relative shrink-0 rounded-2xl border-2 border-line bg-surface p-1.5 shadow-hard-sm">
                          <Sprite
                            id={feedback.pokemon.spriteId}
                            alt={feedback.pokemon.name}
                            eager
                            className="h-24 w-24 sm:h-28 sm:w-28"
                            imgClassName="drop-shadow-[0_8px_0_rgba(17,24,39,0.08)]"
                          />
                          <span className="absolute -right-2 -top-2 flex size-8 items-center justify-center rounded-full border-2 border-line bg-success text-white shadow-hard-sm">
                            <CheckCircleIcon size={18} weight="fill" aria-hidden="true" />
                          </span>
                        </div>
                        <div className="min-w-0">
                          <span className="pixel-label text-success">Correct!</span>
                          <p className="font-display text-2xl font-extrabold leading-tight text-ink sm:text-[28px]">
                            {feedback.pokemon.name}
                          </p>
                          <span className="animate-score-pop mt-2 inline-flex items-center rounded-xl border-2 border-line bg-sun px-3 py-1.5 font-pixel text-2xl font-bold leading-none text-sun-ink shadow-hard-sm">
                            +{formatMetres(feedback.gained ?? 0)}
                          </span>
                        </div>
                      </div>
                      <p className="border-t-2 border-success/30 px-4 py-2.5 text-sm font-semibold leading-snug text-ink-soft">
                        {feedback.detail}
                      </p>
                    </div>
                  ) : (
                    <div
                      role="status"
                      aria-live="polite"
                      className="animate-wrong mt-4 flex items-start gap-3 rounded-2xl border-2 border-danger bg-danger-soft px-4 py-3"
                    >
                      <XCircleIcon
                        size={22}
                        weight="fill"
                        className="mt-0.5 shrink-0 text-danger"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="font-display text-lg font-extrabold leading-tight text-danger">
                          {feedback.title}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold leading-snug text-ink-soft">
                          {feedback.detail}
                        </p>
                      </div>
                    </div>
                  )
                ) : (
                  <form onSubmit={handleSubmit} className="mt-4 text-ink" noValidate>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                      <div className="min-w-0 flex-1">
                        <PokemonNameField
                          value={query}
                          onChange={(value) => {
                            setQuery(value);
                            if (error) setError(null);
                          }}
                          error={error}
                          label="Your answer"
                          helper="Type a name and lock it in. Typos within a letter or two are forgiven, and wrong guesses are free while the clock runs."
                          placeholder="e.g. Magikarp"
                        />
                      </div>
                      <button type="submit" className="btn btn-primary shrink-0 sm:mb-1">
                        Lock it in
                        <ArrowRightIcon size={17} weight="bold" aria-hidden="true" />
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {state.status === 'ready' && phase === 'gameover' && result && (
        <div className="animate-fade-up">
          <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4 sm:px-7">
            <span className="chip border-line bg-night text-sun">
              <WavesIcon size={14} weight="bold" aria-hidden="true" />
              Dive complete
            </span>
            <span className="pixel-label text-ink-faint">
              {mode === 'practice' ? 'Practice mode' : 'Poké Dive'}
            </span>
          </div>

          <div className="px-5 py-8 text-center sm:px-8 sm:py-10">
            <h2
              ref={resultHeadingRef}
              tabIndex={-1}
              className="font-display text-4xl font-extrabold leading-none tracking-tight text-ink outline-none sm:text-5xl"
            >
              {result.depth > 0 ? `You reached ${formatMetres(result.depth)}!` : 'Back to the surface.'}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[15px] text-ink-soft">
              {mode === 'practice'
                ? 'Practice runs do not use your daily dive or change your best depth.'
                : result.newRecord
                  ? 'That’s a new personal best. The trench remembers your name.'
                  : `${zone}. A new dive unlocks at local midnight.`}
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <div className="min-w-[9.5rem] rounded-2xl border-2 border-line bg-canvas px-6 py-4">
                <span className="pixel-label text-ink-faint">This dive</span>
                <span className="mt-1 block font-pixel text-4xl font-bold leading-none text-ink">
                  {formatMetres(result.depth)}
                </span>
              </div>
              <div className="min-w-[9.5rem] rounded-2xl border-2 border-line bg-sun px-6 py-4 text-sun-ink">
                <span className="pixel-label">Best depth</span>
                <span className="mt-1 block font-pixel text-4xl font-bold leading-none">
                  {formatMetres(result.best)}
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

            <div className="mx-auto mt-6 max-w-2xl rounded-2xl border-2 border-line-soft bg-surface-2/70 p-4 text-left sm:p-5">
              <span className="pixel-label text-ink-faint">Dive log</span>
              <ol className="mt-3 grid gap-2">
                {result.history.map((entry, index) => (
                  <li
                    key={entry.prompt.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-line-soft bg-surface px-3 py-2"
                  >
                    <span className="min-w-0 text-sm font-semibold leading-snug text-ink">
                      <span className="pixel-label mr-2 text-ink-faint">{index + 1}</span>
                      {entry.prompt.label}
                    </span>
                    <span className="flex items-center gap-2 text-sm font-bold">
                      {entry.answerName ? (
                        <>
                          <span className="text-ink-soft">
                            {entry.answerName}
                            {entry.typedName && (
                              <span className="block text-xs font-semibold text-ink-faint">
                                typed “{entry.typedName}”
                              </span>
                            )}
                          </span>
                          <span className="chip border-transparent bg-success-soft text-success">
                            +{formatMetres(entry.gained)}
                          </span>
                        </>
                      ) : (
                        <span className="chip border-transparent bg-danger-soft text-danger">
                          Timed out
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            {mode === 'daily' && (
              <p className="mt-5 inline-flex flex-wrap items-center justify-center gap-2 text-sm font-semibold text-ink-soft">
                <LockSimpleIcon size={15} weight="bold" aria-hidden="true" />
                Next dive unlocks in{' '}
                <span className="chip border-line bg-surface text-ink">
                  <strong className="font-pixel text-sm leading-none">{nextDiveIn}</strong>
                </span>
              </p>
            )}

            <div className="mt-7 flex flex-col-reverse justify-center gap-3 sm:flex-row">
              {mode === 'practice' ? (
                <>
                  <Link to="/games" className="btn bg-surface">
                    Back to games
                  </Link>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => startDive('practice')}
                  >
                    <PlayIcon size={17} weight="fill" aria-hidden="true" />
                    Practice again
                  </button>
                </>
              ) : (
                <>
                  <Link to="/games" className="btn btn-primary">
                    Back to games
                    <ArrowRightIcon size={17} weight="bold" aria-hidden="true" />
                  </Link>
                  <button type="button" className="btn bg-surface" onClick={handleQuit}>
                    Back to start
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
