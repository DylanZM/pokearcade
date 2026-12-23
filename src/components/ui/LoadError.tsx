import { ArrowClockwiseIcon, WarningCircleIcon } from '@phosphor-icons/react';

interface LoadErrorProps {
  title?: string;
  message?: string;
  onRetry: () => void;
}

export default function LoadError({
  title = 'The Pokédex didn’t load.',
  message = 'Check your connection and try again. Your records are safe.',
  onRetry,
}: LoadErrorProps) {
  return (
    <div
      role="alert"
      className="panel mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-6 py-10 text-center"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl border-2 border-line bg-danger-soft text-danger">
        <WarningCircleIcon size={30} weight="bold" aria-hidden="true" />
      </span>
      <div className="space-y-1.5">
        <h2 className="font-display text-2xl font-extrabold text-ink">{title}</h2>
        <p className="mx-auto max-w-sm text-[15px] text-ink-soft">{message}</p>
      </div>
      <button type="button" className="btn btn-primary" onClick={onRetry}>
        <ArrowClockwiseIcon size={17} weight="bold" aria-hidden="true" />
        Try again
      </button>
    </div>
  );
}
