export type Rng = () => number;

/** Returns a random integer in [0, max). */
export function randomInt(max: number, rng: Rng = Math.random): number {
  if (!Number.isFinite(max) || max <= 0) return 0;
  return Math.floor(rng() * max);
}

export function pickOne<T>(items: readonly T[], rng: Rng = Math.random): T {
  if (items.length === 0) throw new Error('Cannot pick from an empty list');
  return items[randomInt(items.length, rng)];
}

/** Unbiased partial Fisher–Yates sample without replacement. */
export function sample<T>(items: readonly T[], count: number, rng: Rng = Math.random): T[] {
  const copy = [...items];
  const size = Math.min(Math.max(0, count), copy.length);
  for (let index = 0; index < size; index++) {
    const swapIndex = index + randomInt(copy.length - index, rng);
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy.slice(0, size);
}

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  return sample(items, items.length, rng);
}

/** Small deterministic PRNG, useful for repeatable rounds and tests. */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}
