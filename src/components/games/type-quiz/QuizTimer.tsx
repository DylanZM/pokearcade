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
    <CountdownRing
      remainingMs={remainingMs}
      durationMs={QUIZ_DURATION_MS}
      urgent={urgent}
      size={72}
      ariaLabel={`${seconds} ${seconds === 1 ? 'second' : 'seconds'} left`}
    >
      <span className="text-2xl">{seconds}</span>
    </CountdownRing>
  );
}
