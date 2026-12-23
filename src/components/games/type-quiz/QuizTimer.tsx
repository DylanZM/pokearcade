import { ClockIcon } from '@phosphor-icons/react';
import { useCountdown } from '@/lib/useCountdown';
import { QUIZ_DURATION_MS } from './logic';

interface QuizTimerProps {
  running: boolean;
  resetKey: number;
  onExpire: () => void;
}

/**
 * 60-second sprint clock. The countdown state lives here so only this strip
 * re-renders every frame, not the question board.
 */
export default function QuizTimer({ running, resetKey, onExpire }: QuizTimerProps) {
  const remainingMs = useCountdown({
    durationMs: QUIZ_DURATION_MS,
    running,
    resetKey,
    onExpire,
  });
  const fraction = Math.max(0, Math.min(1, remainingMs / QUIZ_DURATION_MS));
  const seconds = Math.ceil(remainingMs / 1000);
  const urgent = remainingMs <= 10_000;

  return (
    <div
      role="timer"
      aria-label={`${seconds} ${seconds === 1 ? 'second' : 'seconds'} left`}
      className={`flex items-center gap-3 border-b-2 border-line px-4 py-3 sm:px-6 ${
        urgent ? 'bg-danger-soft' : 'bg-surface'
      }`}
    >
      <ClockIcon
        size={20}
        weight="bold"
        aria-hidden="true"
        className={urgent ? 'shrink-0 text-danger' : 'shrink-0 text-ink-faint'}
      />
      <span
        className={`pixel-label hidden sm:inline ${urgent ? 'text-danger' : 'text-ink-faint'}`}
      >
        Time left
      </span>
      <div
        className="h-4 flex-1 overflow-hidden rounded-full border-2 border-line bg-surface"
        aria-hidden="true"
      >
        <div
          className={`h-full rounded-r-full ${urgent ? 'bg-danger' : 'bg-sun'}`}
          style={{ width: `${fraction * 100}%` }}
        />
      </div>
      <span
        aria-hidden="true"
        className={`w-16 shrink-0 text-right font-pixel text-2xl font-bold leading-none ${
          urgent ? 'text-danger' : 'text-ink'
        }`}
      >
        {seconds}s
      </span>
    </div>
  );
}
