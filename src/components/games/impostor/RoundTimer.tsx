import { ClockIcon } from '@phosphor-icons/react';
import CountdownRing from '@/components/ui/CountdownRing';
import { useCountdown } from '@/lib/useCountdown';

interface RoundTimerProps {
  durationMs: number;
  running: boolean;
  resetKey: number;
  onExpire: () => void;
}

/**
 * Isolated circular countdown. Keeping the rAF state in this small component
 * stops the whole game board from re-rendering every frame.
 */
export default function RoundTimer({
  durationMs,
  running,
  resetKey,
  onExpire,
}: RoundTimerProps) {
  const remainingMs = useCountdown({ durationMs, running, resetKey, onExpire });
  const seconds = Math.ceil(remainingMs / 1000);
  const urgent = remainingMs > 0 && remainingMs <= 3000;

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
          <p
            className={`pixel-label ${urgent ? 'text-danger' : 'text-ink-faint'}`}
          >
            Round timer
          </p>
          <p
            className={`text-sm font-semibold leading-snug ${
              urgent ? 'text-danger' : 'text-ink-soft'
            }`}
          >
            {urgent ? 'Hurry — the ring is almost empty!' : 'Spot the odd one out before time runs out.'}
          </p>
        </div>
      </div>

      <CountdownRing
        remainingMs={remainingMs}
        durationMs={durationMs}
        urgent={urgent}
        size={62}
        ariaLabel={`${seconds} ${seconds === 1 ? 'second' : 'seconds'} left`}
      >
        <span className="text-xl">{seconds}</span>
      </CountdownRing>
    </div>
  );
}
