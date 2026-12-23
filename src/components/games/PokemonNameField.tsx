import { useId, useRef, type RefObject } from 'react';
import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';

interface PokemonNameFieldProps {
  value: string;
  onChange: (value: string) => void;
  inputRef?: RefObject<HTMLInputElement | null>;
  label: string;
  helper: string;
  placeholder?: string;
  error?: string | null;
  disabled?: boolean;
}

/**
 * Plain text input for Pokémon names. Unlike the Who's That Pokémon
 * autocomplete, it never opens a suggestion list: answers are typed freely and
 * resolved when the form is submitted.
 */
export default function PokemonNameField({
  value,
  onChange,
  inputRef,
  label,
  helper,
  placeholder,
  error = null,
  disabled = false,
}: PokemonNameFieldProps) {
  const generatedId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const inputId = `pokemon-name-${generatedId}`;
  const helperId = `pokemon-helper-${generatedId}`;
  const errorId = `pokemon-error-${generatedId}`;
  const internalInputRef = useRef<HTMLInputElement>(null);
  const resolvedInputRef = inputRef ?? internalInputRef;

  return (
    <div>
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
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={placeholder}
          value={value}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${helperId} ${errorId}` : helperId}
          onChange={(event) => onChange(event.target.value)}
          className={`w-full rounded-2xl border-2 bg-surface py-3.5 pl-11 pr-11 font-display text-lg font-bold text-ink shadow-hard-sm outline-none transition-[border-color,box-shadow] duration-150 placeholder:font-sans placeholder:text-base placeholder:font-medium placeholder:text-ink-faint disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-65 ${
            error ? 'border-danger' : 'border-line'
          }`}
        />
        {value.length > 0 && !disabled && (
          <button
            type="button"
            aria-label="Clear answer"
            onClick={() => {
              onChange('');
              resolvedInputRef.current?.focus();
            }}
            className="absolute right-2.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-faint transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <XIcon size={16} weight="bold" aria-hidden="true" />
          </button>
        )}
      </div>

      {error && (
        <p id={errorId} role="alert" className="mt-2 text-sm font-bold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
