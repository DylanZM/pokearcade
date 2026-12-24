import CountdownRing from '@/components/ui/CountdownRing';
import { useCountdown } from '@/lib/useCountdown';

interface DiveTimerProps {
  durationMs: number;
  running: boolean;
  resetKey: string;
  onExpire: () => void;
}

/** Isolated circular countdown for one dive prompt. */
export default function DiveTimer({ durationMs, running, resetKey, onExpire }: DiveTimerProps) {
  const remainingMs = useCountdown({ durationMs, running, resetKey, onExpire });
  const seconds = Math.ceil(remainingMs / 1000);
  const urgent = remainingMs > 0 && remainingMs <= 5000;

  return (
    <CountdownRing
      remainingMs={remainingMs}
      durationMs={durationMs}
      urgent={urgent}
      size={64}
      activeColor="var(--info)"
      trackColor="transparent"
      ariaLabel={`${seconds} ${seconds === 1 ? 'second' : 'seconds'} left`}
    >
      <span className={`text-2xl ${urgent ? 'text-danger' : 'text-ink'}`}>{seconds}</span>
    </CountdownRing>
  );
}
