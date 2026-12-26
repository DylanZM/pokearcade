import { useCallback, useEffect, useRef, useState, type SubmitEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AnchorIcon,
  ArrowElbowDownLeftIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  FlagIcon,
  LockSimpleIcon,
  PlayIcon,
  TimerIcon,
  TrophyIcon,
  WavesIcon,
  XIcon,
} from '@phosphor-icons/react';
import AnimatedScore from '@/components/games/AnimatedScore';
import GameHero from '@/components/games/GameHero';
import GameHud, { HudStat } from '@/components/games/GameHud';
import GameStart from '@/components/games/GameStart';
import LoadError from '@/components/ui/LoadError';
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
  /** Sprite of the accepted Pokémon, shown in the final summary. */
  spriteId?: number;
  gained: number;
  tier: string | null;
}

interface Feedback {
  kind: 'success' | 'no-answer';
  detail: string;
  reason?: 'timeout' | 'skip';
  pokemon?: Pokemon;
  gained?: number;
  tier?: string | null;
}

const PROMPT_KIND_LABEL: Record<DivePrompt['kind'], string> = {
  type: 'Types',
  generation: 'Generations',
  special: 'Wild card',
};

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
  const [copied, setCopied] = useState(false);

  const timeoutRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);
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

  useEffect(
    () => () => {
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    },
    [],
  );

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

  const advancePrompt = (currentIndex: number) => {
    if (currentIndex + 1 >= prompts.length) {
      finishDive();
      return;
    }
    clearTimer();
    resolvedRef.current = false;
    setPromptIndex(currentIndex + 1);
    setQuery('');
    setError(null);
    setFeedback(null);
  };

  const completePrompt = (
    entry: DiveHistoryEntry,
    currentIndex: number,
    feedbackValue: Feedback,
    delay: number | null,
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

    if (delay === null) return;
    timeoutRef.current = window.setTimeout(() => {
      timeoutRef.current = null;
      advancePrompt(currentIndex);
    }, delay);
  };

  const handleNext = () => {
    if (phase !== 'playing' || feedback === null) return;
    advancePrompt(promptIndex);
  };

  const handleSkip = () => {
    if (phase !== 'playing' || resolvedRef.current || feedback !== null) return;
    const prompt = prompts[promptIndex];
    if (!prompt) return;
    clearTimer();
    completePrompt(
      { prompt, answerName: null, gained: 0, tier: null },
      promptIndex,
      {
        kind: 'no-answer',
        reason: 'skip',
        detail: 'Skipped — sometimes the sea keeps its secrets.',
      },
      null,
    );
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
        kind: 'no-answer',
        reason: 'timeout',
        detail: 'Time ran out — the sea is patient, but the timer isn’t.',
      },
      null,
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

    if (!prompt.matches(answer, pool)) {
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
        spriteId: answer.spriteId,
        gained: score.depth,
        tier: score.tier,
      },
      promptIndex,
      {
        kind: 'success',
        detail: `${corrected ? `“${rawQuery}” counted as ${answer.name}. ` : ''}${score.tier} pick — the sub dives deeper.`,
        pokemon: answer,
        gained: score.depth,
        tier: score.tier,
      },
      null,
    );
  };

  const handleCopyResult = () => {
    if (!result) return;
    const text = [
      `Poké Dive — ${formatMetres(result.depth)} (${diveZone(result.depth)})`,
      ...result.history.map(
        (entry, index) =>
          `${index + 1}. Name ${entry.prompt.label}: ${entry.answerName ?? 'No answer'}${
            entry.answerName ? ` (+${entry.gained} m)` : ''
          }`,
      ),
    ].join('\n');
    const markCopied = () => {
      setCopied(true);
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        copiedTimerRef.current = null;
        setCopied(false);
      }, 2000);
    };
    const clipboard = navigator.clipboard;
    if (!clipboard) return;
    clipboard.writeText(text).then(markCopied).catch(() => {});
  };

  const currentPrompt = prompts[promptIndex];
  const zone = diveZone(depth);
  const spotlightEntry = result
    ? result.history.reduce<DiveHistoryEntry | null>((bestEntry, entry) => {
        if (!entry.answerName || entry.spriteId == null) return bestEntry;
        if (!bestEntry) return entry;
        return entry.gained > bestEntry.gained ? entry : bestEntry;
      }, null)
    : null;
  const progress = Math.max(0, Math.min(100, (depth / DIVE_CONFIG.maxDepth) * 100));

  return (
    <section
      aria-labelledby="poke-dive-title"
      className="mx-auto w-full max-w-[1080px] px-5 pb-16 pt-8 sm:px-8 sm:pt-10"
    >
      <GameHero
        slug="poke-dive"
        number="07"
        kicker="Deep-sea naming"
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
        <GameStart
          icon={<AnchorIcon size={26} weight="bold" aria-hidden="true" />}
          title="How deep can you go?"
          bestValue={formatMetres(best)}
          facts={[
            {
              icon: <WavesIcon size={16} weight="bold" aria-hidden="true" />,
              label: '7 prompts',
            },
            {
              icon: <TimerIcon size={16} weight="bold" aria-hidden="true" />,
              label: '20 seconds each',
            },
            {
              icon: <TrophyIcon size={16} weight="bold" aria-hidden="true" />,
              label: 'One dive per day',
            },
          ]}
          action={
            usedToday ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-line bg-sun text-sun-ink shadow-hard-sm"
                      aria-hidden="true"
                    >
                      <LockSimpleIcon size={19} weight="bold" />
                    </span>
                    <div>
                      <p className="font-display text-lg font-bold leading-tight text-ink">
                        Today’s dive is logged
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                        {dailyRecord?.completed
                          ? 'Your result is saved for today. A fresh run unlocks at midnight.'
                          : 'Today’s dive was started. A fresh run unlocks at midnight.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-end">
                    <span className="chip border-line bg-canvas text-ink">
                      Today · {formatMetres(dailyRecord?.depth ?? 0)}
                    </span>
                    <span className="chip border-line bg-night text-sun">
                      Next dive in{' '}
                      <strong className="font-pixel text-sm leading-none">{nextDiveIn}</strong>
                    </span>
                  </div>
                </div>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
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
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-display text-lg font-bold leading-tight text-ink">
                  Ready to dive?
                </p>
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
            )
          }
        />
      )}

      {state.status === 'ready' && phase === 'playing' && currentPrompt && (
        <div className="animate-fade-up">
          <div className="dot-grid p-4 sm:p-7">
            <div className="mx-auto grid max-w-[960px] gap-5 lg:grid-cols-[minmax(0,1fr)_210px] lg:items-start lg:gap-7">
              <GameHud
                vertical
                className="lg:order-2"
                label={
                  <>
                    <AnchorIcon size={14} weight="bold" aria-hidden="true" />
                    Poké Dive
                  </>
                }
                action={
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm px-2.5"
                    onClick={handleQuit}
                  >
                    <FlagIcon size={15} weight="bold" aria-hidden="true" />
                    End dive
                  </button>
                }
              >
                <HudStat label="Depth" accent>
                  <AnimatedScore value={depth} format={(value) => formatMetres(value)} />
                </HudStat>
                <HudStat label="Prompt">
                  {promptIndex + 1}/{prompts.length}
                </HudStat>
                <HudStat label="Zone">{zone}</HudStat>
                <HudStat label="Best">{formatMetres(best)}</HudStat>
                {mode === 'practice' && <HudStat label="Mode">Practice</HudStat>}
              </GameHud>

              <div className="min-w-0 lg:order-1">
              {/* Depth gauge */}
              <div className="mb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 pixel-label text-ink-soft">
                    <WavesIcon size={13} weight="bold" aria-hidden="true" />
                    Surface
                  </span>
                  <span className="pixel-label text-ink-faint">7,000 m</span>
                </div>
                <div
                  className="relative mt-2 h-4 overflow-hidden rounded-full border-2 border-line bg-surface"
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
                  <span
                    className="pointer-events-none absolute inset-0 flex justify-between px-[14%]"
                    aria-hidden="true"
                  >
                    {Array.from({ length: 5 }, (_, index) => (
                      <span key={index} className="h-full w-0.5 bg-line/30" />
                    ))}
                  </span>
                </div>
              </div>

              {/* Prompt progress */}
              <ol className="mb-4 flex items-center gap-1.5" aria-label="Prompt progress">
                {prompts.map((prompt, index) => {
                  const done = history[index];
                  const state =
                    done && done.answerName
                      ? 'bg-sun'
                      : done
                        ? 'bg-danger'
                        : index === promptIndex
                          ? 'bg-surface'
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
                      className={`relative h-3.5 flex-1 overflow-hidden rounded-md border-2 border-line shadow-[2px_2px_0_0_rgba(17,24,39,0.4)] ${state}`}
                    >
                      {index === promptIndex && !done && (
                        <span
                          className="absolute inset-0 animate-pulse bg-sun"
                          aria-hidden="true"
                        />
                      )}
                    </li>
                  );
                })}
              </ol>

              {/* Game card */}
              <div className="rounded-[1.75rem] border-2 border-line bg-surface p-5 shadow-hard sm:p-7">
                {feedback ? (
                  feedback.kind === 'success' && feedback.pokemon ? (
                    <div aria-live="polite" className="animate-fade-up">
                      <div className="flex items-center gap-4 sm:gap-6">
                        <div className="relative flex size-24 shrink-0 items-center justify-center rounded-full border-2 border-line bg-sun shadow-hard-sm sm:size-28">
                          <Sprite
                            id={feedback.pokemon.spriteId}
                            alt={feedback.pokemon.name}
                            eager
                            className="h-32 w-32 sm:h-36 sm:w-36"
                            imgClassName="animate-pop drop-shadow-[0_8px_0_rgba(17,24,39,0.16)]"
                          />
                        </div>
                        <div className="min-w-0">
                          <span className="pixel-label text-ink-faint">You answered</span>
                          <p className="font-display text-3xl font-extrabold leading-none text-ink sm:text-4xl">
                            {feedback.pokemon.name}
                          </p>
                          {feedback.tier && (
                            <span className="animate-pop mt-3 inline-block -rotate-3 rounded-lg border-2 border-line bg-sun px-3 py-1 font-pixel text-[11px] font-bold uppercase tracking-[0.1em] text-sun-ink shadow-hard-sm">
                              {feedback.tier}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-6 flex items-baseline gap-2.5 border-t-2 border-dashed border-line-soft pt-4">
                        <span className="animate-score-pop font-display text-5xl font-extrabold leading-none text-ink sm:text-6xl">
                          +{formatMetres(feedback.gained ?? 0)}
                        </span>
                        <span className="pixel-label text-ink-faint">deeper</span>
                      </div>
                      <p className="mt-2 text-[15px] font-semibold leading-snug text-ink-soft">
                        {feedback.detail}
                      </p>

                      <button
                        type="button"
                        className="btn btn-primary mt-5 w-full justify-center py-3.5 text-lg"
                        onClick={handleNext}
                      >
                        {promptIndex + 1 >= prompts.length ? 'See results' : 'Next prompt'}
                        <ArrowRightIcon size={18} weight="bold" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <div role="status" aria-live="polite" className="animate-fade-up">
                      <div className="flex items-center gap-4 sm:gap-6">
                        <div className="flex size-24 shrink-0 items-center justify-center rounded-full border-2 border-line bg-line-soft text-ink shadow-hard-sm sm:size-28">
                          <XIcon size={44} weight="bold" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-display text-3xl font-extrabold leading-none text-ink sm:text-4xl">
                            No answer
                          </p>
                          <span className="animate-pop mt-3 inline-block -rotate-3 rounded-lg border-2 border-line bg-surface-2 px-3 py-1 font-pixel text-[11px] font-bold uppercase tracking-[0.12em] text-ink shadow-hard-sm">
                            Not a catch
                          </span>
                        </div>
                      </div>

                      <div className="mt-6 flex items-baseline gap-2.5 border-t-2 border-dashed border-line-soft pt-4">
                        <span className="font-display text-5xl font-extrabold leading-none text-ink sm:text-6xl">
                          +0
                        </span>
                        <span className="pixel-label text-ink-faint">m deeper</span>
                      </div>

                      <div className="mt-4 grid grid-cols-5 gap-1.5" aria-hidden="true">
                        {Array.from({ length: 5 }, (_, index) => (
                          <span
                            key={index}
                            className="h-4 rounded-md border-2 border-line bg-surface"
                          />
                        ))}
                      </div>

                      <p className="mt-5 text-[15px] font-bold leading-snug text-ink sm:text-base">
                        {feedback.detail}
                      </p>

                      <button
                        type="button"
                        className="btn btn-sun mt-5 w-full justify-center py-3.5 text-lg"
                        onClick={handleNext}
                      >
                        {promptIndex + 1 >= prompts.length ? 'See results' : 'Next prompt'}
                        <span className="kbd" aria-hidden="true">
                          <ArrowElbowDownLeftIcon size={13} weight="bold" />
                        </span>
                      </button>
                    </div>
                  )
                ) : (
                  <div aria-live="polite">
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center rounded-lg bg-night px-3 py-1.5 font-pixel text-[11px] font-bold uppercase leading-none tracking-[0.1em] text-cream">
                        {promptIndex + 1} / {prompts.length} ·{' '}
                        {PROMPT_KIND_LABEL[currentPrompt.kind]}
                      </span>
                      <div className="rounded-full border-2 border-line bg-surface p-1 shadow-hard-sm">
                        <DiveTimer
                          durationMs={DIVE_CONFIG.promptMs}
                          running={feedback === null}
                          resetKey={`${runKey}-${promptIndex}`}
                          onExpire={handleExpire}
                        />
                      </div>
                    </div>

                    <h2 className="mt-5 font-display text-3xl font-extrabold leading-[1.02] tracking-tight text-ink sm:text-[42px]">
                      Name {currentPrompt.label}.
                    </h2>

                    <form onSubmit={handleSubmit} className="mt-6 text-ink" noValidate>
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
                      <div className="mt-3.5 flex gap-2.5">
                        <button
                          type="button"
                          className="btn btn-ghost px-5 py-3"
                          onClick={handleSkip}
                        >
                          Skip
                        </button>
                        <button
                          type="submit"
                          className="btn btn-primary flex-1 justify-center py-3 text-lg"
                        >
                          Lock it in
                          <ArrowRightIcon size={18} weight="bold" aria-hidden="true" />
                        </button>
                      </div>
                    </form>

                  </div>
                )}
              </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {state.status === 'ready' && phase === 'gameover' && result && (
        <div className="animate-fade-up">
          <div className="mx-auto max-w-[560px]">
            <div className="rounded-[1.75rem] border-2 border-line bg-surface p-5 shadow-hard sm:p-7">
              <div className="text-center">
                <span className="inline-flex items-center rounded-lg bg-night px-3 py-1.5 font-pixel text-[11px] font-bold uppercase leading-none tracking-[0.1em] text-cream">
                  {mode === 'practice' ? 'Practice dive' : 'Daily dive'}
                </span>
                <h2
                  ref={resultHeadingRef}
                  tabIndex={-1}
                  className="mt-4 flex items-end justify-center gap-1.5 font-pixel text-5xl font-bold leading-none tracking-tight text-ink outline-none sm:text-6xl"
                >
                  {formatMetres(result.depth).replace(/ m$/, '')}
                  <span className="font-display text-2xl font-extrabold text-ink-soft">m</span>
                </h2>
                <p className="sr-only">
                  {result.depth > 0 ? `You reached ${formatMetres(result.depth)}.` : 'Back to the surface.'}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <span className="inline-flex items-center rounded-lg border-2 border-line bg-sun px-3 py-1 font-pixel text-[11px] font-bold uppercase tracking-[0.08em] text-sun-ink shadow-hard-sm">
                    {diveZone(result.depth)}
                  </span>
                  <span className="chip border-line bg-canvas text-ink-soft">
                    Best · {formatMetres(result.best)}
                  </span>
                  {result.newRecord && (
                    <span className="chip border-success bg-success-soft text-success">
                      <TrophyIcon size={13} weight="bold" aria-hidden="true" />
                      New best!
                    </span>
                  )}
                </div>

                {spotlightEntry?.spriteId != null && spotlightEntry.answerName && (
                  <div className="mt-5 flex justify-center">
                    <div className="flex size-24 items-center justify-center rounded-full border-2 border-line bg-sun shadow-hard-sm">
                      <Sprite
                        id={spotlightEntry.spriteId}
                        alt={spotlightEntry.answerName}
                        eager
                        className="h-28 w-28"
                        imgClassName="animate-pop drop-shadow-[0_8px_0_rgba(17,24,39,0.16)]"
                      />
                    </div>
                  </div>
                )}

                <ol className="mt-5 flex items-center gap-1.5" aria-label="Prompt results">
                  {result.history.map((entry, index) => (
                    <li
                      key={entry.prompt.id}
                      aria-label={`Prompt ${index + 1}: ${
                        entry.answerName ? 'answered' : 'missed'
                      }`}
                      className={`h-4 flex-1 rounded-md border-2 border-line shadow-[2px_2px_0_0_rgba(17,24,39,0.4)] ${
                        entry.answerName ? 'bg-sun' : 'bg-danger'
                      }`}
                    />
                  ))}
                </ol>
              </div>

              <div className="mt-5 border-t-2 border-line" />

              <ol className="divide-y-2 divide-dashed divide-line-soft">
                {result.history.map((entry, index) => (
                  <li key={entry.prompt.id} className="flex items-center gap-3 py-3">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-line bg-canvas">
                      {entry.spriteId != null && entry.answerName ? (
                        <Sprite
                          id={entry.spriteId}
                          alt={entry.answerName}
                          className="h-10 w-10"
                          imgClassName="drop-shadow-[0_3px_0_rgba(17,24,39,0.12)]"
                        />
                      ) : (
                        <XIcon size={16} weight="bold" className="text-ink-faint" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="pixel-label text-ink-faint">
                        {index + 1}. Name {entry.prompt.label}
                      </p>
                      <p
                        className={`mt-1 font-display text-lg font-extrabold leading-tight ${
                          entry.answerName ? 'text-ink' : 'text-ink-faint'
                        }`}
                      >
                        {entry.typedName ?? entry.answerName ?? 'No answer'}
                      </p>
                      {entry.answerName && entry.typedName && (
                        <p className="mt-0.5 text-xs font-semibold text-ink-faint">
                          Counted as “{entry.answerName}”
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span
                        className={`font-pixel text-sm font-bold ${
                          entry.answerName ? 'text-ink' : 'text-ink-faint'
                        }`}
                      >
                        {entry.answerName ? `+${formatMetres(entry.gained)}` : '+0'}
                      </span>
                      <span
                        className={`rounded-md border-2 px-1.5 py-0.5 font-pixel text-[9px] font-bold uppercase leading-none tracking-[0.08em] ${
                          entry.tier
                            ? 'border-line bg-surface-2 text-ink'
                            : 'border-line-soft bg-canvas text-ink-faint'
                        }`}
                      >
                        {entry.tier ?? 'Not a catch'}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>

              {mode === 'daily' && (
                <p className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm font-semibold text-ink-soft">
                  <LockSimpleIcon size={15} weight="bold" aria-hidden="true" />
                  Next dive unlocks in{' '}
                  <span className="chip border-line bg-surface text-ink">
                    <strong className="font-pixel text-sm leading-none">{nextDiveIn}</strong>
                  </span>
                </p>
              )}

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  className="btn justify-center py-3"
                  onClick={handleCopyResult}
                >
                  {copied ? (
                    <CheckIcon size={16} weight="bold" aria-hidden="true" />
                  ) : (
                    <CopyIcon size={16} weight="bold" aria-hidden="true" />
                  )}
                  {copied ? 'Copied!' : 'Copy result'}
                </button>
                {mode === 'practice' ? (
                  <button
                    type="button"
                    className="btn btn-sun justify-center py-3"
                    onClick={() => startDive('practice')}
                  >
                    <PlayIcon size={16} weight="fill" aria-hidden="true" />
                    Practice again
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-sun justify-center py-3"
                    onClick={handleQuit}
                  >
                    Back to start
                  </button>
                )}
              </div>
            </div>

            <div className="mt-5 flex justify-center">
              <Link
                to="/games"
                className="inline-flex items-center gap-1.5 font-pixel text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft transition-colors hover:text-ink"
              >
                <ArrowLeftIcon size={13} weight="bold" aria-hidden="true" />
                Back to surface
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
