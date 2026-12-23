import type { Pokemon } from '@/lib/pokemon';

/** Case-, accent- and punctuation-insensitive key used by search and answer checks. */
export function normalizeName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/[.:\-–]/g, ' ')
    .replace(/[^a-z0-9♀♂\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function alternateKeys(base: string): string[] {
  const variants = new Set<string>([base]);
  if (base.includes('♀')) {
    variants.add(base.replace(/♀/g, ' f'));
    variants.add(base.replace(/♀/g, 'f'));
  }
  if (base.includes('♂')) {
    variants.add(base.replace(/♂/g, ' m'));
    variants.add(base.replace(/♂/g, 'm'));
  }
  return [...variants];
}

/** Every accepted spelling for a Pokémon: display name, slug and gender aliases. */
export function nameKeys(pokemon: Pokemon): string[] {
  const keys = new Set<string>();
  for (const value of [pokemon.name, pokemon.slug]) {
    const base = normalizeName(value);
    if (base) for (const variant of alternateKeys(base)) keys.add(variant);
  }
  return [...keys];
}

/**
 * Space-free key used for forgiving answer lookup, so "Mr. Mime", "mrmime"
 * and "MR MIME" all resolve to the same Pokémon.
 */
export function compactName(value: string): string {
  return normalizeName(value)
    .replace(/♀/g, 'f')
    .replace(/♂/g, 'm')
    .replace(/[^a-z0-9]/g, '');
}

export function matchesPokemon(target: Pokemon, query: string): boolean {
  const normalized = normalizeName(query);
  if (!normalized) return false;
  return nameKeys(target).includes(normalized);
}

/** Ranked autocomplete: exact name, prefix, word prefix, substring, then dex number. */
export function searchPokemon(
  pool: readonly Pokemon[],
  query: string,
  limit = 8,
): Pokemon[] {
  const normalized = normalizeName(query);
  const raw = query.trim();
  if (!normalized && !raw) return [];

  const numeric = raw.replace(/^#/, '');
  const isNumeric = /^\d+$/.test(numeric);
  const numericValue = isNumeric ? numeric.replace(/^0+(?=\d)/, '') : '';
  const paddedNumeric = isNumeric ? numeric.padStart(4, '0') : '';

  const ranked: Array<{ pokemon: Pokemon; score: number }> = [];

  for (const pokemon of pool) {
    let score = Number.POSITIVE_INFINITY;

    if (normalized) {
      for (const key of nameKeys(pokemon)) {
        if (key === normalized) score = Math.min(score, 0);
        else if (key.startsWith(normalized)) score = Math.min(score, 1);
        else if (key.split(' ').some((word) => word.startsWith(normalized))) score = Math.min(score, 2);
        else if (key.includes(normalized)) score = Math.min(score, 3);
      }
    }

    if (isNumeric) {
      // Forms share their species' National Dex number; the base species wins
      // ties, and forms still appear when the number matches their dexNo.
      const isBase = pokemon.id === pokemon.dexNo;
      const id = String(pokemon.dexNo);
      const paddedId = id.padStart(4, '0');
      if (id === numericValue) score = Math.min(score, isBase ? 0 : 1);
      else if (id.startsWith(numericValue)) score = Math.min(score, isBase ? 1 : 2);
      else if (paddedId.startsWith(paddedNumeric)) score = Math.min(score, isBase ? 1 : 2);
    }

    if (Number.isFinite(score)) ranked.push({ pokemon, score });
  }

  ranked.sort(
    (a, b) => a.score - b.score || a.pokemon.dexNo - b.pokemon.dexNo || a.pokemon.id - b.pokemon.id,
  );
  return ranked.slice(0, limit).map((entry) => entry.pokemon);
}

/** Accepts an exact name/slug (any capitalisation or accents) or a selected id. */
export function resolveAnswer(
  pool: readonly Pokemon[],
  query: string,
  selectedId: number | null = null,
): Pokemon | null {
  if (selectedId !== null) {
    const selected = pool.find((pokemon) => pokemon.id === selectedId);
    if (selected) return selected;
  }
  return pool.find((pokemon) => matchesPokemon(pokemon, query)) ?? null;
}

/** Typo budget: two edits for long names, one for medium names, none for short ones. */
export function allowedTypos(compactLength: number): number {
  if (compactLength >= 9) return 2;
  if (compactLength >= 5) return 1;
  return 0;
}

/**
 * Optimal string alignment distance: Levenshtein edits plus adjacent letter
 * swaps counted as one typo, which catches fast-typing slips like "pikcahu"
 * for "Pikachu". Stops early once every path exceeds `maxDistance`.
 */
export function editDistance(left: string, right: string, maxDistance = Infinity): number {
  if (left === right) return 0;
  if (Math.abs(left.length - right.length) > maxDistance) return maxDistance + 1;

  const rows: number[][] = [];
  for (let i = 0; i <= left.length; i++) {
    rows.push(new Array<number>(right.length + 1).fill(0));
    rows[i][0] = i;
  }
  for (let j = 0; j <= right.length; j++) rows[0][j] = j;

  for (let i = 1; i <= left.length; i++) {
    let rowMin = rows[i][0];
    for (let j = 1; j <= right.length; j++) {
      const cost = left[i - 1] === right[j - 1] ? 0 : 1;
      let value = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + cost,
      );
      if (
        i > 1 &&
        j > 1 &&
        left[i - 1] === right[j - 2] &&
        left[i - 2] === right[j - 1]
      ) {
        value = Math.min(value, rows[i - 2][j - 2] + 1);
      }
      rows[i][j] = value;
      if (value < rowMin) rowMin = value;
    }
    if (rowMin > maxDistance) return maxDistance + 1;
  }
  return rows[left.length][right.length];
}

export type NameMatch =
  | { kind: 'exact'; pokemon: Pokemon }
  | { kind: 'fuzzy'; pokemon: Pokemon; distance: number }
  | { kind: 'ambiguous'; candidates: Pokemon[]; distance: number }
  | { kind: 'none' };

/**
 * Resolves a typed Pokémon name. Exact names, slugs and punctuation-free
 * spellings win first; when nothing matches exactly, a close unique spelling
 * is accepted (for example "Mewto" → Mewtwo). Ambiguous typos are reported
 * instead of guessing.
 */
export function matchPokemonName(pool: readonly Pokemon[], query: string): NameMatch {
  const normalized = normalizeName(query);
  const compact = compactName(query);
  if (!normalized || !compact) return { kind: 'none' };

  const exact: Pokemon[] = [];
  for (const pokemon of pool) {
    if (
      nameKeys(pokemon).some(
        (key) => key === normalized || compactName(key) === compact,
      )
    ) {
      exact.push(pokemon);
    }
  }
  if (exact.length === 1) return { kind: 'exact', pokemon: exact[0] };
  if (exact.length > 1) return { kind: 'ambiguous', candidates: exact, distance: 0 };

  const allowed = allowedTypos(compact.length);
  if (allowed === 0) return { kind: 'none' };

  const distances = new Map<number, number>();
  for (const pokemon of pool) {
    for (const key of nameKeys(pokemon)) {
      const candidate = compactName(key);
      if (Math.abs(candidate.length - compact.length) > allowed) continue;
      const distance = editDistance(compact, candidate, allowed);
      if (distance > allowed) continue;
      const previous = distances.get(pokemon.id);
      if (previous === undefined || distance < previous) distances.set(pokemon.id, distance);
    }
  }
  if (distances.size === 0) return { kind: 'none' };

  let best = Infinity;
  for (const distance of distances.values()) {
    if (distance < best) best = distance;
  }
  const candidates = pool.filter((pokemon) => distances.get(pokemon.id) === best);
  if (candidates.length === 1) {
    return { kind: 'fuzzy', pokemon: candidates[0], distance: best };
  }
  return { kind: 'ambiguous', candidates, distance: best };
}

/** "Pidgey or Pidgeot" — a short list for ambiguity messages. */
export function formatCandidateList(candidates: readonly Pokemon[], limit = 3): string {
  const names = candidates.slice(0, limit).map((pokemon) => pokemon.name);
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`;
}
