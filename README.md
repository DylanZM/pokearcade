# PokéArcade

Seven fast, fan-made Pokémon mini-games that run entirely in the browser — built with Astro, React, Tailwind CSS v4, React Router and Bun.

> Fan-made project. Not affiliated with Nintendo, Creatures Inc. or GAME FREAK inc. Pokémon and all related assets are trademarks of their respective owners.

## Games

1. **Higher or Lower** — two Pokémon, one stat. Call it higher, lower or equal and keep the streak alive.
2. **Who’s That Pokémon?** — name the Pokémon from a silhouette, base stats, a censored Pokédex entry or a pixelated sprite.
3. **The Impostor** — four Pokémon, one rule, ten seconds. Spot the one that does not belong.
4. **Type Quiz** — 60 seconds to call the exact attacking multiplier against single- and dual-type defenders.
5. **Stat Stack** — order four Pokémon from lowest to highest for a rotating stat without losing all three lives.
6. **Pokédoku** — fill a 3×3 grid so every pick fits both its row and column clue.
7. **Poké Dive** — one run per local day. Answer seven prompts with any Pokémon that fits; typos within a letter or two are forgiven, and rarer picks take your sub deeper.

Every game draws from the same local Pokédex snapshot: **1,214 entries** — all 1,025 base species plus 189 alternate forms (97 Mega Evolutions, 34 Gigantamax forms and 58 regional forms). Records and per-game leaderboards stay in `localStorage`; there are no accounts and no servers.

## Pages

- `/` — Home: an editorial overview, the arcade pass with today’s Poké Dive status, a compact cabinet index and a pointer to the record book.
- `/games` — Games hub with a daily Poké Dive marquee and seven illustrated cabinet cards.
- `/leaderboard` — Classification table: every cabinet, your personal best and your top five runs (Pokédoku counts solved grids), stored locally.
- `/games/<slug>` — Each individual game, all sharing the same arcade interface.

The light/dark theme toggle follows `prefers-color-scheme` until you pick a side, and the choice is remembered across visits. Reduced-motion preferences are respected.

## Stack

- [Astro](https://astro.build) 7 with `@astrojs/react`
- [React](https://react.dev) 19 and [React Router](https://reactrouter.com) 7 (client-rendered SPA mounted from Astro pages)
- [Tailwind CSS](https://tailwindcss.com) v4 via `@tailwindcss/vite`
- [Phosphor Icons](https://phosphoricons.com)
- [Fontsource](https://fontsource.org) variable fonts (Baloo 2, Nunito Sans, Pixelify Sans)
- TypeScript and Bun for tooling and tests

## Getting started

```bash
bun install
bun run dev       # local dev server
bun run build     # production build to dist/
bun run preview   # preview the production build
bun run check     # astro check (TypeScript + Astro diagnostics)
bun test          # unit tests
```

## Data and sprites

`public/data/pokemon.json` and `public/data/dex-entries.json` are generated from [PokeAPI](https://pokeapi.co) and committed, so the site needs no API key or runtime requests to PokeAPI. Regenerate them with:

```bash
bun run sync:data
```

The sync script filters the alternate forms down to Mega Evolutions, Gigantamax forms and regional variants (Alolan, Galarian, Hisuian, Paldean), reuses each species’ generation and evolution family, and keeps a per-form entry in the dex data. Responses are cached in `.cache/pokeapi`. Sprites load from the PokeAPI sprites mirror on jsDelivr with a raw GitHub fallback.

## Project layout

```text
src/
  app/                 Router shell, Home, Games hub, Leaderboard, game metadata
  components/
    games/             One folder per game with logic, tests and UI
    site/              Header, footer, theme toggle, game top bar
    ui/                Shared Sprite, Tooltip, TypeBadge, LoadError
  layouts/             Astro base layout
  lib/                 Dataset types, storage/records, type chart, stats, random
  pages/               Astro entry points (`/`, `/games`, `/leaderboard`, `/games/*`)
  styles/              Tailwind theme tokens and base styles
scripts/sync-pokeapi.ts  Data sync script
```
