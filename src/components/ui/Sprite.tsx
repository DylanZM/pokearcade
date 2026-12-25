import { useEffect, useMemo, useState } from 'react';
import { spriteCandidates } from '@/lib/pokemon';

interface SpriteProps {
  id: number;
  alt: string;
  kind?: 'artwork' | 'pixel';
  className?: string;
  imgClassName?: string;
  eager?: boolean;
}

/**
 * Loads a PokeAPI sprite through a CDN with a fallback mirror, a shimmer while
 * loading and a graceful placeholder if every source fails.
 */
export default function Sprite({
  id,
  alt,
  kind = 'artwork',
  className = '',
  imgClassName = '',
  eager = false,
}: SpriteProps) {
  const candidates = useMemo(() => spriteCandidates(id, kind), [id, kind]);
  const [sourceIndex, setSourceIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setSourceIndex(0);
    setLoaded(false);
  }, [id, kind]);

  const exhausted = sourceIndex >= candidates.length;
  const src = candidates[Math.min(sourceIndex, candidates.length - 1)];

  // If a mirror hangs, move on to the next candidate instead of waiting forever.
  useEffect(() => {
    if (loaded || exhausted) return;
    const timer = window.setTimeout(() => setSourceIndex((current) => current + 1), 5000);
    return () => window.clearTimeout(timer);
  }, [loaded, exhausted, sourceIndex, id, kind]);

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {!loaded && !exhausted && (
        <div className="skeleton absolute inset-2 rounded-2xl" aria-hidden="true" />
      )}

      {exhausted ? (
        <div
          className="flex size-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-line-soft bg-surface-2/60 p-2 text-center"
          role="img"
          aria-label={`${alt} (image unavailable)`}
        >
          <span className="font-pixel text-3xl font-bold leading-none text-ink-faint" aria-hidden="true">
            ?
          </span>
          <span className="font-pixel text-[0.6rem] uppercase tracking-wider text-ink-faint">
            No sprite
          </span>
        </div>
      ) : (
        <img
          key={src}
          ref={(node) => {
            // Cached images can finish before React attaches onLoad.
            if (node?.complete && node.naturalWidth > 0) setLoaded(true);
          }}
          src={src}
          alt={alt}
          draggable={false}
          decoding={eager ? 'sync' : 'async'}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : 'auto'}
          onLoad={() => setLoaded(true)}
          onError={() => setSourceIndex((current) => current + 1)}
          className={`h-full w-full object-contain ${
            eager ? '' : 'transition-opacity duration-150'
          } ${loaded ? 'opacity-100' : 'opacity-0'} ${imgClassName}`}
          style={kind === 'pixel' ? { imageRendering: 'pixelated' } : undefined}
        />
      )}
    </div>
  );
}
