import type { Icon } from '@phosphor-icons/react';
import {
  ChartBarIcon,
  GaugeIcon,
  GridFourIcon,
  MagnifyingGlassIcon,
  SquaresFourIcon,
  TargetIcon,
  WavesIcon,
} from '@phosphor-icons/react';

export type GameSlug =
  | 'higher-or-lower'
  | 'whos-that-pokemon'
  | 'impostor'
  | 'type-quiz'
  | 'stat-stack'
  | 'pokedoku'
  | 'poke-dive';

export interface GameMeta {
  slug: GameSlug;
  number: string;
  meta: string;
  title: string;
  description: string;
  icon: Icon;
  accent: string;
}

export const GAMES: GameMeta[] = [
  {
    slug: 'higher-or-lower',
    number: '01',
    meta: 'Endless streak',
    title: 'Higher or Lower',
    description:
      'Two Pokémon, one stat. Call it higher, equal or lower and keep the streak alive.',
    icon: TargetIcon,
    accent: 'bg-[#F5C542] text-[#221900]',
  },
  {
    slug: 'whos-that-pokemon',
    number: '02',
    meta: 'Ten rounds',
    title: 'Who’s That Pokémon?',
    description:
      'Name the Pokémon from a silhouette, base stats, a redacted Pokédex entry or a pixelated sprite.',
    icon: MagnifyingGlassIcon,
    accent: 'bg-[#5B8DEF] text-[#091630]',
  },
  {
    slug: 'impostor',
    number: '03',
    meta: 'Odd one out',
    title: 'The Impostor',
    description:
      'Four Pokémon, one rule, ten seconds. Spot the one that does not belong before the timer runs out.',
    icon: SquaresFourIcon,
    accent: 'bg-[#34D399] text-[#05271C]',
  },
  {
    slug: 'type-quiz',
    number: '04',
    meta: '60-second sprint',
    title: 'Type Quiz',
    description:
      'How effective is it? Pick the exact multiplier for single- and dual-type defenders.',
    icon: ChartBarIcon,
    accent: 'bg-[#F472B6] text-[#3A0A22]',
  },
  {
    slug: 'stat-stack',
    number: '05',
    meta: 'Order by stat',
    title: 'Stat Stack',
    description:
      'Four Pokémon, one stat. Tap them from lowest to highest value without losing all three lives.',
    icon: GaugeIcon,
    accent: 'bg-[#A78BFA] text-[#1E1245]',
  },
  {
    slug: 'pokedoku',
    number: '06',
    meta: '3×3 grid',
    title: 'Pokédoku',
    description:
      'Fill the 3×3 grid with Pokémon that fit both the row and the column. Each pick can be used only once.',
    icon: GridFourIcon,
    accent: 'bg-[#FB923C] text-[#3B1602]',
  },
  {
    slug: 'poke-dive',
    number: '07',
    meta: '7 prompts · 20s',
    title: 'Poké Dive',
    description:
      'Seven prompts, twenty seconds each. Rarer answers take your sub deeper, all the way to 7,000 m.',
    icon: WavesIcon,
    accent: 'bg-[#38BDF8] text-[#041826]',
  },
];

export const DEFAULT_GAME: GameSlug = 'higher-or-lower';

const GAME_SLUGS = new Set<string>(GAMES.map((game) => game.slug));

export function isGameSlug(value: string | undefined): value is GameSlug {
  return typeof value === 'string' && GAME_SLUGS.has(value);
}

export function gameMeta(slug: GameSlug): GameMeta {
  return GAMES.find((game) => game.slug === slug) ?? GAMES[0];
}
