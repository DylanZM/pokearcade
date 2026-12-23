import { TYPE_META, type PokemonType } from '@/lib/pokemon';

interface TypeBadgeProps {
  type: PokemonType;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZES = {
  sm: 'px-2 py-0.5 text-[0.62rem]',
  md: 'px-2.5 py-1 text-[0.7rem]',
  lg: 'px-3.5 py-1.5 text-[0.82rem]',
} as const;

export default function TypeBadge({ type, size = 'md', className = '' }: TypeBadgeProps) {
  const meta = TYPE_META[type];
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border-2 border-transparent font-pixel font-semibold uppercase leading-none tracking-[0.07em] ${SIZES[size]} ${className}`}
      style={{ backgroundColor: meta.color, color: meta.ink }}
    >
      {meta.label}
    </span>
  );
}
