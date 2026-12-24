import type { ReactNode } from 'react';
import { TrophyIcon } from '@phosphor-icons/react';

export interface GameStartFact {
  icon: ReactNode;
  label: ReactNode;
}

interface GameStartProps {
  icon: ReactNode;
  title: string;
  description?: string;
  bestLabel?: string;
  bestValue?: ReactNode;
  facts?: GameStartFact[];
  children?: ReactNode;
  action: ReactNode;
  note?: ReactNode;
}

/** Shared intro panel shown before a run starts in every game. */
export default function GameStart({
  icon,
  title,
  description,
  bestLabel = 'Best',
  bestValue,
  facts,
  children,
  action,
  note,
}: GameStartProps) {
  return (
    <div className="animate-fade-up dot-grid px-4 py-6 sm:px-7 sm:py-10">
      <div className="mx-auto max-w-[820px]">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <div className="flex min-w-0 items-start gap-4">
            <span
              className="flex size-14 shrink-0 items-center justify-center rounded-2xl border-2 border-line bg-sun text-sun-ink shadow-hard-sm sm:size-16"
              aria-hidden="true"
            >
              {icon}
            </span>
            <div className="min-w-0 pt-0.5">
              <h2 className="font-display text-4xl font-extrabold leading-[0.98] tracking-tight text-ink sm:text-5xl">
                {title}
              </h2>
              {description && (
                <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-soft">
                  {description}
                </p>
              )}
            </div>
          </div>

          {bestValue != null && (
            <span className="chip shrink-0 border-line bg-night text-sun">
              <TrophyIcon size={14} weight="bold" aria-hidden="true" />
              {bestLabel}{' '}
              <strong className="font-pixel text-sm font-bold leading-none">{bestValue}</strong>
            </span>
          )}
        </div>

        {facts && facts.length > 0 && (
          <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-y-2 border-dashed border-line-soft py-3.5">
            {facts.map((fact, index) => (
              <li
                key={index}
                className="inline-flex items-center gap-2 text-sm font-semibold leading-tight text-ink-soft"
              >
                <span className="text-ink-faint" aria-hidden="true">
                  {fact.icon}
                </span>
                {fact.label}
              </li>
            ))}
          </ul>
        )}

        {children ? <div className="mt-5">{children}</div> : null}

        <div className="mt-7">{action}</div>
        {note ? (
          <p className="mt-3 text-center text-xs font-semibold text-ink-faint">{note}</p>
        ) : null}
      </div>
    </div>
  );
}
