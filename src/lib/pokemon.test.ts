import { describe, expect, test } from 'bun:test';
import { DEX_COUNT, DEX_META, FORM_META, TYPE_META, dexNoOf, pokemonNumber } from './pokemon';
import { pool, entries, dataset } from '@/test/fixtures';

describe('expanded dex dataset', () => {
  test('meta snapshot matches the generated dataset', () => {
    expect(dataset.meta.count).toBe(DEX_META.count);
    expect(dataset.meta.speciesCount).toBe(DEX_META.speciesCount);
    expect(dataset.meta.formCount).toBe(DEX_META.formCount);
    expect(dataset.meta.forms).toEqual(DEX_META.forms);
    expect(DEX_META.speciesCount).toBe(DEX_COUNT);
    expect(pool).toHaveLength(DEX_META.count);
    expect(
      DEX_META.forms.mega + DEX_META.forms.gmax + DEX_META.forms.regional,
    ).toBe(DEX_META.formCount);
  });

  test('includes Mega Evolutions, Gigantamax and regional forms', () => {
    const forms = pool.filter((pokemon) => pokemon.form);
    expect(forms).toHaveLength(DEX_META.formCount);
    for (const kind of Object.keys(FORM_META) as Array<keyof typeof FORM_META>) {
      expect(forms.filter((pokemon) => pokemon.form === kind)).toHaveLength(DEX_META.forms[kind]);
    }

    const megaCharizardX = pool.find((pokemon) => pokemon.slug === 'charizard-mega-x');
    expect(megaCharizardX).toMatchObject({
      id: 10034,
      dexNo: 6,
      spriteId: 10034,
      name: 'Mega Charizard X',
      form: 'mega',
      types: ['fire', 'dragon'],
    });
    expect(pool.find((pokemon) => pokemon.slug === 'pikachu-gmax')).toMatchObject({
      name: 'Gigantamax Pikachu',
      form: 'gmax',
      dexNo: 25,
    });
    expect(pool.find((pokemon) => pokemon.slug === 'raichu-alola')).toMatchObject({
      name: 'Alolan Raichu',
      form: 'regional',
      types: ['electric', 'psychic'],
    });
    expect(pool.find((pokemon) => pokemon.slug === 'tauros-paldea-combat-breed')?.name).toBe(
      'Paldean Tauros (Combat Breed)',
    );
  });

  test('forms keep unique ids, slugs, names, valid dex numbers and entries', () => {
    expect(new Set(pool.map((pokemon) => pokemon.id)).size).toBe(pool.length);
    expect(new Set(pool.map((pokemon) => pokemon.slug)).size).toBe(pool.length);
    expect(new Set(pool.map((pokemon) => pokemon.name)).size).toBe(pool.length);
    expect(Object.keys(entries)).toHaveLength(pool.length);

    for (const pokemon of pool) {
      expect(Number.isInteger(pokemon.dexNo)).toBe(true);
      expect(pokemon.dexNo).toBeGreaterThanOrEqual(1);
      expect(pokemon.dexNo).toBeLessThanOrEqual(DEX_COUNT);
      expect(entries[String(pokemon.id)]).toBeTruthy();
      for (const type of pokemon.types) expect(TYPE_META[type]).toBeTruthy();

      if (pokemon.form) {
        expect(pokemon.id).toBeGreaterThan(DEX_COUNT);
        expect(pokemon.spriteId).toBe(pokemon.id);
        expect(dexNoOf(pokemon)).toBe(pokemon.dexNo);
      } else {
        expect(pokemon.id).toBe(pokemon.dexNo);
      }
    }
    expect(DEX_COUNT).toBe(1025);
  });

  test('display numbers use the National Dex number for forms', () => {
    const megaCharizardX = pool.find((pokemon) => pokemon.slug === 'charizard-mega-x');
    const charizard = pool.find((pokemon) => pokemon.id === 6);
    if (!megaCharizardX || !charizard) throw new Error('Missing Charizard fixtures');
    expect(pokemonNumber(megaCharizardX)).toBe('#0006');
    expect(pokemonNumber(charizard)).toBe('#0006');
  });

  test('keeps legendary and mythical flags for species and their forms', () => {
    expect(pool.find((pokemon) => pokemon.id === 150)).toMatchObject({
      name: 'Mewtwo',
      legendary: true,
      mythical: false,
    });
    expect(pool.find((pokemon) => pokemon.id === 151)).toMatchObject({
      name: 'Mew',
      legendary: false,
      mythical: true,
    });
    expect(pool.find((pokemon) => pokemon.slug === 'mewtwo-mega-x')).toMatchObject({
      name: 'Mega Mewtwo X',
      legendary: true,
      mythical: false,
    });
    expect(pool.find((pokemon) => pokemon.id === 25)).toMatchObject({
      name: 'Pikachu',
      legendary: false,
      mythical: false,
    });
  });
});
