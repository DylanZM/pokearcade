import { useEffect, useRef, useState } from 'react';
import { spriteCandidates } from '@/lib/pokemon';
import { pixelBlocksForHints } from './logic';

interface PixelArtProps {
  spriteId: number;
  alt: string;
  hintsUsed: number;
  revealed?: boolean;
  className?: string;
}

const CANVAS_SIZE = 384;

function drawPixelated(canvas: HTMLCanvasElement, image: HTMLImageElement, blocks: number) {
  const context = canvas.getContext('2d');
  if (!context) return;

  canvas.width = CANVAS_SIZE;
  canvas.height = CANVAS_SIZE;
  context.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  context.imageSmoothingEnabled = false;

  // Crop the outer transparent margin so the Pokémon fills the frame.
  const crop = 0.1;
  const sourceWidth = image.naturalWidth || 96;
  const sourceHeight = image.naturalHeight || 96;

  const small = document.createElement('canvas');
  small.width = blocks;
  small.height = blocks;
  const smallContext = small.getContext('2d');
  if (!smallContext) return;
  smallContext.imageSmoothingEnabled = false;
  smallContext.clearRect(0, 0, blocks, blocks);
  smallContext.drawImage(
    image,
    sourceWidth * crop,
    sourceHeight * crop,
    sourceWidth * (1 - crop * 2),
    sourceHeight * (1 - crop * 2),
    0,
    0,
    blocks,
    blocks,
  );

  context.drawImage(small, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
}

/**
 * Downsamples a pixel sprite to a handful of blocks, then scales it back up
 * with nearest-neighbour rendering. Hints increase the block count.
 */
export default function PixelArt({
  spriteId,
  alt,
  hintsUsed,
  revealed = false,
  className = '',
}: PixelArtProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let cancelled = false;
    const candidates = spriteCandidates(spriteId, 'pixel');
    let index = 0;

    setStatus('loading');
    setImage(null);

    const load = () => {
      const next = new Image();
      next.crossOrigin = 'anonymous';
      next.onload = () => {
        if (cancelled) return;
        setImage(next);
        setStatus('ready');
      };
      next.onerror = () => {
        if (cancelled) return;
        index++;
        if (index < candidates.length) load();
        else setStatus('error');
      };
      next.src = candidates[index];
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [spriteId]);

  useEffect(() => {
    if (!image || !canvasRef.current) return;
    const blocks = revealed ? 96 : pixelBlocksForHints(hintsUsed);
    drawPixelated(canvasRef.current, image, blocks);
  }, [hintsUsed, image, revealed]);

  return (
    <div
      role="img"
      aria-label={alt}
      className={`relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[1.4rem] ${className}`}
    >
      {status === 'loading' && <div className="skeleton absolute inset-0 rounded-none" aria-hidden="true" />}

      {status === 'error' && (
        <div className="flex flex-col items-center gap-2 text-center" aria-hidden="true">
          <span className="font-pixel text-5xl font-bold text-ink-faint">?</span>
          <span className="pixel-label text-ink-faint">Sprite unavailable</span>
        </div>
      )}

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`h-full w-full ${status === 'ready' ? 'block' : 'hidden'}`}
        style={{ imageRendering: 'pixelated' }}
      />
    </div>
  );
}
