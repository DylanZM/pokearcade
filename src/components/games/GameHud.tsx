import type { ReactNode } from 'react';

interface HudStatProps {
  label: string;
  children: ReactNode;
  accent?: boolean;
  className?: string;
}

/** One labelled value cell inside the in-game status header. */
export function HudStat({ label, children, accent = false, className = '' }: HudStatProps) {
  return (
    <div className={`hud-stat ${accent ? 'hud-stat--accent' : ''} ${className}`.trim()}>
      <span className="hud-stat__label">{label}</span>
      <span className="hud-stat__value">{children}</span>
    </div>
  );
}

interface GameHudProps {
  label: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  /** Optional countdown ring shown with the stats. */
  timer?: ReactNode;
  /** Stacks the stats above the board instead of beside it on large screens. */
  vertical?: boolean;
  className?: string;
}

/** Shared status header for the playing screen of every game. */
export default function GameHud({
  label,
  children,
  action,
  timer,
  vertical = false,
  className = '',
}: GameHudProps) {
  return (
    <div className={`game-hud ${vertical ? 'game-hud--vertical' : ''} ${className}`.trim()}>
      <div className="game-hud__label">{label}</div>
      <div className="game-hud__stats" aria-label="Run stats">
        {children}
      </div>
      {action ? <div className="game-hud__action">{action}</div> : null}
      {timer ? <div className="game-hud__timer">{timer}</div> : null}
    </div>
  );
}
