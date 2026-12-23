import { useCallback, useEffect, useMemo, useRef, useState, type SubmitEvent } from 'react';
import {
  ArrowClockwiseIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  FlagIcon,
  GridFourIcon,
  HeartIcon,
  PlayIcon,
  TrophyIcon,
  XCircleIcon,
  XIcon,
} from '@phosphor-icons/react';
import GameHero from '@/components/games/GameHero';
import LoadError from '@/components/ui/LoadError';
import Sprite from '@/components/ui/Sprite';
import TypeBadge from '@/components/ui/TypeBadge';
import PokemonAutocomplete from '@/components/games/whos-that-pokemon/PokemonAutocomplete';
import { matchesPokemon } from '@/components/games/whos-that-pokemon/logic';
import { STORAGE_KEYS, readBest, saveBest } from '@/lib/storage';
import { usePokedex } from '@/lib/usePokedex';
import type { Pokemon } from '@/lib/pokemon';
import {
  GRID_CELLS,
  GRID_SIZE,
  START_LIVES,
  cellIndex,
  checkAnswer,
  pickPokedokuPuzzle,
  type PokedokuCategory,
  type PokedokuPuzzle,
} from './logic';

type Phase = 'setup' | 'playing' | 'gameover';

interface LastFeedback {
  correct: boolean;
  message: string;
}

function CategoryHeader({
  category,
  active,
  axis,
}: {
  category: PokedokuCategory;
  active: boolean;
  axis: 'row' | 'column';
}) {
  return (
    <div
      className={`flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 py-2 text-center transition-[transform,box-shadow,background-color,border-color] duration-150 sm:min-h-[64px] ${
        active
          ? '-translate-y-0.5 border-brand bg-surface shadow-hard-sm'
          : 'border-line bg-surface-2/70'
      }`}
      title={`${axis === 'row' ? 'Row' : 'Column'}: ${category.label}`}
    >
      {category.type ? (
        <TypeBadge type={category.type} size="sm" />
      ) : (
        <span className="pixel-label text-[0.66rem] leading-tight text-ink">
          {category.shortLabel}
        </span>
      )}
    </div>
  );
}

function CategoryValue({
  category,
  full = false,
}: {
  category: PokedokuCategory;
  full?: boolean;
}) {
  return category.type ? (
    <TypeBadge type={category.type} size="sm" />
  ) : (
    <span
      className={`pixel-label leading-tight text-ink ${
        full ? 'text-[0.68rem]' : 'text-[0.66rem]'
      }`}
    >
      {full ? category.label : category.shortLabel}
    </span>
  );
}

function LivesMeter({ lives, className = '' }: { lives: number; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 ${className}`}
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
  );
}

function PokedokuSkeleton() {
  return (
    <div className="panel overflow-hidden" aria-busy="true" aria-label="Loading Pokédoku">
      <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4">
        <div className="skeleton h-8 w-44" />
        <div className="skeleton h-8 w-24" />
      </div>
      <div className="grid gap-4 p-5 sm:p-7">
        <div className="skeleton h-10 w-56" />
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 16 }, (_, index) => (
            <div key={index} className="skeleton h-24 w-full rounded-2xl" />
          ))}
        </div>
      </div>
      <span className="sr-only">Loading the Pokédex…</span>
    </div>
  );
}

export default function Pokedoku() {
  const { state, retry } = usePokedex();
  const pool = state.status === 'ready' ? state.data.pokemon : null;

  const [phase, setPhase] = useState<Phase>('setup');
  const [puzzle, setPuzzle] = useState<PokedokuPuzzle | null>(null);
  const [filled, setFilled] = useState<Record<number, Pokemon>>({});
  const [selectedCell, setSelectedCell] = useState<number | null>(0);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lives, setLives] = useState(START_LIVES);
  const [solvedCount, setSolvedCount] = useState(0);
  const [feedback, setFeedback] = useState<LastFeedback | null>(null);
  const [result, setResult] = useState<{ won: boolean; cellsFilled: number; solved: number } | null>(
    null,
  );
  const [modalOpen, setModalOpen] = useState(false);

  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const answerInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.status === 'ready' && phase === 'setup') {
      setSolvedCount(readBest(STORAGE_KEYS.pokedoku));
    }
  }, [phase, state.status]);

  useEffect(() => {
    if (phase === 'gameover') {
      resultHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  const usedIds = useMemo(
    () => new Set(Object.values(filled).map((pokemon) => pokemon.id)),
    [filled],
  );

  const startNewPuzzle = useCallback(() => {
    if (!pool) return;
    try {
      const next = pickPokedokuPuzzle(pool);
      setPuzzle(next);
      setFilled({});
      setSelectedCell(null);
      setModalOpen(false);
      setQuery('');
      setSelectedId(null);
      setError(null);
      setFeedback(null);
      setResult(null);
      setLives(START_LIVES);
      setPhase('playing');
    } catch {
      setError('Could not build a grid. Reload the page and try again.');
    }
  }, [pool]);

  const finishGame = useCallback((won: boolean, cellsFilled: number) => {
    const key = STORAGE_KEYS.pokedoku;
    let solved = readBest(key);
    if (won) {
      solved = readBest(key) + 1;
      saveBest(key, solved, { trackHistory: false });
    }
    setSolvedCount(solved);
    setResult({ won, cellsFilled, solved });
    setModalOpen(false);
    setFeedback(null);
    setError(null);
    setPhase('gameover');
  }, []);

  const handleQuit = useCallback(() => {
    setPuzzle(null);
    setFilled({});
    setSelectedCell(null);
    setModalOpen(false);
    setQuery('');
    setSelectedId(null);
    setError(null);
    setFeedback(null);
    setResult(null);
    setLives(START_LIVES);
    setPhase('setup');
  }, []);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (phase !== 'playing' || !puzzle || !pool || selectedCell === null) return;

    const row = Math.floor(selectedCell / GRID_SIZE);
    const col = selectedCell % GRID_SIZE;

    let answer: Pokemon | null = null;
    if (selectedId !== null) {
      answer = pool.find((pokemon) => pokemon.id === selectedId) ?? null;
    }
    if (!answer && query.trim().length > 0) {
      answer = pool.find((pokemon) => matchesPokemon(pokemon, query)) ?? null;
    }
    if (!answer) {
      setError(
        query.trim().length === 0
          ? 'Type a Pokémon name first.'
          : 'Pick a Pokémon from the suggestions.',
      );
      return;
    }

    const check = checkAnswer(puzzle, answer, row, col, usedIds);
    if (!check.ok) {
      const nextLives = lives - 1;
      const message = check.reason ?? 'That Pokémon does not fit this cell.';
      setLives(Math.max(0, nextLives));
      if (nextLives <= 0) {
        finishGame(false, Object.keys(filled).length);
        return;
      }
      setError(message);
      setFeedback({ correct: false, message });
      return;
    }

    const nextFilled = { ...filled, [selectedCell]: answer };
    setFilled(nextFilled);
    setQuery('');
    setSelectedId(null);
    setError(null);
    setFeedback({ correct: true, message: `${answer.name} locked in!` });

    const nextCount = Object.keys(nextFilled).length;
    if (nextCount >= GRID_CELLS) {
      finishGame(true, nextCount);
      return;
    }

    setModalOpen(false);
    setSelectedCell(null);
  };

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setSelectedCell(null);
    setQuery('');
    setSelectedId(null);
    setError(null);
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const focusTimer = window.setTimeout(() => answerInputRef.current?.focus(), 30);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen, closeModal]);

  const activeRow = selectedCell !== null ? Math.floor(selectedCell / GRID_SIZE) : null;
  const activeCol = selectedCell !== null ? selectedCell % GRID_SIZE : null;
  const activeRowCategory = puzzle && activeRow !== null ? puzzle.rows[activeRow] : null;
  const activeColCategory = puzzle && activeCol !== null ? puzzle.cols[activeCol] : null;
  const filledCount = Object.keys(filled).length;

  return (
    <section
      aria-labelledby="pokedoku-title"
      className="game-screen game-theme-pdk mx-auto w-full max-w-[1120px] px-5 pb-16 pt-8 sm:px-8 sm:pt-10"
    >
      <GameHero
        slug="pokedoku"
        number="06"
        kicker="3×3 logic grid · 3 lives"
        title="Pokédoku"
        titleId="pokedoku-title"
        description="Every row and every column carries a clue. Fill all nine squares with Pokémon that fit both — without repeating a pick."
      />

      {state.status === 'loading' && <PokedokuSkeleton />}

      {state.status === 'error' && (
        <LoadError
          title="The Pokédex didn’t load."
          message="Pokédoku needs the National Dex data to build its grid. Check your connection and try again."
          onRetry={retry}
        />
      )}

      {state.status === 'ready' && phase === 'setup' && (
        <div className="panel animate-fade-up overflow-hidden">
          <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4 sm:px-7">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl border-2 border-line bg-night text-sun">
                <GridFourIcon size={19} weight="bold" aria-hidden="true" />
              </span>
              <h2 className="font-display text-xl font-extrabold text-ink sm:text-2xl">
                Nine squares, six clues
              </h2>
            </div>
            <span className="chip border-line bg-surface text-ink">
              <TrophyIcon size={14} weight="bold" aria-hidden="true" />
              Grids solved {solvedCount}
            </span>
          </div>

          <div className="p-5 sm:p-7">
            <p className="max-w-2xl text-[15px] leading-relaxed text-ink-soft">
              Every row and every column has a category. A square accepts a Pokémon that matches
              both clues where they cross. You have three lives, and each Pokémon can go on the
              board only once.
            </p>

            <ol className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                {
                  icon: GridFourIcon,
                  title: 'Read the clues',
                  body: 'Types, generations, sizes, stats, evolution families, Mega Evolutions, Gigantamax and regional forms can all appear.',
                },
                {
                  icon: ArrowRightIcon,
                  title: 'Pick a square',
                  body: 'Tap a cell, type a name and lock it in. A correct answer stays on the board.',
                },
                {
                  icon: HeartIcon,
                  title: 'Watch your lives',
                  body: 'A wrong answer costs one life. Fill all nine squares to solve the grid.',
                },
              ].map((rule, index) => {
                const RuleIcon = rule.icon;
                return (
                  <li
                    key={rule.title}
                    className="rounded-2xl border-2 border-line-soft bg-surface-2/60 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="flex size-9 items-center justify-center rounded-xl border-2 border-line bg-night text-sun"
                        aria-hidden="true"
                      >
                        <RuleIcon size={18} weight="bold" />
                      </span>
                      <span
                        className="font-pixel text-2xl font-bold leading-none text-line-soft"
                        aria-hidden="true"
                      >
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <p className="mt-3 font-display text-lg font-bold leading-tight text-ink">
                      {rule.title}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{rule.body}</p>
                  </li>
                );
              })}
            </ol>

            <div className="mt-5 flex flex-col gap-4 rounded-2xl border-2 border-line bg-surface-2/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-lg font-bold leading-tight text-ink">
                    Ready to fill the grid?
                  </p>
                  <span className="chip border-line bg-surface text-ink-soft">3 lives</span>
                  <span className="chip border-line bg-surface text-ink-soft">No repeats</span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                  Each new puzzle picks fresh row and column clues. Type a name and choose the
                  match from the list.
                </p>
              </div>
              <button type="button" className="btn btn-primary shrink-0" onClick={startNewPuzzle}>
                <PlayIcon size={18} weight="fill" aria-hidden="true" />
                Start puzzle
              </button>
            </div>
          </div>
        </div>
      )}

      {state.status === 'ready' && phase === 'playing' && puzzle && (
        <div className="panel animate-fade-up overflow-hidden">
          <div className="arena-bg flex flex-wrap items-center justify-between gap-3 border-b-2 border-line px-4 py-3.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-2" aria-label="Puzzle status">
              <span
                className="chip border-line bg-surface text-ink"
                aria-label={`${lives} of ${START_LIVES} lives left`}
              >
                <LivesMeter lives={lives} />
                <span className="ml-0.5">{lives} left</span>
              </span>
              <span className="chip border-line bg-surface text-ink">
                <TrophyIcon size={14} weight="bold" aria-hidden="true" />
                Solved <strong className="font-pixel text-sm leading-none">{solvedCount}</strong>
              </span>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm px-2.5 text-ink-soft hover:text-ink"
              onClick={handleQuit}
            >
              <FlagIcon size={15} weight="bold" aria-hidden="true" />
              End puzzle
            </button>
          </div>

          <div className="flex items-center gap-3 border-b-2 border-line-soft bg-surface px-4 py-2.5 sm:px-6">
            <span className="pixel-label shrink-0 text-ink-faint">Grid progress</span>
            <div
              className="h-2.5 flex-1 overflow-hidden rounded-full border-2 border-line bg-canvas"
              role="progressbar"
              aria-label="Grid progress"
              aria-valuemin={0}
              aria-valuemax={GRID_CELLS}
              aria-valuenow={filledCount}
            >
              <div
                className="h-full rounded-r-full bg-[var(--game-accent)] transition-[width] duration-300"
                style={{ width: `${(filledCount / GRID_CELLS) * 100}%` }}
              />
            </div>
            <span className="font-pixel text-sm font-bold leading-none text-ink">
              {filledCount}/{GRID_CELLS}
            </span>
          </div>

          <div className="dot-grid p-4 sm:p-7">
            <div className="overflow-x-auto pb-2">
              <div className="mx-auto grid min-w-[300px] max-w-[800px] grid-cols-[minmax(68px,auto)_repeat(3,minmax(0,1fr))] gap-2 sm:grid-cols-[minmax(80px,auto)_repeat(3,minmax(0,1fr))] sm:gap-2.5">
                <div
                  className="flex min-h-[52px] items-center justify-center rounded-2xl border-2 border-dashed border-line-soft bg-surface-2/40 sm:min-h-[64px]"
                  aria-hidden="true"
                >
                  <span className="pixel-label text-[0.62rem] text-ink-faint">3×3</span>
                </div>
                {puzzle.cols.map((category, col) => (
                  <CategoryHeader
                    key={category.id}
                    category={category}
                    active={activeCol === col}
                    axis="column"
                  />
                ))}

                {puzzle.rows.map((rowCategory, row) => (
                  <div key={rowCategory.id} className="contents">
                    <CategoryHeader
                      category={rowCategory}
                      active={activeRow === row}
                      axis="row"
                    />
                    {puzzle.cols.map((_, col) => {
                      const index = cellIndex(row, col);
                      const answer = filled[index];
                      const isSelected = modalOpen && selectedCell === index && answer === undefined;
                      const isHighlighted =
                        modalOpen &&
                        answer === undefined &&
                        (activeRow === row || activeCol === col);
                      return (
                        <button
                          key={index}
                          type="button"
                          disabled={answer !== undefined}
                          onClick={() => {
                            setSelectedCell(index);
                            setModalOpen(true);
                            setError(null);
                            setFeedback(null);
                            setQuery('');
                            setSelectedId(null);
                          }}
                          aria-label={`Cell row ${row + 1}, column ${col + 1}: ${rowCategory.label} and ${puzzle.cols[col].label}${
                            answer ? `, filled with ${answer.name}` : ', empty'
                          }`}
                          aria-pressed={isSelected}
                          className={`relative flex min-h-[96px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 p-2 transition-[transform,box-shadow,background-color,border-color] duration-150 sm:min-h-[128px] ${
                            answer
                              ? 'border-success bg-success-soft'
                              : isSelected
                                ? '-translate-y-0.5 border-brand bg-surface shadow-hard'
                                : isHighlighted
                                  ? 'border-dashed border-brand/60 bg-sun/15 hover:-translate-y-0.5 hover:border-brand hover:bg-surface hover:shadow-hard-sm'
                                  : 'border-dashed border-line-soft bg-surface/75 hover:-translate-y-0.5 hover:border-brand hover:bg-surface hover:shadow-hard-sm'
                          } disabled:cursor-default`}
                        >
                          {answer ? (
                            <>
                              <span
                                className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-full border-2 border-success bg-surface text-success"
                                aria-hidden="true"
                              >
                                <CheckCircleIcon size={15} weight="fill" />
                              </span>
                              <Sprite
                                id={answer.spriteId}
                                alt={answer.name}
                                className="h-12 w-12 sm:h-16 sm:w-16"
                              />
                              <span className="max-w-full break-words px-1 text-center font-display text-[13px] font-extrabold leading-tight text-ink sm:text-sm">
                                {answer.name}
                              </span>
                            </>
                          ) : (
                            <>
                              <span
                                className={`flex size-10 items-center justify-center rounded-full border-2 border-dashed ${
                                  isSelected || isHighlighted
                                    ? 'border-brand/60 font-pixel text-3xl font-bold leading-none text-brand-strong'
                                    : 'border-line-soft font-pixel text-3xl font-bold leading-none text-line-soft'
                                }`}
                                aria-hidden="true"
                              >
                                ?
                              </span>
                              <span className="pixel-label text-[0.6rem] text-ink-faint">
                                {isSelected ? 'Selected' : 'Tap'}
                              </span>
                            </>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            <div className="mx-auto mt-5 max-w-[800px]">
              <p className="rounded-2xl border-2 border-dashed border-line-soft bg-surface/80 px-4 py-3 text-center text-sm font-semibold text-ink-soft">
                Tap any empty square to open the answer box. A filled square turns green and stays
                on the board for the rest of the grid.
              </p>

              <div className="mt-3 min-h-[2.5rem]" aria-live="polite">
                {feedback && (
                  <div
                    className={`flex items-start gap-3 rounded-2xl border-2 px-4 py-2.5 ${
                      feedback.correct
                        ? 'border-success bg-success-soft'
                        : 'border-danger bg-danger-soft'
                    }`}
                  >
                    {feedback.correct ? (
                      <CheckCircleIcon
                        size={20}
                        weight="fill"
                        className="mt-0.5 shrink-0 text-success"
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircleIcon
                        size={20}
                        weight="fill"
                        className="mt-0.5 shrink-0 text-danger"
                        aria-hidden="true"
                      />
                    )}
                    <p
                      className={`text-sm font-bold leading-snug ${
                        feedback.correct ? 'text-success' : 'text-danger'
                      }`}
                    >
                      {feedback.message}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {state.status === 'ready' &&
        phase === 'playing' &&
        modalOpen &&
        selectedCell !== null &&
        activeRowCategory &&
        activeColCategory && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-night/65 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeModal();
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="pokedoku-modal-title"
              className="panel animate-pop w-full max-w-lg overflow-hidden"
            >
              <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4">
                <div>
                  <span className="pixel-label text-ink-faint">Pokédoku</span>
                  <h2 id="pokedoku-modal-title" className="font-pixel text-xl font-bold text-ink">
                    Name a Pokémon
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close answer box"
                  className="inline-flex size-10 items-center justify-center rounded-xl border-2 border-line bg-surface text-ink shadow-hard-sm transition-[transform,box-shadow,background-color] duration-150 hover:-translate-y-0.5 hover:bg-surface-2 hover:shadow-hard-sm active:translate-y-0 active:shadow-none"
                >
                  <XIcon size={18} weight="bold" aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleSubmit} noValidate className="grid gap-4 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="pixel-label text-ink-faint">Match both clues</span>
                  <span className="chip border-line bg-canvas text-ink">
                    <LivesMeter lives={lives} />
                    {lives} left
                  </span>
                </div>

                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-2">
                  <div className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-line bg-canvas px-2 py-3 text-center">
                    <span className="pixel-label text-[0.6rem] text-ink-faint">Row clue</span>
                    <CategoryValue category={activeRowCategory} full />
                  </div>
                  <span
                    className="self-center font-pixel text-xl font-bold text-ink-faint"
                    aria-hidden="true"
                  >
                    ×
                  </span>
                  <div className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-line bg-canvas px-2 py-3 text-center">
                    <span className="pixel-label text-[0.6rem] text-ink-faint">Column clue</span>
                    <CategoryValue category={activeColCategory} full />
                  </div>
                </div>

                <PokemonAutocomplete
                  pool={pool ?? []}
                  query={query}
                  onQueryChange={(value) => {
                    setQuery(value);
                    if (error) setError(null);
                  }}
                  selectedId={selectedId}
                  onSelect={(pokemon) => {
                    setSelectedId(pokemon?.id ?? null);
                    if (pokemon) setError(null);
                  }}
                  error={error}
                  inputRef={answerInputRef}
                  label="Your pick for this cell"
                  helper="Type a name and pick it from the list. Each Pokémon can be used once."
                  placeholder="e.g. Charizard"
                />

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button type="button" onClick={closeModal} className="btn bg-surface">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Lock in
                    <ArrowRightIcon size={17} weight="bold" aria-hidden="true" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      {state.status === 'ready' && phase === 'gameover' && puzzle && result && (
        <div className="panel animate-fade-up overflow-hidden">
          <div className="arena-bg flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4 sm:px-7">
            <span className="chip border-line bg-night text-sun">
              {result.won ? 'Grid complete' : 'Out of lives'}
            </span>
            <span className="pixel-label text-ink-faint">Pokédoku</span>
          </div>

          <div className="px-5 py-8 text-center sm:px-8 sm:py-10">
            <h2
              ref={resultHeadingRef}
              tabIndex={-1}
              className="font-display text-4xl font-extrabold leading-none tracking-tight text-ink outline-none sm:text-5xl"
            >
              {result.won ? 'Puzzle solved!' : 'The grid survives this time.'}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[15px] text-ink-soft">
              {result.won
                ? 'All nine squares filled. A fresh grid is ready when you are.'
                : 'Here is one valid way to fill the board. Try again with a new set of clues.'}
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <div className="min-w-[9.5rem] rounded-2xl border-2 border-line bg-canvas px-6 py-4">
                <span className="pixel-label text-ink-faint">Cells filled</span>
                <span className="mt-1 block font-pixel text-5xl font-bold leading-none text-ink">
                  {result.cellsFilled}/{GRID_CELLS}
                </span>
              </div>
              <div className="min-w-[9.5rem] rounded-2xl border-2 border-line bg-sun px-6 py-4 text-sun-ink">
                <span className="pixel-label">Grids solved</span>
                <span className="mt-1 block font-pixel text-5xl font-bold leading-none">
                  {result.solved}
                </span>
              </div>
            </div>

            <div className="mx-auto mt-6 max-w-[680px] rounded-2xl border-2 border-line-soft bg-surface-2/70 p-4 text-left sm:p-5">
              <span className="pixel-label text-ink-faint">One valid grid</span>
              <div className="mt-3 overflow-x-auto">
                <div className="grid min-w-[300px] grid-cols-[minmax(60px,auto)_repeat(3,minmax(0,1fr))] gap-1.5 text-center sm:min-w-[340px] sm:grid-cols-[minmax(68px,auto)_repeat(3,minmax(0,1fr))]">
                  <div aria-hidden="true" />
                  {puzzle.cols.map((category) => (
                    <div
                      key={category.id}
                      className="flex items-center justify-center rounded-lg border-2 border-line bg-surface px-1.5 py-1"
                    >
                      <CategoryValue category={category} />
                    </div>
                  ))}
                  {puzzle.rows.map((rowCategory, row) => (
                    <div key={rowCategory.id} className="contents">
                      <div className="flex items-center justify-center rounded-lg border-2 border-line bg-surface px-1.5 py-1">
                        <CategoryValue category={rowCategory} />
                      </div>
                      {puzzle.cols.map((_, col) => {
                        const answer = puzzle.solution[row][col];
                        return (
                          <div
                            key={col}
                            className="flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-line-soft bg-surface px-1.5 py-2"
                          >
                            <Sprite
                              id={answer.spriteId}
                              alt=""
                              className="h-9 w-9"
                            />
                            <span className="font-display text-xs font-bold leading-tight text-ink sm:text-sm">
                              {answer.name}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-col-reverse justify-center gap-3 sm:flex-row">
              <button type="button" className="btn btn-primary" onClick={startNewPuzzle}>
                <ArrowClockwiseIcon size={18} weight="bold" aria-hidden="true" />
                New puzzle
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
