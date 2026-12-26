import type { GameSlug } from '@/app/games';
import { validateAvatarDataUrl } from '@/lib/avatar';
import type { Pool } from 'pg';

function safeLeaderboardAvatar(image: string | null): string | null {
  if (!image) return null;
  if (validateAvatarDataUrl(image)) return image;
  try {
    const url = new URL(image);
    return url.protocol === 'https:' && image.length <= 2048 ? image : null;
  } catch {
    return null;
  }
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  image: string | null;
  value: number;
  isMe: boolean;
}

export interface LeaderboardResult {
  configured: true;
  game: GameSlug;
  entries: LeaderboardEntry[];
  totalPlayers: number;
  you: { rank: number; value: number } | null;
}

export interface UserScoreSummary {
  game: GameSlug;
  value: number;
  rank: number;
  totalPlayers: number;
}

export interface ScoreSubmission {
  improved: boolean;
  best: number;
  rank: number;
  totalPlayers: number;
}

interface EntryRow {
  userId: string;
  name: string;
  image: string | null;
  value: number;
  rank: number;
}

interface YouRow {
  value: number;
  rank: number;
}

export async function fetchLeaderboard(
  pool: Pool,
  game: GameSlug,
  viewerId: string | null,
): Promise<LeaderboardResult> {
  const [entriesResult, totalResult] = await Promise.all([
    pool.query<EntryRow>(
      `select s.user_id::text as "userId",
              u."name" as name,
              u."image" as image,
              s.value,
              row_number() over (
                order by s.value desc, s.updated_at asc, s.user_id asc
              )::int as rank
         from scores s
         join "user" u on u.id = s.user_id
        where s.game_slug = $1
        order by s.value desc, s.updated_at asc, s.user_id asc
        limit 100`,
      [game],
    ),
    pool.query<{ total: number }>(
      'select count(*)::int as total from scores where game_slug = $1',
      [game],
    ),
  ]);

  let you: { rank: number; value: number } | null = null;
  if (viewerId) {
    const youResult = await pool.query<YouRow>(
      `select s.value,
              (select count(*)::int + 1
                 from scores o
                where o.game_slug = s.game_slug
                  and (o.value > s.value
                    or (o.value = s.value and o.updated_at < s.updated_at)
                    or (o.value = s.value and o.updated_at = s.updated_at and o.user_id < s.user_id))
              ) as rank
         from scores s
        where s.user_id = $1 and s.game_slug = $2`,
      [viewerId, game],
    );
    const row = youResult.rows[0];
    if (row) you = { rank: Number(row.rank), value: Number(row.value) };
  }

  const entries = entriesResult.rows.map((row) => ({
    rank: Number(row.rank),
    name: row.name,
    image: safeLeaderboardAvatar(row.image),
    value: Number(row.value),
    isMe: viewerId !== null && row.userId === viewerId,
  }));

  return {
    configured: true,
    game,
    entries,
    totalPlayers: Number(totalResult.rows[0]?.total ?? 0),
    you,
  };
}

export async function fetchUserScores(pool: Pool, userId: string): Promise<UserScoreSummary[]> {
  const result = await pool.query<{
    game: GameSlug;
    value: number;
    rank: number;
    total: number;
  }>(
    `select s.game_slug as game,
            s.value,
            (select count(*)::int + 1
               from scores o
              where o.game_slug = s.game_slug
                and (o.value > s.value
                  or (o.value = s.value and o.updated_at < s.updated_at)
                  or (o.value = s.value and o.updated_at = s.updated_at and o.user_id < s.user_id))
            ) as rank,
            (select count(*)::int from scores o where o.game_slug = s.game_slug) as total
       from scores s
      where s.user_id = $1
      order by s.game_slug`,
    [userId],
  );

  return result.rows.map((row) => ({
    game: row.game,
    value: Number(row.value),
    rank: Number(row.rank),
    totalPlayers: Number(row.total),
  }));
}

export async function submitUserScore(
  pool: Pool,
  userId: string,
  game: GameSlug,
  value: number,
): Promise<ScoreSubmission> {
  const upsert = await pool.query(
    `insert into scores (user_id, game_slug, value, updated_at)
     values ($1, $2, $3, now())
     on conflict (user_id, game_slug) do update
       set value = excluded.value, updated_at = now()
       where excluded.value > scores.value`,
    [userId, game, value],
  );

  const summary = await pool.query<YouRow & { total: number }>(
    `select s.value,
            (select count(*)::int + 1
               from scores o
              where o.game_slug = s.game_slug
                and (o.value > s.value
                  or (o.value = s.value and o.updated_at < s.updated_at)
                  or (o.value = s.value and o.updated_at = s.updated_at and o.user_id < s.user_id))
            ) as rank,
            (select count(*)::int from scores o where o.game_slug = s.game_slug) as total
       from scores s
      where s.user_id = $1 and s.game_slug = $2`,
    [userId, game],
  );
  const row = summary.rows[0];
  if (!row) {
    throw new Error('Score was not persisted');
  }

  return {
    improved: (upsert.rowCount ?? 0) > 0,
    best: Number(row.value),
    rank: Number(row.rank),
    totalPlayers: Number(row.total),
  };
}
