/**
 * Builds the local National Dex dataset from PokeAPI.
 *
 * Usage: bun run sync:data
 *
 * Every raw response is cached in .cache/pokeapi so the script can be re-run
 * safely and resumed if the API rate-limits or a request fails. The generated
 * JSON files in public/data are committed, so production builds never hit the
 * network.
 */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const API = 'https://pokeapi.co/api/v2';
const MAX_SPECIES = 1025;
const CONCURRENCY = 14;
const CACHE_DIR = join(process.cwd(), '.cache', 'pokeapi');
const OUT_DIR = join(process.cwd(), 'public', 'data');

type FormKind = 'mega' | 'gmax' | 'regional';

const FORM_LABELS: Record<string, string> = {
  male: 'Male',
  female: 'Female',
  curly: 'Curly',
  droopy: 'Droopy',
  stretchy: 'Stretchy',
  original: 'Original Color',
  amped: 'Amped',
  'low-key': 'Low Key',
  'single-strike': 'Single Strike',
  'rapid-strike': 'Rapid Strike',
  standard: 'Standard',
  zen: 'Zen',
  'combat-breed': 'Combat Breed',
  'blaze-breed': 'Blaze Breed',
  'aqua-breed': 'Aqua Breed',
};

const REGION_PREFIXES: Record<string, string> = {
  alola: 'Alolan',
  galar: 'Galarian',
  hisui: 'Hisuian',
  paldea: 'Paldean',
};

type NamedResource = { name: string; url: string };

type RawSpecies = {
  id: number;
  name: string;
  names: Array<{ name: string; language: NamedResource }>;
  genera: Array<{ genus: string; language: NamedResource }>;
  flavor_text_entries: Array<{
    flavor_text: string;
    language: NamedResource;
    version: NamedResource;
  }>;
  capture_rate: number;
  generation: NamedResource;
  is_legendary: boolean;
  is_mythical: boolean;
  varieties: Array<{ is_default: boolean; pokemon: NamedResource }>;
  evolution_chain: { url: string } | null;
};

type RawPokemon = {
  id: number;
  types: Array<{ slot: number; type: NamedResource }>;
  stats: Array<{ base_stat: number; stat: NamedResource }>;
  height: number;
  weight: number;
};

type RawEvolutionChain = {
  chain: EvolutionNode;
};

type EvolutionNode = {
  species: NamedResource;
  evolves_to: EvolutionNode[];
};

const STAT_ORDER = [
  'hp',
  'attack',
  'defense',
  'special-attack',
  'special-defense',
  'speed',
] as const;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function idFromUrl(url: string): number {
  const match = url.match(/\/(\d+)\/?$/);
  if (!match) throw new Error(`Could not extract an id from ${url}`);
  return Number(match[1]);
}

async function fetchJson<T>(url: string, cacheFile: string): Promise<T> {
  const cached = Bun.file(cacheFile);
  if (await cached.exists()) {
    try {
      return (await cached.json()) as T;
    } catch {
      // Corrupt cache entry: fall through and fetch it again.
    }
  }

  let lastError: unknown;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'pokearcade-dataset-builder/1.0' },
        signal: AbortSignal.timeout(25_000),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} for ${url}`);
      }
      const data = (await response.json()) as T;
      await mkdir(join(cacheFile, '..'), { recursive: true });
      await Bun.write(cacheFile, JSON.stringify(data));
      return data;
    } catch (error) {
      lastError = error;
      if (attempt < 5) {
        await sleep(400 * 2 ** (attempt - 1) + Math.random() * 250);
      }
    }
  }
  throw new Error(`Request failed after retries: ${url}`, { cause: lastError });
}

const speciesUrl = (id: number) => `${API}/pokemon-species/${id}`;
const pokemonUrl = (id: number) => `${API}/pokemon/${id}`;
const chainUrl = (id: number) => `${API}/evolution-chain/${id}`;

const speciesCache = (id: number) => join(CACHE_DIR, 'species', `${id}.json`);
const pokemonCache = (id: number) => join(CACHE_DIR, 'pokemon', `${id}.json`);
const chainCache = (id: number) => join(CACHE_DIR, 'evolution-chain', `${id}.json`);

async function mapPool<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  let completed = 0;

  async function run() {
    while (next < items.length) {
      const index = next++;
      results[index] = await worker(items[index], index);
      completed++;
      if (completed % 100 === 0 || completed === items.length) {
        console.log(`  ${completed}/${items.length}`);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

/** Picks the most recent English flavor text and normalizes its typography. */
function cleanFlavorText(raw: string): string {
  return raw
    .replace(/\u00ad/g, '')
    .replace(/[\n\r\f\t]+/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/POKéMON/g, 'Pokémon')
    .replace(/POKÉMON/g, 'Pokémon')
    .trim();
}

function englishFlavor(species: RawSpecies): string {
  const entries = species.flavor_text_entries.filter(
    (entry) => entry.language.name === 'en',
  );
  for (let index = entries.length - 1; index >= 0; index--) {
    const text = cleanFlavorText(entries[index].flavor_text);
    if (text && !/^\s*$/.test(text)) return text;
  }
  return '';
}

function englishName(species: RawSpecies): string {
  const fromApi = species.names.find((entry) => entry.language.name === 'en')?.name;
  if (fromApi) return fromApi;
  return species.name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function englishGenus(species: RawSpecies): string {
  return (
    species.genera.find((entry) => entry.language.name === 'en')?.genus ?? 'Pokémon'
  );
}

function titleCase(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

/**
 * Which alternate forms belong in the local dex: Mega Evolutions, Gigantamax
 * forms and the Alolan/Galarian/Hisuian/Paldean regional forms. Cosmetic caps
 * and totem duplicates are left out.
 */
function classifyForm(slug: string): FormKind | null {
  if (/-mega(-[xyz])?$/.test(slug)) return 'mega';
  if (/-gmax$/.test(slug)) return 'gmax';
  if (/-(alola|galar|hisui|paldea)(?:-|$)/.test(slug) && !/-totem|-cap/.test(slug)) {
    return 'regional';
  }
  return null;
}

/** Friendly display name for an alternate form, e.g. "Mega Charizard X". */
function formDisplayName(species: RawSpecies, slug: string, kind: FormKind): string {
  const base = englishName(species);
  const speciesSlug = species.name;

  if (kind === 'mega') {
    const suffix = slug.match(/-mega(?:-([xyz]))?$/)?.[1]?.toUpperCase() ?? '';
    const core = slug.replace(/-mega(?:-[xyz])?$/, '');
    const rawVariant = core.startsWith(`${speciesSlug}-`)
      ? core.slice(speciesSlug.length + 1)
      : '';
    const variant = rawVariant ? (FORM_LABELS[rawVariant] ?? titleCase(rawVariant)) : '';
    return `Mega ${base}${variant ? ` (${variant})` : ''}${suffix ? ` ${suffix}` : ''}`;
  }

  if (kind === 'gmax') {
    const core = slug.replace(/-gmax$/, '');
    const rawVariant = core.startsWith(`${speciesSlug}-`)
      ? core.slice(speciesSlug.length + 1)
      : '';
    const variant = rawVariant ? (FORM_LABELS[rawVariant] ?? titleCase(rawVariant)) : '';
    return `Gigantamax ${base}${variant ? ` (${variant})` : ''}`;
  }

  const match = slug.match(/-(alola|galar|hisui|paldea)(?:-(.+))?$/);
  if (!match) return `${titleCase(slug)}`;
  const prefix = REGION_PREFIXES[match[1]] ?? titleCase(match[1]);
  const rawVariant = match[2] ?? '';
  const variant = rawVariant ? (FORM_LABELS[rawVariant] ?? titleCase(rawVariant)) : '';
  return `${prefix} ${base}${variant ? ` (${variant})` : ''}`;
}

function collectChainIds(node: EvolutionNode, ids: number[] = []): number[] {
  ids.push(idFromUrl(node.species.url));
  for (const child of node.evolves_to) collectChainIds(child, ids);
  return ids;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Replaces the Pokémon's name and every name in its evolution family with
 * blocks. Boundaries are Unicode-aware so short names do not eat into words.
 */
function buildCensorPattern(names: string[]): RegExp | null {
  const cleaned = [...new Set(names.map((name) => name.trim()).filter(Boolean))]
    .sort((a, b) => b.length - a.length)
    .map((name) => escapeRegex(name).replace(/\s+/g, '\\s+'));
  if (cleaned.length === 0) return null;
  return new RegExp(`(?<![\\p{L}\\p{N}])(${cleaned.join('|')})(?![\\p{L}\\p{N}])`, 'giu');
}

function censor(text: string, names: string[]): string {
  const pattern = buildCensorPattern(names);
  return pattern ? text.replace(pattern, '████') : text;
}

async function main() {
  await mkdir(CACHE_DIR, { recursive: true });
  await mkdir(OUT_DIR, { recursive: true });

  const ids = Array.from({ length: MAX_SPECIES }, (_, index) => index + 1);

  console.log(`Fetching ${MAX_SPECIES} species…`);
  const speciesList = await mapPool(ids, CONCURRENCY, (id) =>
    fetchJson<RawSpecies>(speciesUrl(id), speciesCache(id)),
  );

  const formEntries: Array<{
    kind: FormKind;
    species: RawSpecies;
    slug: string;
    pokemonId: number;
  }> = [];
  for (const species of speciesList) {
    for (const variety of species.varieties) {
      if (variety.is_default) continue;
      const kind = classifyForm(variety.pokemon.name);
      if (!kind) continue;
      formEntries.push({
        kind,
        species,
        slug: variety.pokemon.name,
        pokemonId: idFromUrl(variety.pokemon.url),
      });
    }
  }
  formEntries.sort((left, right) => left.pokemonId - right.pokemonId);

  const pokemonIds = [
    ...new Set([
      ...speciesList.map((species) => {
        const variety =
          species.varieties.find((entry) => entry.is_default) ?? species.varieties[0];
        return idFromUrl(variety.pokemon.url);
      }),
      ...formEntries.map((entry) => entry.pokemonId),
    ]),
  ];
  const chainIds = [
    ...new Set(
      speciesList
        .map((species) => (species.evolution_chain ? idFromUrl(species.evolution_chain.url) : null))
        .filter((id): id is number => id !== null),
    ),
  ];

  console.log(`Fetching ${pokemonIds.length} Pokémon forms…`);
  const pokemonList = await mapPool(pokemonIds, CONCURRENCY, (id) =>
    fetchJson<RawPokemon>(pokemonUrl(id), pokemonCache(id)),
  );

  console.log(`Fetching ${chainIds.length} evolution chains…`);
  const chainList = await mapPool(chainIds, CONCURRENCY, (id) =>
    fetchJson<RawEvolutionChain>(chainUrl(id), chainCache(id)),
  );

  const pokemonById = new Map(pokemonList.map((pokemon) => [pokemon.id, pokemon]));
  const chainById = new Map<number, RawEvolutionChain>(
    chainIds.map((id, index) => [id, chainList[index]]),
  );

  const rows: Array<Record<string, unknown>> = [];
  const entries: Record<string, string> = {};
  const allNames = new Map<number, string>();
  for (const species of speciesList) allNames.set(species.id, englishName(species));

  for (const species of speciesList) {
    const variety =
      species.varieties.find((entry) => entry.is_default) ?? species.varieties[0];
    const spriteId = idFromUrl(variety.pokemon.url);
    const pokemon = pokemonById.get(spriteId);
    if (!pokemon) throw new Error(`Missing Pokémon data for species #${species.id}`);

    const chainId = species.evolution_chain ? idFromUrl(species.evolution_chain.url) : null;
    const chain = chainId ? chainById.get(chainId) : undefined;
    const evoIds = chain ? [...new Set(collectChainIds(chain.chain))].sort((a, b) => a - b) : [species.id];

    const statsByKey = new Map(pokemon.stats.map((entry) => [entry.stat.name, entry.base_stat]));
    const stats = STAT_ORDER.map((key) => statsByKey.get(key) ?? 0);
    const types = [...pokemon.types]
      .sort((a, b) => a.slot - b.slot)
      .map((entry) => entry.type.name);

    const name = englishName(species);
    const flavor = englishFlavor(species);
    if (flavor) {
      const familyNames = evoIds
        .map((id) => allNames.get(id))
        .filter((value): value is string => Boolean(value));
      entries[String(species.id)] = censor(flavor, [name, ...familyNames]);
    }

    rows.push({
      id: species.id,
      dexNo: species.id,
      spriteId,
      slug: species.name,
      name,
      genus: englishGenus(species),
      types,
      stats,
      height: pokemon.height,
      weight: pokemon.weight,
      capture: species.capture_rate,
      gen: idFromUrl(species.generation.url),
      legendary: species.is_legendary,
      mythical: species.is_mythical,
      evo: evoIds,
    });
  }

  const formCounts: Record<FormKind, number> = { mega: 0, gmax: 0, regional: 0 };
  for (const entry of formEntries) {
    const { species, kind } = entry;
    const pokemon = pokemonById.get(entry.pokemonId);
    if (!pokemon) throw new Error(`Missing form data for ${entry.slug} (#${entry.pokemonId})`);

    const chainId = species.evolution_chain ? idFromUrl(species.evolution_chain.url) : null;
    const chain = chainId ? chainById.get(chainId) : undefined;
    const evoIds = chain ? [...new Set(collectChainIds(chain.chain))].sort((a, b) => a - b) : [species.id];

    const statsByKey = new Map(pokemon.stats.map((item) => [item.stat.name, item.base_stat]));
    const stats = STAT_ORDER.map((key) => statsByKey.get(key) ?? 0);
    const types = [...pokemon.types]
      .sort((a, b) => a.slot - b.slot)
      .map((item) => item.type.name);

    const baseName = englishName(species);
    const name = formDisplayName(species, entry.slug, kind);

    rows.push({
      id: entry.pokemonId,
      dexNo: species.id,
      spriteId: entry.pokemonId,
      slug: entry.slug,
      name,
      form: kind,
      genus: englishGenus(species),
      types,
      stats,
      height: pokemon.height,
      weight: pokemon.weight,
      capture: species.capture_rate,
      gen: idFromUrl(species.generation.url),
      legendary: species.is_legendary,
      mythical: species.is_mythical,
      evo: evoIds,
    });

    const flavor = englishFlavor(species);
    if (flavor) {
      const familyNames = evoIds
        .map((id) => allNames.get(id))
        .filter((value): value is string => Boolean(value));
      entries[String(entry.pokemonId)] = censor(flavor, [name, baseName, ...familyNames]);
    }
    formCounts[kind]++;
  }

  if (rows.length !== MAX_SPECIES + formEntries.length) {
    throw new Error(
      `Expected ${MAX_SPECIES + formEntries.length} rows, got ${rows.length}`,
    );
  }
  if (new Set(rows.map((row) => row.id)).size !== rows.length) {
    throw new Error('Duplicate Pokémon ids in generated dataset');
  }
  if (new Set(rows.map((row) => row.slug)).size !== rows.length) {
    throw new Error('Duplicate Pokémon slugs in generated dataset');
  }
  if (new Set(rows.map((row) => row.name)).size !== rows.length) {
    throw new Error('Duplicate Pokémon display names in generated dataset');
  }

  const dataset = {
    meta: {
      count: rows.length,
      speciesCount: speciesList.length,
      formCount: formEntries.length,
      forms: formCounts,
      source: 'PokeAPI',
      sourceUrl: 'https://pokeapi.co',
      statsOrder: STAT_ORDER,
      units: { height: 'decimetres', weight: 'hectograms' },
    },
    pokemon: rows,
  };

  await Bun.write(join(OUT_DIR, 'pokemon.json'), JSON.stringify(dataset));
  await Bun.write(join(OUT_DIR, 'dex-entries.json'), JSON.stringify(entries));

  const pokemonSize = Bun.file(join(OUT_DIR, 'pokemon.json')).size;
  const entriesSize = Bun.file(join(OUT_DIR, 'dex-entries.json')).size;
  console.log(
    `Wrote ${rows.length} Pokémon (${MAX_SPECIES} species + ${formEntries.length} forms: ` +
      `${formCounts.mega} mega, ${formCounts.gmax} gmax, ${formCounts.regional} regional) ` +
      `(${(pokemonSize / 1024).toFixed(1)} KB).`,
  );
  console.log(`Wrote ${Object.keys(entries).length} dex entries (${(entriesSize / 1024).toFixed(1)} KB).`);

  for (const id of [1, 25, 133, 150, 448, 906, 1025]) {
    const row = rows.find((item) => item.id === id);
    console.log(`\n#${id} ${row?.name}: ${entries[String(id)] ?? '(no entry)'}`);
  }
  for (const slug of ['charizard-mega-x', 'pikachu-gmax', 'raichu-alola', 'tauros-paldea-combat-breed']) {
    const row = rows.find((item) => item.slug === slug);
    console.log(`${row?.id} ${row?.name} (#${row?.dexNo}, ${row?.form})`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
