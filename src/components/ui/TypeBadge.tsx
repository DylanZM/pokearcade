import { baseUrl, TYPE_META, type PokemonType } from '@/lib/pokemon';

interface TypeBadgeProps {
  type: PokemonType;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZES = {
  sm: 'px-2 py-0.5 text-[0.62rem] gap-1',
  md: 'px-2.5 py-1 text-[0.7rem] gap-1.5',
  lg: 'px-3.5 py-1.5 text-[0.82rem] gap-1.5',
} as const;

const ICON_SIZES = {
  sm: 'size-3',
  md: 'size-3.5',
  lg: 'size-4',
} as const;

export default function TypeBadge({ type, size = 'md', className = '' }: TypeBadgeProps) {
  const meta = TYPE_META[type];
  const iconUrl = `url("${baseUrl()}icons/types/${type}.svg")`;

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border-2 border-transparent font-pixel font-semibold uppercase leading-none tracking-[0.07em] ${SIZES[size]} ${className}`}
      style={{ backgroundColor: meta.color, color: meta.ink }}
    >
      <span
        aria-hidden="true"
        className={`inline-block shrink-0 ${ICON_SIZES[size]}`}
        style={{
          backgroundColor: 'currentColor',
          WebkitMaskImage: iconUrl,
          maskImage: iconUrl,
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
        }}
      />
      {meta.label}
    </span>
  );
}
