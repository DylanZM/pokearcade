# PokéArcade

Seven fast, fan-made Pokémon mini-games — built with Astro, React, Tailwind CSS v4, React Router and Bun. Play instantly as a guest, or sign in to post your best runs to a global leaderboard.

> Fan-made project. Not affiliated with Nintendo, Creatures Inc. or GAME FREAK inc. Pokémon and all related assets are trademarks of their respective owners.

## Games

1. **Higher or Lower** — two Pokémon, one stat. Call it higher, lower or equal and keep the streak alive.
2. **Who’s That Pokémon?** — name the Pokémon from a silhouette, base stats, a censored Pokédex entry or a pixelated sprite.
3. **The Impostor** — four Pokémon, one rule, ten seconds. Spot the one that does not belong.
4. **Type Quiz** — 60 seconds to call the exact attacking multiplier against single- and dual-type defenders.
5. **Stat Stack** — order four Pokémon from lowest to highest for a rotating stat without losing all three lives.
6. **Pokédoku** — fill a 3×3 grid so every pick fits both its row and column clue.
7. **Poké Dive** — one run per local day. Answer seven prompts with any Pokémon that fits; typos within a letter or two are forgiven, and rarer picks take your sub deeper.

Every game draws from the same local Pokédex snapshot: **1,214 entries** — all 1,025 base species plus 189 alternate forms (97 Mega Evolutions, 34 Gigantamax forms and 58 regional forms). Every game runs client-side and works without an account. Guest records stay in `localStorage`; signing in with Google, Discord or email + password lets you keep one best score per game on the global leaderboard and sync the records saved in your browser.

## Pages

- `/` — Home: an editorial overview, the arcade pass with today’s Poké Dive status, a compact cabinet index and a pointer to the record book.
- `/games` — Games hub with a daily Poké Dive marquee and seven illustrated cabinet cards.
- `/leaderboard` — Global leaderboard: one scoreboard table with a game switcher for all seven cabinets. Shows the top 100 registered players per game, your own rank, and a prompt to sync local records when signed in. Guests can browse every table.
- `/login` — Optional sign-in with Google, Discord or email + password.
- `/account` — Your player card: display name, local records with a sync button, and your rank on each cabinet.
- `/games/<slug>` — Each individual game, all sharing the same arcade interface.

The light/dark theme toggle follows `prefers-color-scheme` until you pick a side, and the choice is remembered across visits. Reduced-motion preferences are respected.

## Stack

- [Astro](https://astro.build) 7 with `@astrojs/react`
- [React](https://react.dev) 19 and [React Router](https://reactrouter.com) 7 (client-rendered SPA mounted from Astro pages)
- [Tailwind CSS](https://tailwindcss.com) v4 via `@tailwindcss/vite`
- [Phosphor Icons](https://phosphoricons.com)
- [Fontsource](https://fontsource.org) variable fonts (Baloo 2, Nunito Sans, Pixelify Sans)
- TypeScript and Bun for tooling and tests
- [Better Auth](https://www.better-auth.com) for OAuth (Google + Discord) and email/password sessions
- [Neon Postgres](https://neon.tech) (via `pg`) for registered players and scores
- [Vercel](https://vercel.com) adapter for hosting the static site plus API routes

## Getting started

```bash
bun install
bun run dev       # local dev server
bun run build     # production build to dist/
bun run preview   # preview the production build
bun run check     # astro check (TypeScript + Astro diagnostics)
bun test          # unit tests
```

The games work out of the box with no environment variables: without a database, the leaderboard and sign-in endpoints report that accounts are not configured and everyone plays as a guest.

### Accounts and global leaderboard (optional)

1. Copy `.env.example` to `.env` and fill in:
   - `DATABASE_URL` — a Postgres connection string (Neon serverless Postgres works well with Vercel functions; use the pooled URL).
   - `BETTER_AUTH_SECRET` — generate with `openssl rand -base64 32`.
   - `BETTER_AUTH_URL` — the public origin (`http://localhost:4321` locally, your Vercel URL in production).
   - `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` and/or `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` — optional. Email + password sign-in is enabled as soon as `DATABASE_URL` and `BETTER_AUTH_SECRET` are set.
2. Create the tables (Better Auth tables + `scores`):

   ```bash
   bun run db:migrate
   ```

   The migration is idempotent and creates the schema in `db/schema.sql`.
3. Register the OAuth callback URLs for the providers you enable (skip if using only email + password):
   - Google: `{BETTER_AUTH_URL}/api/auth/callback/google`
   - Discord: `{BETTER_AUTH_URL}/api/auth/callback/discord`

> Discord sign-in is currently disabled on the site. Credentials can stay in the environment; to re-enable it, remove `'discord'` from `TEMPORARILY_DISABLED_SOCIAL_PROVIDERS` in `src/lib/server/auth.ts`.

Restart the dev server after changing `.env`.

#### How ranking works

- Only registered, signed-in accounts appear on the global leaderboard. Guests can play and view every board but are never ranked.
- Each account keeps a single best score per game (`scores` table, unique on `(user_id, game_slug)`). Submitting a lower score never replaces a higher one.
- The leaderboard shows the top 100 per game with the player's own rank in the footer. Ties are ordered by the earlier record.
- Scores are uploaded automatically when a signed-in player sets a new local best, or manually with **Sync local records** on `/account` or the leaderboard prompt. The browser keeps its `localStorage` records regardless of sign-in state.
- API routes live in `src/pages/api/` (`leaderboard`, `scores`, `profile`, `auth-providers`, `auth/[...all]`). They run as Vercel functions; all pages remain statically prerendered.

### Deploying to Vercel

1. Import the repository into Vercel; the build command is `bun run build` and the `@astrojs/vercel` adapter outputs the static pages and API functions.
2. Add the environment variables from `.env.example` in the Vercel project settings. `BETTER_AUTH_URL` must be your production URL and must match the OAuth callback URLs above.
3. Run `bun run db:migrate` once with the production `DATABASE_URL` (locally or from CI) to create the tables.

## Data and sprites

`public/data/pokemon.json` and `public/data/dex-entries.json` are generated from [PokeAPI](https://pokeapi.co) and committed, so the site needs no API key or runtime requests to PokeAPI. Regenerate them with:

```bash
bun run sync:data
```

The sync script filters the alternate forms down to Mega Evolutions, Gigantamax forms and regional variants (Alolan, Galarian, Hisuian, Paldean), reuses each species’ generation and evolution family, and keeps a per-form entry in the dex data. Responses are cached in `.cache/pokeapi`. Sprites load from the PokeAPI sprites mirror on jsDelivr with a raw GitHub fallback.

## Project layout

```text
db/schema.sql           Better Auth tables + global scores table
scripts/
  migrate.ts            Applies db/schema.sql (idempotent)
  sync-pokeapi.ts       Data sync script
src/
  app/                  Router shell, Home, Games hub, Global leaderboard, Login, Account, game metadata
  components/
    auth/               Social + email/password auth forms, score-sync bridge
    games/              One folder per game with logic, tests and UI
    site/               Header, fullscreen menu, theme toggle, game top bar
    ui/                 Shared Sprite, Tooltip, TypeBadge, LoadError
  layouts/              Astro base layout
  lib/
    server/             Better Auth config, Postgres pool, leaderboard queries
    ...                 Dataset types, storage/records, score sync, type chart, stats, random
  pages/                Astro entry points (`/`, `/games`, `/leaderboard`, `/login`, `/account`, `/games/*`)
    api/                Vercel functions: leaderboard, scores, profile, auth providers, Better Auth handler
  styles/               Tailwind theme tokens and base styles
```
