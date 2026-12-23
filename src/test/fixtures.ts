import rawDataset from '../../public/data/pokemon.json';
import rawEntries from '../../public/data/dex-entries.json';
import type { DexEntries, PokedexDataset, Pokemon } from '@/lib/pokemon';

export const dataset = rawDataset as unknown as PokedexDataset;
export const pool: Pokemon[] = dataset.pokemon;
export const entries = rawEntries as unknown as DexEntries;

export function pokemonById(id: number): Pokemon {
  const found = pool.find((pokemon) => pokemon.id === id);
  if (!found) throw new Error(`Missing fixture Pokémon #${id}`);
  return found;
}
