import type { ReactNode } from 'react';

interface CountdownRingProps {
  remainingMs: number;
  durationMs: number;
  urgent?: boolean;
  size?: number;
  ariaLabel: string;
  activeColor?: string;
  trackColor?: string;
  children?: ReactNode;
}

/**
 * Circular countdown. The ring drains clockwise as time runs out; the parent
 * timer component owns the rAF state and passes the remaining milliseconds.
 */
export default function CountdownRing({
  remainingMs,
  durationMs,
  urgent = false,
  size = 64,
  ariaLabel,
  activeColor = 'var(--sun)',
  trackColor = 'var(--line-soft)',
  children,
}: CountdownRingProps) {
  const fraction = Math.max(0, Math.min(1, remainingMs / durationMs));
  const stroke = Math.max(4, Math.round(size * 0.11));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - fraction);
  const center = size / 2;

  return (
    <div
      role="timer"
      aria-label={ariaLabel}
      className="relative shrink-0"
      style={{ width: size, height: size }}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90" aria-hidden="true">
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={stroke}
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={urgent ? 'var(--danger)' : activeColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span
        aria-hidden="true"
        className={`absolute inset-0 flex items-center justify-center font-pixel font-bold leading-none ${
          urgent ? 'text-danger' : 'text-ink'
        }`}
      >
        {children}
      </span>
    </div>
  );
}
