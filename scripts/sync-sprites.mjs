// Downloads lightweight local sprite files for every Pokémon in the static dex.
// Artwork: 256 px WebP (via images.weserv.nl). Pixel: small PNG from jsDelivr.
// Run with: node scripts/sync-sprites.mjs
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';

const DATA = JSON.parse(
  await readFile(new URL('../public/data/pokemon.json', import.meta.url), 'utf8'),
);
const ids = [...new Set(DATA.pokemon.map((entry) => entry.spriteId))].sort((a, b) => a - b);

const ARTWORK_DIR = new URL('../public/sprites/artwork/', import.meta.url);
const PIXEL_DIR = new URL('../public/sprites/pixel/', import.meta.url);

const artworkUrl = (id) =>
  `https://images.weserv.nl/?url=raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png&w=256&h=256&fit=contain&output=webp&q=80`;
const pixelUrl = (id) =>
  `https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/${id}.png`;

async function exists(url, minBytes = 200) {
  try {
    const info = await stat(url);
    return info.size >= minBytes;
  } catch {
    return false;
  }
}

async function download(url, target, minBytes = 200) {
  if (await exists(target, minBytes)) return 'skipped';
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length < minBytes) throw new Error(`too small (${buffer.length} B)`);
      await writeFile(target, buffer);
      return 'ok';
    } catch (error) {
      if (attempt === 4) return `failed: ${error.message}`;
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
}

async function runPool(tasks, concurrency) {
  let index = 0;
  const results = [];
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (index < tasks.length) {
        const current = index++;
        results[current] = await tasks[current]();
      }
    }),
  );
  return results;
}

await mkdir(ARTWORK_DIR, { recursive: true });
await mkdir(PIXEL_DIR, { recursive: true });

console.log(`Syncing ${ids.length} sprite ids...`);
let done = 0;
const report = (label) => {
  done += 1;
  if (done % 100 === 0 || done === ids.length) console.log(`  ${done}/${ids.length} (${label})`);
};

const tasks = [];
for (const id of ids) {
  tasks.push(async () => {
    const result = await download(
      artworkUrl(id),
      new URL(`../public/sprites/artwork/${id}.webp`, import.meta.url),
    );
    report('artwork');
    return result;
  });
  tasks.push(async () => {
    const result = await download(
      pixelUrl(id),
      new URL(`../public/sprites/pixel/${id}.png`, import.meta.url),
      120,
    );
    report('pixel');
    return result;
  });
}

const results = await runPool(tasks, 14);
const failures = results.filter((result) => result.startsWith('failed'));
console.log(`Done. Failures: ${failures.length}`);
if (failures.length) {
  console.log(failures.slice(0, 20).join('\n'));
  process.exitCode = 1;
}
