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

export type GameTheme = 'hl' | 'wit' | 'imp' | 'tq' | 'ss' | 'pdk' | 'dive';

export interface GameMeta {
  slug: GameSlug;
  theme: GameTheme;
  number: string;
  meta: string;
  title: string;
  description: string;
  /** One-line hook used on the Home cabinet index. */
  blurb: string;
  /** Short label used on the Games hub cards. */
  action: string;
  icon: Icon;
  accent: string;
  /** Raw accent colour for decorative CSS custom properties. */
  hex: string;
}

export const GAMES: GameMeta[] = [
  {
    slug: 'higher-or-lower',
    theme: 'hl',
    number: '01',
    meta: 'Endless streak',
    title: 'Higher or Lower',
    description:
      'Two Pokémon step onto the scale. Call higher, lower or equal on weight, height or a base stat — one slip ends the streak.',
    blurb: 'Call higher, lower or equal. One slip ends the run.',
    action: 'Enter the arena',
    icon: TargetIcon,
    accent: 'bg-[#F5C542] text-[#221900]',
    hex: '#F5C542',
  },
  {
    slug: 'whos-that-pokemon',
    theme: 'wit',
    number: '02',
    meta: '10 rounds · 3 lives',
    title: 'Who’s That Pokémon?',
    description:
      'Silhouette, stat bars, redacted field notes or extreme pixel zoom. Four clue styles, ten rounds and three lives to name them all.',
    blurb: 'Four clue styles. Ten rounds. Three lives.',
    action: 'Tune in and guess',
    icon: MagnifyingGlassIcon,
    accent: 'bg-[#5B8DEF] text-[#091630]',
    hex: '#5B8DEF',
  },
  {
    slug: 'impostor',
    theme: 'imp',
    number: '03',
    meta: '10 seconds per round',
    title: 'The Impostor',
    description:
      'Four suspects, one rule. Three belong and one breaks the pattern — name the impostor before the ten-second clock runs out.',
    blurb: 'Three follow the rule. One breaks it. Ten seconds.',
    action: 'Open the case',
    icon: SquaresFourIcon,
    accent: 'bg-[#34D399] text-[#05271C]',
    hex: '#34D399',
  },
  {
    slug: 'type-quiz',
    theme: 'tq',
    number: '04',
    meta: '60-second sprint',
    title: 'Type Quiz',
    description:
      'Sixty seconds of type math. Read the attacker, size up the defender and pick the exact multiplier — dual types multiply.',
    blurb: 'Sixty seconds of exact type math.',
    action: 'Start the sprint',
    icon: ChartBarIcon,
    accent: 'bg-[#F472B6] text-[#3A0A22]',
    hex: '#F472B6',
  },
  {
    slug: 'stat-stack',
    theme: 'ss',
    number: '05',
    meta: 'Order by stat',
    title: 'Stat Stack',
    description:
      'Four Pokémon, one hidden stat and four slots to fill. Order them from lowest to highest to keep your stack standing.',
    blurb: 'Four Pokémon, one stat, one correct order.',
    action: 'Stack the deck',
    icon: GaugeIcon,
    accent: 'bg-[#A78BFA] text-[#1E1245]',
    hex: '#A78BFA',
  },
  {
    slug: 'pokedoku',
    theme: 'pdk',
    number: '06',
    meta: '3×3 logic grid',
    title: 'Pokédoku',
    description:
      'A 3×3 logic grid where every row and column is a clue. Fill all nine squares with Pokémon that fit both without repeating a pick.',
    blurb: 'A 3×3 grid where every row and column is a clue.',
    action: 'Open the puzzle',
    icon: GridFourIcon,
    accent: 'bg-[#FB923C] text-[#3B1602]',
    hex: '#FB923C',
  },
  {
    slug: 'poke-dive',
    theme: 'dive',
    number: '07',
    meta: 'One dive a day',
    title: 'Poké Dive',
    description:
      'Seven prompts, twenty seconds each, one dive per local day. The rarer the Pokémon you name, the deeper your sub sinks toward 7,000 m.',
    blurb: 'One daily descent. Rare picks sink deeper.',
    action: 'Begin the descent',
    icon: WavesIcon,
    accent: 'bg-[#38BDF8] text-[#041826]',
    hex: '#38BDF8',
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
