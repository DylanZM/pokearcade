import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import Sprite from '@/components/ui/Sprite';
import { versionedNumber, type Pokemon } from '@/lib/pokemon';
import { matchesPokemon, searchPokemon } from './logic';

interface PokemonAutocompleteProps {
  pool: readonly Pokemon[];
  query: string;
  onQueryChange: (value: string) => void;
  selectedId: number | null;
  onSelect: (pokemon: Pokemon | null) => void;
  disabled?: boolean;
  error?: string | null;
  inputRef?: RefObject<HTMLInputElement | null>;
  label?: string;
  helper?: string;
  placeholder?: string;
  showSprites?: boolean;
  onEnterWithoutSelection?: () => void;
}

/**
 * Accessible combobox for Pokémon names. Suggestions never show sprites so the
 * list cannot accidentally reveal the answer.
 */
export default function PokemonAutocomplete({
  pool,
  query,
  onQueryChange,
  selectedId,
  onSelect,
  disabled = false,
  error = null,
  inputRef,
  label = 'Your answer',
  helper = 'Type a name, then pick it from the list. Accents are optional.',
  placeholder = 'Start typing, e.g. Pikachu',
  showSprites = true,
  onEnterWithoutSelection,
}: PokemonAutocompleteProps) {
  const generatedId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const inputId = `pokemon-answer-${generatedId}`;
  const listboxId = `pokemon-list-${generatedId}`;
  const helperId = `pokemon-helper-${generatedId}`;
  const errorId = `pokemon-error-${generatedId}`;

  const wrapperRef = useRef<HTMLDivElement>(null);
  const internalInputRef = useRef<HTMLInputElement>(null);
  const resolvedInputRef = inputRef ?? internalInputRef;

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const matches = useMemo(() => searchPokemon(pool, query, 8), [pool, query]);
  const hasQuery = query.trim().length > 0;
  const listVisible = open && hasQuery && matches.length > 0 && !disabled;
  const noResultsVisible = open && hasQuery && matches.length === 0 && !disabled;
  const highlightedIndex = matches.length > 0 ? Math.min(activeIndex, matches.length - 1) : -1;

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  const choose = (pokemon: Pokemon) => {
    onQueryChange(pokemon.name);
    onSelect(pokemon);
    setOpen(false);
    setActiveIndex(0);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) =>
        matches.length === 0 ? -1 : (Math.min(current, matches.length - 1) + 1) % matches.length,
      );
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) =>
        matches.length === 0
          ? -1
          : (Math.min(current < 0 ? 0 : current, matches.length - 1) - 1 + matches.length) %
            matches.length,
      );
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      return;
    }

    if (event.key === 'Enter' && listVisible && highlightedIndex >= 0) {
      const highlighted = matches[highlightedIndex];
      if (highlighted) {
        // If the typed text is already a complete name, let Enter submit the form.
        if (matchesPokemon(highlighted, query)) {
          setOpen(false);
          return;
        }
        event.preventDefault();
        choose(highlighted);
      }
      return;
    }

    if (event.key === 'Enter' && onEnterWithoutSelection) {
      event.preventDefault();
      onEnterWithoutSelection();
    }
  };

  const activeId =
    listVisible && highlightedIndex >= 0 ? `${listboxId}-option-${matches[highlightedIndex].id}` : undefined;

  return (
    <div ref={wrapperRef} className="relative">
      <label htmlFor={inputId} className="block font-display text-lg font-extrabold text-ink">
        {label}
      </label>
      <p id={helperId} className="mt-0.5 text-sm leading-snug text-ink-soft">
        {helper}
      </p>

      <div className="relative mt-2.5">
        <MagnifyingGlassIcon
          size={20}
          weight="bold"
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
        />
        <input
          ref={resolvedInputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={listVisible}
          aria-controls={listVisible ? listboxId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${helperId} ${errorId}` : helperId}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={placeholder}
          value={query}
          disabled={disabled}
          onChange={(event) => {
            const value = event.target.value;
            onQueryChange(value);
            onSelect(null);
            // Hide the menu once the typed text is already a complete name so it
            // never covers the submit button.
            const topMatch = searchPokemon(pool, value, 1)[0];
            const isCompleteName = topMatch ? matchesPokemon(topMatch, value) : false;
            setOpen(!isCompleteName);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (hasQuery) setOpen(true);
          }}
          className={`w-full rounded-2xl border-2 bg-surface py-3.5 pl-11 pr-11 font-display text-lg font-bold text-ink shadow-hard-sm outline-none transition-[border-color,box-shadow] duration-150 placeholder:font-sans placeholder:text-base placeholder:font-medium placeholder:text-ink-faint disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-65 ${
            error ? 'border-danger' : 'border-line'
          }`}
        />
        {query.length > 0 && !disabled && (
          <button
            type="button"
            aria-label="Clear answer"
            onClick={() => {
              onQueryChange('');
              onSelect(null);
              setOpen(false);
              setActiveIndex(0);
              resolvedInputRef.current?.focus();
            }}
            className="absolute right-2.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-faint transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <XIcon size={16} weight="bold" aria-hidden="true" />
          </button>
        )}

        {listVisible && (
          <ul
            id={listboxId}
            role="listbox"
            aria-label="Pokémon suggestions"
            className="absolute left-0 right-0 top-[calc(100%+0.55rem)] z-30 max-h-[17rem] overflow-y-auto rounded-2xl border-2 border-line bg-surface p-1.5 shadow-hard"
          >
            {matches.map((pokemon, index) => {
              const isActive = index === highlightedIndex;
              return (
                <li
                  key={pokemon.id}
                  id={`${listboxId}-option-${pokemon.id}`}
                  role="option"
                  aria-selected={isActive}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(pokemon)}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 transition-colors ${
                    isActive ? 'bg-sun text-sun-ink' : 'text-ink hover:bg-surface-2'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {showSprites && (
                      <Sprite
                        id={pokemon.spriteId}
                        alt=""
                        eager
                        className="size-9 shrink-0"
                      />
                    )}
                    <span className="truncate font-display text-[17px] font-bold leading-tight">
                      {pokemon.name}
                    </span>
                  </span>
                  <span
                    className={`pixel-label shrink-0 text-[0.62rem] ${
                      isActive ? 'text-sun-ink/70' : 'text-ink-faint'
                    }`}
                  >
                    {versionedNumber(pokemon.id)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        {noResultsVisible && (
          <div
            role="status"
            className="absolute left-0 right-0 top-[calc(100%+0.55rem)] z-30 rounded-2xl border-2 border-line bg-surface px-4 py-3 text-sm font-semibold text-ink-soft shadow-hard"
          >
            No Pokémon matches “{query.trim()}”. Check the spelling or try a dex number.
          </div>
        )}
      </div>

      {error && (
        <p id={errorId} role="alert" className="mt-2 text-sm font-bold text-danger">
          {error}
        </p>
      )}

      {selectedId !== null && (
        <p className="sr-only" aria-live="polite">
          {query} selected. Press Enter or the check answer button to submit.
        </p>
      )}
    </div>
  );
}
