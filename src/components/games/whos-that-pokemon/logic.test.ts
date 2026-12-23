import { describe, expect, test } from 'bun:test';
import { createRng } from '@/lib/random';
import { pool, entries, pokemonById } from '@/test/fixtures';
import {
  MODE_HINTS,
  PIXEL_STAGE_BLOCKS,
  QUIZ_CONFIG,
  WHO_IS_THAT_MODES,
  eligiblePool,
  generateHint,
  hintsForRound,
  initialHint,
  matchesPokemon,
  normalizeName,
  pickQuizTarget,
  pixelBlocksForHints,
  resolveAnswer,
  roundValue,
  searchPokemon,
} from './logic';

describe('scoring', () => {
  test('each hint costs 200 points and the round never drops below 400', () => {
    expect(roundValue(0)).toBe(1000);
    expect(roundValue(1)).toBe(800);
    expect(roundValue(2)).toBe(600);
    expect(roundValue(3)).toBe(400);
    expect(roundValue(99)).toBe(400);
    expect(roundValue(-2)).toBe(1000);
    expect(QUIZ_CONFIG.hintCost).toBe(200);
  });

  test('pixel stages get clearer with every hint', () => {
    for (let stage = 1; stage < PIXEL_STAGE_BLOCKS.length; stage++) {
      expect(pixelBlocksForHints(stage)).toBeGreaterThan(pixelBlocksForHints(stage - 1));
    }
    expect(pixelBlocksForHints(0)).toBe(PIXEL_STAGE_BLOCKS[0]);
    expect(pixelBlocksForHints(10)).toBe(PIXEL_STAGE_BLOCKS[PIXEL_STAGE_BLOCKS.length - 1]);
  });
});

describe('target selection', () => {
  test('Pokédex mode only picks Pokémon with a censored entry', () => {
    const tinyEntries = { '25': 'Entry' };
    const smallPool = pool.slice(0, 30);
    const eligible = eligiblePool(smallPool, 'pokedex', tinyEntries);
    expect(eligible.map((pokemon) => pokemon.id)).toEqual([25]);
    expect(eligiblePool(smallPool, 'silhouette', tinyEntries)).toHaveLength(30);
  });

  test('never repeats the previous target and supports every mode', () => {
    const rng = createRng(19);
    for (const mode of WHO_IS_THAT_MODES) {
      const small = pool.slice(0, 40);
      let previous: number | null = null;
      for (let round = 0; round < 60; round++) {
        const target = pickQuizTarget(small, mode, entries, previous, rng);
        expect(target.id).not.toBe(previous ?? -1);
        expect(small.some((pokemon) => pokemon.id === target.id)).toBe(true);
        if (mode === 'pokedex') expect(entries[String(target.id)]).toBeTruthy();
        previous = target.id;
      }
    }
  });
});

describe('hint generation', () => {
  test('every non-pixel mode gives types, generation and initial hints', () => {
    const pikachu = pokemonById(25);
    expect(generateHint('types', pikachu)).toMatchObject({ label: 'Types', value: 'Electric' });
    expect(generateHint('generation', pikachu).value).toBe('Generation I');
    expect(generateHint('initial', pikachu).value).toBe('P · 7 letters');
    expect(hintsForRound('silhouette', pikachu, 2).map((hint) => hint.step)).toEqual([
      'types',
      'generation',
    ]);
    expect(hintsForRound('stats', pikachu, 0)).toEqual([]);
  });

  test('dual types are joined clearly', () => {
    const bulbasaur = pokemonById(1);
    expect(generateHint('types', bulbasaur).value).toBe('Grass / Poison');
  });

  test('pixel mode returns three clarity stages', () => {
    const gengar = pokemonById(94);
    const hints = hintsForRound('pixel', gengar, 3);
    expect(hints.map((hint) => hint.value)).toEqual(['Clarity 1 / 3', 'Clarity 2 / 3', 'Clarity 3 / 3']);
    expect(MODE_HINTS.pixel).toHaveLength(QUIZ_CONFIG.maxHints);
  });

  test('initial hints ignore punctuation and count letters only', () => {
    expect(initialHint('Mr. Mime')).toBe('M · 6 letters');
    expect(initialHint('Type: Null')).toBe('T · 8 letters');
    expect(initialHint('Nidoran♀')).toBe('N · 7 letters');
    expect(initialHint('Porygon-Z')).toBe('P · 8 letters');
  });
});

describe('name normalization and autocomplete', () => {
  test('normalizes punctuation, accents and gender symbols', () => {
    expect(normalizeName('Mr. Mime')).toBe('mr mime');
    expect(normalizeName('Farfetch’d')).toBe('farfetchd');
    expect(normalizeName('Flabébé')).toBe('flabebe');
    expect(normalizeName('Porygon-Z')).toBe('porygon z');
    expect(normalizeName('  Ho-Oh  ')).toBe('ho oh');
  });

  test('matches exact names, slugs and gender-free spellings', () => {
    const pikachu = pokemonById(25);
    const mrMime = pokemonById(122);
    const nidoranF = pokemonById(29);
    const nidoranM = pokemonById(32);
    const flabebe = pokemonById(669);

    expect(matchesPokemon(pikachu, 'pikachu')).toBe(true);
    expect(matchesPokemon(pikachu, 'PIKACHU')).toBe(true);
    expect(matchesPokemon(pikachu, 'pika')).toBe(false);
    expect(matchesPokemon(mrMime, 'mr mime')).toBe(true);
    expect(matchesPokemon(mrMime, 'mr-mime')).toBe(true);
    expect(matchesPokemon(flabebe, 'flabebe')).toBe(true);
    expect(matchesPokemon(nidoranF, 'nidoranf')).toBe(true);
    expect(matchesPokemon(nidoranF, 'nidoran m')).toBe(false);
    expect(matchesPokemon(nidoranM, 'nidoran m')).toBe(true);
  });

  test('ranks exact and prefix matches first', () => {
    expect(searchPokemon(pool, 'pika')[0]?.name).toBe('Pikachu');
    expect(searchPokemon(pool, 'pikachu')[0]?.name).toBe('Pikachu');
    expect(searchPokemon(pool, 'mr')[0]?.name).toBe('Mr. Mime');
    expect(searchPokemon(pool, 'flabebe')[0]?.name).toBe('Flabébé');
    expect(searchPokemon(pool, 'char').slice(0, 3).map((p) => p.name)).toEqual([
      'Charmander',
      'Charmeleon',
      'Charizard',
    ]);
    expect(searchPokemon(pool, 'nidoran f')[0]?.name).toBe('Nidoran♀');
    expect(searchPokemon(pool, 'charm')[0]?.name).toBe('Charmander');
    expect(searchPokemon(pool, '   ')).toEqual([]);
  });

  test('finds Pokémon by dex number with or without a hash', () => {
    expect(searchPokemon(pool, '25')[0]?.name).toBe('Pikachu');
    expect(searchPokemon(pool, '#025')[0]?.name).toBe('Pikachu');
    expect(searchPokemon(pool, '025')[0]?.id).toBe(25);
  });

  test('finds forms by name and by their species dex number', () => {
    expect(searchPokemon(pool, 'mega charizard x')[0]?.name).toBe('Mega Charizard X');
    expect(searchPokemon(pool, 'raichu alola')[0]?.name).toBe('Alolan Raichu');
    expect(searchPokemon(pool, 'pikachu gmax')[0]?.name).toBe('Gigantamax Pikachu');
    const six = searchPokemon(pool, '6', 8).map((pokemon) => pokemon.name);
    expect(six[0]).toBe('Charizard');
    expect(six).toContain('Mega Charizard X');
    expect(six).toContain('Mega Charizard Y');
    expect(six).toContain('Gigantamax Charizard');
    expect(resolveAnswer(pool, 'Mega Charizard X')?.id).toBe(10034);
  });

  test('pokedex mode targets base species only because forms share field notes', () => {
    const eligible = eligiblePool(pool, 'pokedex', entries);
    expect(eligible.length).toBeGreaterThan(1000);
    expect(eligible.every((pokemon) => !pokemon.form)).toBe(true);
    expect(eligible.some((pokemon) => pokemon.slug === 'charizard-mega-x')).toBe(false);
  });

  test('stats mode skips forms whose stat spread duplicates another entry', () => {
    const eligible = eligiblePool(pool, 'stats', entries);
    const ids = new Set(eligible.map((pokemon) => pokemon.id));
    expect(ids.has(1)).toBe(true);
    // Pikachu shares its stat spread with Gigantamax Pikachu, so neither is fair here.
    expect(ids.has(25)).toBe(false);
    expect(ids.has(10199)).toBe(false);
    expect(ids.has(10034)).toBe(true);

    const signatures = new Set<string>();
    for (const pokemon of eligible) {
      const signature = pokemon.stats.join('-');
      expect(signatures.has(signature)).toBe(false);
      signatures.add(signature);
    }
  });

  test('respects the result limit', () => {
    expect(searchPokemon(pool, 'a', 5)).toHaveLength(5);
    expect(searchPokemon(pool, 'a', 100)).toHaveLength(100);
    expect(searchPokemon(pool, 'zzzzzz')).toEqual([]);
  });

  test('resolveAnswer only accepts complete names or a picked suggestion', () => {
    const pikachu = pokemonById(25);
    const charizard = pokemonById(6);
    expect(resolveAnswer(pool, 'pikachu')?.id).toBe(pikachu.id);
    expect(resolveAnswer(pool, 'mr. mime')?.name).toBe('Mr. Mime');
    expect(resolveAnswer(pool, 'pika')).toBeNull();
    expect(resolveAnswer(pool, '', charizard.id)?.id).toBe(charizard.id);
    expect(resolveAnswer(pool, 'whatever', 99999)).toBeNull();
  });
});
