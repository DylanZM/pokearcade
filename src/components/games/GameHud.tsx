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
    <div className={`hud-stat ${className}`.trim()}>
      <span className="hud-stat__label">{label}</span>
      <span className={`hud-stat__value ${accent ? 'hud-stat__value--accent' : ''}`.trim()}>
        {children}
      </span>
    </div>
  );
}

interface GameHudProps {
  label: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}

/** Shared status header for the playing screen of every game. */
export default function GameHud({ label, children, action }: GameHudProps) {
  return (
    <div className="game-hud">
      <div className="game-hud__label">{label}</div>
      <div className="game-hud__stats" aria-label="Run stats">
        {children}
      </div>
      {action ? <div className="game-hud__action">{action}</div> : null}
    </div>
  );
}
