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
    <div className="flex items-center justify-end px-4 pt-4 sm:px-7">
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
