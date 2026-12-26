/**
 * Reads server-side environment variables from both the runtime (`process.env`,
 * used on Vercel) and Vite's `import.meta.env` (used by `.env` files in local
 * development and during builds).
 */
export function readServerEnv(name: string): string | undefined {
  const fromProcess = typeof process !== 'undefined' ? process.env?.[name] : undefined;
  if (fromProcess && fromProcess.trim() !== '') return fromProcess.trim();

  const viteEnv = import.meta.env as unknown as Record<string, string | undefined>;
  const fromVite = viteEnv?.[name];
  return fromVite && fromVite.trim() !== '' ? fromVite.trim() : undefined;
}
