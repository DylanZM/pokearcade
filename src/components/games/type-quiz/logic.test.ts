import { describe, expect, test } from 'bun:test';
import { createRng } from '@/lib/random';
import { POKEMON_TYPES } from '@/lib/pokemon';
import { getEffectiveness, getEffectivenessUnits, MULTIPLIERS } from '@/lib/type-chart';
import { pool, pokemonById } from '@/test/fixtures';
import {
  ANSWER_COPY,
  ANSWER_ORDER,
  ANSWER_WEIGHTS,
  QUIZ_DURATION_MS,
  UNIT_ORDER,
  breakdownSteps,
  buildQuestionIndex,
  explainAnswer,
  getQuestionIndex,
  pickQuestion,
  stepLabel,
} from './logic';
import type { TypeQuestion } from './logic';

function questionFor(
  attack: TypeQuestion['attack'],
  defenderId: number,
): TypeQuestion {
  const defender = pokemonById(defenderId);
  const units = getEffectivenessUnits(attack, defender.types);
  return {
    attack,
    defender,
    units,
    answer: String(units / 4) as TypeQuestion['answer'],
    signature: `${attack}:${[...defender.types].sort().join('+')}`,
  };
}

describe('quiz configuration', () => {
  test('offers the six multipliers in ascending order with helper copy', () => {
    expect(QUIZ_DURATION_MS).toBe(60_000);
    expect(ANSWER_ORDER).toEqual(['0', '0.25', '0.5', '1', '2', '4']);
    expect(ANSWER_ORDER).toEqual(MULTIPLIERS);
    for (const key of ANSWER_ORDER) {
      expect(ANSWER_COPY[key].length).toBeGreaterThan(3);
    }
  });

  test('answer weights cover every outcome and sum to 1', () => {
    for (const unit of UNIT_ORDER) {
      expect(ANSWER_WEIGHTS[unit]).toBeGreaterThan(0);
    }
    const total = UNIT_ORDER.reduce<number>((sum, unit) => sum + ANSWER_WEIGHTS[unit], 0);
    expect(total).toBeCloseTo(1, 10);
    // Neutral is not the dominant bucket.
    expect(ANSWER_WEIGHTS[4]).toBeLessThan(ANSWER_WEIGHTS[2]);
    expect(ANSWER_WEIGHTS[4]).toBeLessThan(ANSWER_WEIGHTS[8]);
    expect(ANSWER_WEIGHTS[4]).toBeLessThan(ANSWER_WEIGHTS[16]);
  });
});

describe('question index', () => {
  test('groups every 18 × pool matchup by exact quarter-unit outcome', () => {
    const index = buildQuestionIndex(pool);
    let total = 0;
    for (const unit of UNIT_ORDER) {
      total += index[unit].length;
      for (const seed of index[unit]) {
        expect(seed.units).toBe(unit);
        expect(getEffectivenessUnits(seed.attack, seed.defender.types)).toBe(unit);
      }
    }
    expect(total).toBe(POKEMON_TYPES.length * pool.length);
    // Every possible outcome is reachable with real species, including x0.25 and x4.
    for (const unit of UNIT_ORDER) {
      expect(index[unit].length).toBeGreaterThan(0);
    }
  });

  test('caches the index per pool array', () => {
    expect(getQuestionIndex(pool)).toBe(getQuestionIndex(pool));
    const copy = [...pool];
    const first = getQuestionIndex(copy);
    expect(first).not.toBe(getQuestionIndex(pool));
    expect(getQuestionIndex(copy)).toBe(first);
  });
});

describe('pickQuestion', () => {
  test('answers always match the real type chart', () => {
    const rng = createRng(1234);
    for (let round = 0; round < 300; round++) {
      const question = pickQuestion(pool, rng);
      expect(question.answer).toBe(
        String(getEffectiveness(question.attack, question.defender.types)) as TypeQuestion['answer'],
      );
      expect(question.units).toBe(getEffectivenessUnits(question.attack, question.defender.types));
      expect(question.signature).toBe(
        `${question.attack}:${[...question.defender.types].sort().join('+')}`,
      );
    }
  });

  test('weighted bucket mix is respected and avoids x1 spam', () => {
    const rng = createRng(4321);
    const counts = new Map<string, number>();
    for (let round = 0; round < 2400; round++) {
      const question = pickQuestion(pool, rng);
      counts.set(question.answer, (counts.get(question.answer) ?? 0) + 1);
    }
    for (const key of ANSWER_ORDER) {
      expect(counts.get(key) ?? 0).toBeGreaterThan(0);
    }
    const neutralShare = (counts.get('1') ?? 0) / 2400;
    expect(neutralShare).toBeLessThan(0.25);
    expect(neutralShare).toBeGreaterThan(0.08);
    expect(counts.get('4') ?? 0).toBeGreaterThan(300);
  });

  test('custom weights restrict the outcome bucket', () => {
    const rng = createRng(55);
    for (let round = 0; round < 40; round++) {
      const neutral = pickQuestion(pool, rng, {}, { 4: 1 });
      expect(neutral.answer).toBe('1');
      const quad = pickQuestion(pool, rng, {}, { 16: 1 });
      expect(quad.answer).toBe('4');
      const quarter = pickQuestion(pool, rng, {}, { 1: 1 });
      expect(quarter.answer).toBe('0.25');
    }
  });

  test('never repeats the previous defender or matchup when the pool allows it', () => {
    const rng = createRng(909);
    const avoid = { signature: null as string | null, defenderId: null as number | null };
    for (let round = 0; round < 250; round++) {
      const question = pickQuestion(pool, rng, avoid);
      expect(question.signature).not.toBe(avoid.signature);
      expect(question.defender.id).not.toBe(avoid.defenderId);
      avoid.signature = question.signature;
      avoid.defenderId = question.defender.id;
    }
  });

  test('falls back gracefully when there is nothing else to pick', () => {
    const pikachu = pokemonById(25);
    const single = [pikachu];
    for (let round = 0; round < 10; round++) {
      const question = pickQuestion(single, createRng(round), {
        defenderId: pikachu.id,
        signature: 'anything',
      });
      expect(question.defender.id).toBe(pikachu.id);
      expect(question.answer).toBe(
        String(getEffectiveness(question.attack, pikachu.types)) as TypeQuestion['answer'],
      );
    }
    expect(() => pickQuestion([], createRng(1))).toThrow();
  });

  test('small pools only use buckets that exist', () => {
    const bulbasaur = pokemonById(1); // Grass / Poison
    const rng = createRng(77);
    for (let round = 0; round < 40; round++) {
      const question = pickQuestion([bulbasaur], rng);
      expect(question.defender.id).toBe(bulbasaur.id);
      expect(question.answer).toBe(
        String(getEffectiveness(question.attack, bulbasaur.types)) as TypeQuestion['answer'],
      );
    }
  });
});

describe('explanations', () => {
  test('labels every step and the total for dual types', () => {
    expect(stepLabel(0)).toBe('x0');
    expect(stepLabel(1)).toBe('x0.25');
    expect(stepLabel(2)).toBe('x0.5');
    expect(stepLabel(8)).toBe('x2');
    expect(stepLabel(16)).toBe('x4');

    const rockVsCharizard = questionFor('rock', 6);
    expect(breakdownSteps(rockVsCharizard)).toEqual(['x2 vs Fire', 'x2 vs Flying']);
    expect(explainAnswer(rockVsCharizard)).toBe(
      'Rock is x2 vs Fire and x2 vs Flying — x4 total.',
    );
    const waterVsCharizard = questionFor('water', 6);
    expect(explainAnswer(waterVsCharizard)).toBe(
      'Water is x2 vs Fire and x1 vs Flying — x2 total.',
    );

    const grassVsBulbasaur = questionFor('grass', 1);
    expect(explainAnswer(grassVsBulbasaur)).toBe(
      'Grass is x0.5 vs Grass and x0.5 vs Poison — x0.25 total.',
    );

    const iceVsGyarados = questionFor('ice', 130);
    expect(explainAnswer(iceVsGyarados)).toBe(
      'Ice is x0.5 vs Water and x2 vs Flying — x1 total.',
    );
  });

  test('uses the single-type wording for mono-type defenders', () => {
    expect(explainAnswer(questionFor('electric', 50))).toBe(
      'Electric is x0 vs Ground — x0 total.',
    );
    expect(explainAnswer(questionFor('water', 4))).toBe(
      'Water is x2 vs Fire — x2 total.',
    );
    expect(explainAnswer(questionFor('normal', 143))).toBe(
      'Normal is x1 vs Normal — x1 total.',
    );
  });
});
