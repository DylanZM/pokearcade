import { describe, expect, test } from 'bun:test';
import { createRng } from '@/lib/random';
import { matchPokemonName } from '@/lib/pokemon-name';
import { pool, pokemonById } from '@/test/fixtures';
import {
  DIVE_CONFIG,
  DIVE_PROMPTS,
  diveZone,
  pickDivePrompts,
  scoreAnswer,
  tierFor,
  validAnswers,
} from './logic';

function promptById(id: string) {
  const found = DIVE_PROMPTS.find((prompt) => prompt.id === id);
  if (!found) throw new Error(`Missing prompt ${id}`);
  return found;
}

describe('prompt catalog', () => {
  test('has unique ids, readable labels and valid answers', () => {
    const ids = DIVE_PROMPTS.map((prompt) => prompt.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(36);
    for (const prompt of DIVE_PROMPTS) {
      expect(prompt.label.startsWith('a ')).toBe(true);
      expect(validAnswers(pool, prompt).length).toBeGreaterThan(0);
    }
  });

  test('every prompt has enough answers for a dive', () => {
    for (const prompt of DIVE_PROMPTS) {
      expect(validAnswers(pool, prompt).length).toBeGreaterThanOrEqual(DIVE_CONFIG.minAnswers);
    }
  });

  test('offers Mega Evolution, Gigantamax and regional form prompts', () => {
    const mega = promptById('mega-form');
    const gmax = promptById('gmax-form');
    const regional = promptById('regional-form');

    const megaAnswers = validAnswers(pool, mega);
    expect(megaAnswers.length).toBeGreaterThanOrEqual(DIVE_CONFIG.minAnswers);
    expect(
      megaAnswers.some((pokemon) => pokemon.form === 'mega' && pokemon.name === 'Mega Charizard X'),
    ).toBe(true);
    expect(
      megaAnswers.some((pokemon) => pokemon.form === undefined && pokemon.name === 'Charizard'),
    ).toBe(true);
    for (const answer of megaAnswers) {
      const canMega =
        answer.form === 'mega' ||
        pool.some((entry) => entry.form === 'mega' && entry.dexNo === answer.dexNo);
      expect(canMega).toBe(true);
    }

    const gmaxAnswers = validAnswers(pool, gmax);
    expect(gmaxAnswers.length).toBeGreaterThanOrEqual(DIVE_CONFIG.minAnswers);
    expect(gmaxAnswers.every((pokemon) => pokemon.form === 'gmax')).toBe(true);

    const regionalAnswers = validAnswers(pool, regional);
    expect(regionalAnswers.length).toBeGreaterThanOrEqual(DIVE_CONFIG.minAnswers);
    expect(regionalAnswers.every((pokemon) => pokemon.form === 'regional')).toBe(true);
  });

  test('offers Legendary and Mythical prompts', () => {
    const legendary = promptById('legendary');
    const mythical = promptById('mythical');

    const legendaryAnswers = validAnswers(pool, legendary);
    expect(legendaryAnswers.length).toBeGreaterThanOrEqual(DIVE_CONFIG.minAnswers);
    expect(legendaryAnswers.every((pokemon) => pokemon.legendary)).toBe(true);
    expect(legendaryAnswers.some((pokemon) => pokemon.name === 'Mewtwo')).toBe(true);

    const mythicalAnswers = validAnswers(pool, mythical);
    expect(mythicalAnswers.length).toBeGreaterThanOrEqual(DIVE_CONFIG.minAnswers);
    expect(mythicalAnswers.every((pokemon) => pokemon.mythical)).toBe(true);
    expect(mythicalAnswers.some((pokemon) => pokemon.name === 'Mew')).toBe(true);
  });

  test('accepts a near-miss spelling like Mewto for a Legendary prompt', () => {
    const legendary = promptById('legendary');
    const match = matchPokemonName(pool, 'Mewto');
    expect(match.kind).toBe('fuzzy');
    if (match.kind !== 'fuzzy') return;

    expect(match.pokemon.name).toBe('Mewtwo');
    expect(legendary.matches(match.pokemon)).toBe(true);
    expect(scoreAnswer(pool, legendary, match.pokemon)).not.toBeNull();
  });
});

describe('pickDivePrompts', () => {
  test('picks seven distinct, usable prompts', () => {
    const rng = createRng(123);
    for (let run = 0; run < 20; run++) {
      const prompts = pickDivePrompts(pool, rng);
      expect(prompts).toHaveLength(DIVE_CONFIG.prompts);
      expect(new Set(prompts.map((prompt) => prompt.id)).size).toBe(DIVE_CONFIG.prompts);
      for (const prompt of prompts) {
        expect(validAnswers(pool, prompt).length).toBeGreaterThanOrEqual(DIVE_CONFIG.minAnswers);
      }
    }
  });

  test('is deterministic for a fixed seed', () => {
    const first = pickDivePrompts(pool, createRng(55));
    const second = pickDivePrompts(pool, createRng(55));
    expect(second.map((prompt) => prompt.id)).toEqual(first.map((prompt) => prompt.id));
  });

  test('throws when the pool cannot support a dive', () => {
    expect(() => pickDivePrompts(pool.slice(0, 5), createRng(1))).toThrow();
  });
});

describe('scoreAnswer', () => {
  const water = promptById('type-water');

  test('rejects answers that do not match the prompt', () => {
    expect(scoreAnswer(pool, water, pokemonById(25))).toBeNull();
  });

  test('rarer answers dive deeper and stay within the limits', () => {
    const valid = validAnswers(pool, water).sort((left, right) => left.id - right.id);
    const first = valid[0];
    const last = valid[valid.length - 1];

    const shallow = scoreAnswer(pool, water, first);
    const deep = scoreAnswer(pool, water, last);
    expect(shallow).not.toBeNull();
    expect(deep).not.toBeNull();

    const shallowScore = shallow as NonNullable<typeof shallow>;
    const deepScore = deep as NonNullable<typeof deep>;
    expect(shallowScore.depth).toBe(100);
    expect(shallowScore.tier).toBe('Plankton');
    expect(deepScore.depth).toBe(1000);
    expect(deepScore.percentile).toBe(1);
    expect(deepScore.tier).toBe('One in a Krillion');
    expect(shallowScore.depth).toBeLessThan(deepScore.depth);

    for (const answer of valid) {
      const score = scoreAnswer(pool, water, answer);
      expect(score).not.toBeNull();
      const scored = score as NonNullable<typeof score>;
      expect(scored.depth).toBeGreaterThanOrEqual(100);
      expect(scored.depth).toBeLessThanOrEqual(1000);
      expect(scored.depth % 10).toBe(0);
      expect(scored.total).toBe(valid.length);
    }
  });

  test('handles a prompt with a single valid answer', () => {
    const single = promptById('type-water');
    const only = pokemonById(7);
    const score = scoreAnswer([only], single, only);
    expect(score).not.toBeNull();
    const scored = score as NonNullable<typeof score>;
    expect(scored.depth).toBe(1000);
    expect(scored.tier).toBe('One in a Krillion');
  });
});

describe('tiers and zones', () => {
  test('tierFor follows the percentile bands', () => {
    expect(tierFor(0)).toBe('Plankton');
    expect(tierFor(0.24)).toBe('Plankton');
    expect(tierFor(0.25)).toBe('Reef dweller');
    expect(tierFor(0.5)).toBe('Deep cut');
    expect(tierFor(0.74)).toBe('Deep cut');
    expect(tierFor(0.75)).toBe('One in a Krillion');
    expect(tierFor(1)).toBe('One in a Krillion');
  });

  test('diveZone maps depth to ocean zones', () => {
    expect(diveZone(0)).toBe('Back on the surface');
    expect(diveZone(500)).toBe('Sunlight zone');
    expect(diveZone(1500)).toBe('Twilight zone');
    expect(diveZone(3200)).toBe('Midnight zone');
    expect(diveZone(5200)).toBe('The abyss');
    expect(diveZone(7000)).toBe('One in a Krillion');
  });
});
