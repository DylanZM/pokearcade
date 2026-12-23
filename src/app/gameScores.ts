import type { GameSlug } from './games';
import type { HubRecords } from '@/lib/records';

export interface RecordMeta {
  key: keyof HubRecords;
  label: string;
  suffix?: string;
}

export const RECORD_META: Record<GameSlug, RecordMeta> = {
  'higher-or-lower': { key: 'higherLower', label: 'Best streak' },
  'whos-that-pokemon': { key: 'whoIsThat', label: 'Best score' },
  impostor: { key: 'impostor', label: 'Best streak' },
  'type-quiz': { key: 'typeQuiz', label: 'Best hits' },
  'stat-stack': { key: 'statStack', label: 'Best rounds' },
  pokedoku: { key: 'pokedoku', label: 'Grids solved' },
  'poke-dive': { key: 'pokeDive', label: 'Best depth', suffix: 'm' },
};

const numberFormat = new Intl.NumberFormat('en-US');

export function formatRecordValue(slug: GameSlug, value: number): string {
  const suffix = RECORD_META[slug].suffix;
  return suffix ? `${numberFormat.format(value)} ${suffix}` : numberFormat.format(value);
}
