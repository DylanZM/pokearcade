import { ClockIcon } from '@phosphor-icons/react';
import { useCountdown } from '@/lib/useCountdown';

interface RoundTimerProps {
  durationMs: number;
  running: boolean;
  resetKey: number;
  onExpire: () => void;
}

/**
 * Isolated countdown bar. Keeping the rAF state in this small component stops
 * the whole game board from re-rendering every frame.
 */
export default function RoundTimer({
  durationMs,
  running,
  resetKey,
  onExpire,
}: RoundTimerProps) {
  const remainingMs = useCountdown({ durationMs, running, resetKey, onExpire });
  const fraction = Math.max(0, Math.min(1, remainingMs / durationMs));
  const seconds = Math.ceil(remainingMs / 1000);
  const urgent = remainingMs > 0 && remainingMs <= 3000;

  return (
    <div
      role="timer"
      aria-label={`${seconds} ${seconds === 1 ? 'second' : 'seconds'} left`}
      className="flex items-center gap-3 border-b-2 border-line bg-surface px-4 py-3 sm:px-6"
    >
      <ClockIcon
        size={18}
        weight="bold"
        aria-hidden="true"
        className={urgent ? 'shrink-0 text-danger' : 'shrink-0 text-ink-faint'}
      />
      <span className="pixel-label hidden text-ink-faint sm:inline">Time</span>
      <div
        className="h-4 flex-1 overflow-hidden rounded-full border-2 border-line bg-canvas"
        aria-hidden="true"
      >
        <div
          className={`h-full rounded-r-full ${urgent ? 'bg-danger' : 'bg-sun'}`}
          style={{ width: `${fraction * 100}%` }}
        />
      </div>
      <span
        aria-hidden="true"
        className={`w-12 shrink-0 text-right font-pixel text-xl font-bold leading-none ${
          urgent ? 'text-danger' : 'text-ink'
        }`}
      >
        {seconds}s
      </span>
    </div>
  );
}
