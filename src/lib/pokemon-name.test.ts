import { describe, expect, test } from 'bun:test';
import { pool } from '@/test/fixtures';
import {
  allowedTypos,
  compactName,
  editDistance,
  formatCandidateList,
  matchPokemonName,
} from './pokemon-name';

describe('compact names', () => {
  test('ignores spaces, punctuation, accents and gender symbols', () => {
    expect(compactName('Mr. Mime')).toBe('mrmime');
    expect(compactName('Farfetch’d')).toBe('farfetchd');
    expect(compactName('Flabébé')).toBe('flabebe');
    expect(compactName('Nidoran♀')).toBe('nidoranf');
    expect(compactName('Nidoran♂')).toBe('nidoranm');
    expect(compactName('Porygon-Z')).toBe('porygonz');
  });
});

describe('editDistance', () => {
  test('counts insertions, deletions, substitutions and adjacent swaps as one typo', () => {
    expect(editDistance('mewto', 'mewtwo')).toBe(1);
    expect(editDistance('pikcahu', 'pikachu')).toBe(1);
    expect(editDistance('charizrd', 'charizard')).toBe(1);
    expect(editDistance('bolbasour', 'bulbasaur')).toBe(2);
    expect(editDistance('mew', 'mewtwo')).toBe(3);
  });

  test('respects the typo budget', () => {
    expect(allowedTypos(4)).toBe(0);
    expect(allowedTypos(5)).toBe(1);
    expect(allowedTypos(8)).toBe(1);
    expect(allowedTypos(9)).toBe(2);
    expect(editDistance('mewto', 'mewtwo', 1)).toBe(1);
    expect(editDistance('bolbasour', 'bulbasaur', 1)).toBeGreaterThan(1);
  });
});

describe('matchPokemonName', () => {
  test('accepts exact names regardless of case, accents or spacing', () => {
    expect(matchPokemonName(pool, 'pikachu')).toMatchObject({
      kind: 'exact',
      pokemon: { name: 'Pikachu' },
    });
    expect(matchPokemonName(pool, 'PIKACHU')).toMatchObject({ kind: 'exact' });
    expect(matchPokemonName(pool, 'flabebe')).toMatchObject({
      kind: 'exact',
      pokemon: { name: 'Flabébé' },
    });
    expect(matchPokemonName(pool, 'mrmime')).toMatchObject({
      kind: 'exact',
      pokemon: { name: 'Mr. Mime' },
    });
    expect(matchPokemonName(pool, 'nidoranf')).toMatchObject({
      kind: 'exact',
      pokemon: { name: 'Nidoran♀' },
    });
    expect(matchPokemonName(pool, 'Nidoran♂')).toMatchObject({ kind: 'exact' });
    expect(matchPokemonName(pool, 'mega charizard x')).toMatchObject({
      kind: 'exact',
      pokemon: { name: 'Mega Charizard X' },
    });
  });

  test('accepts close misspellings such as Mewto for Mewtwo', () => {
    const result = matchPokemonName(pool, 'Mewto');
    expect(result.kind).toBe('fuzzy');
    if (result.kind !== 'fuzzy') return;
    expect(result.pokemon.name).toBe('Mewtwo');
    expect(result.distance).toBe(1);
  });

  test('forgives swapped letters and two typos in long names', () => {
    expect(matchPokemonName(pool, 'pikcahu')).toMatchObject({
      kind: 'fuzzy',
      pokemon: { name: 'Pikachu' },
    });
    expect(matchPokemonName(pool, 'charizrd')).toMatchObject({
      kind: 'fuzzy',
      pokemon: { name: 'Charizard' },
    });
    expect(matchPokemonName(pool, 'bolbasour')).toMatchObject({
      kind: 'fuzzy',
      pokemon: { name: 'Bulbasaur' },
    });
    expect(matchPokemonName(pool, 'rayquza')).toMatchObject({
      kind: 'fuzzy',
      pokemon: { name: 'Rayquaza' },
    });
  });

  test('does not guess short names, distant names or empty input', () => {
    expect(matchPokemonName(pool, '')).toEqual({ kind: 'none' });
    expect(matchPokemonName(pool, '   ')).toEqual({ kind: 'none' });
    expect(matchPokemonName(pool, 'mewo')).toEqual({ kind: 'none' });
    expect(matchPokemonName(pool, 'zzzzzzzz')).toEqual({ kind: 'none' });
    expect(matchPokemonName(pool, 'dragapult')).toMatchObject({ kind: 'exact' });
  });

  test('prefers exact names over fuzzy neighbours', () => {
    expect(matchPokemonName(pool, 'mew')).toMatchObject({
      kind: 'exact',
      pokemon: { name: 'Mew' },
    });
  });

  test('reports ambiguous typos instead of picking one', () => {
    const result = matchPokemonName(pool, 'pidgeo');
    expect(result.kind).toBe('ambiguous');
    if (result.kind !== 'ambiguous') return;
    expect(result.candidates.map((pokemon) => pokemon.name).sort()).toEqual([
      'Pidgeot',
      'Pidgey',
    ]);
    expect(formatCandidateList(result.candidates)).toBe('Pidgey or Pidgeot');
  });
});
