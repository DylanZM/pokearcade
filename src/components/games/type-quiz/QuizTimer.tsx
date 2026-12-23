import { ClockIcon } from '@phosphor-icons/react';
import CountdownRing from '@/components/ui/CountdownRing';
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
  const seconds = Math.ceil(remainingMs / 1000);
  const urgent = remainingMs > 0 && remainingMs <= 10_000;

  return (
    <div
      className={`flex items-center justify-between gap-4 border-b-2 border-line px-4 py-3 sm:px-6 ${
        urgent ? 'bg-danger-soft' : 'bg-surface'
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-line ${
            urgent ? 'bg-danger text-white' : 'bg-night text-sun'
          }`}
          aria-hidden="true"
        >
          <ClockIcon size={19} weight="bold" />
        </span>
        <div className="min-w-0">
          <p className={`pixel-label ${urgent ? 'text-danger' : 'text-ink-faint'}`}>Time left</p>
          <p
            className={`text-sm font-semibold leading-snug ${
              urgent ? 'text-danger' : 'text-ink-soft'
            }`}
          >
            {urgent
              ? 'Hurry — the ring is almost empty!'
              : 'Answer as many matchups as you can in 60 seconds.'}
          </p>
        </div>
      </div>

      <CountdownRing
        remainingMs={remainingMs}
        durationMs={QUIZ_DURATION_MS}
        urgent={urgent}
        size={72}
        ariaLabel={`${seconds} ${seconds === 1 ? 'second' : 'seconds'} left`}
      >
        <span className="text-2xl">{seconds}</span>
      </CountdownRing>
    </div>
  );
}
