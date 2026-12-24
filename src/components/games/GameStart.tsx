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
    <div className="animate-fade-up dot-grid p-4 sm:p-7">
      <div className="mx-auto max-w-[760px] rounded-[1.75rem] border-2 border-line bg-surface p-6 shadow-hard sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <span
            className="flex size-14 shrink-0 items-center justify-center rounded-2xl border-2 border-line bg-sun text-sun-ink shadow-hard-sm"
            aria-hidden="true"
          >
            {icon}
          </span>
          {bestValue != null && (
            <span className="chip border-line bg-night text-sun">
              <TrophyIcon size={14} weight="bold" aria-hidden="true" />
              {bestLabel}{' '}
              <strong className="font-pixel text-sm font-bold leading-none">{bestValue}</strong>
            </span>
          )}
        </div>

        <h2 className="mt-4 font-display text-4xl font-extrabold leading-[0.98] tracking-tight text-ink sm:text-5xl">
          {title}
        </h2>
        {description && (
          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-ink-soft">{description}</p>
        )}

        {facts && facts.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2">
            {facts.map((fact, index) => (
              <li
                key={index}
                className="inline-flex items-center gap-2 rounded-2xl border-2 border-line-soft bg-surface-2/60 px-3 py-2 text-sm font-semibold leading-tight text-ink-soft"
              >
                {fact.icon}
                {fact.label}
              </li>
            ))}
          </ul>
        )}

        {children ? <div className="mt-5">{children}</div> : null}

        <div className="mt-6 border-t-2 border-dashed border-line-soft pt-5">{action}</div>
        {note ? (
          <p className="mt-3 text-center text-xs font-semibold text-ink-faint">{note}</p>
        ) : null}
      </div>
    </div>
  );
}
