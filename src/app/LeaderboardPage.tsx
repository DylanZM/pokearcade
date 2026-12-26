import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowClockwiseIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  CircleNotchIcon,
  SignInIcon,
  TrophyIcon,
  UserCircleIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';
import SiteHeader from '@/components/site/SiteHeader';
import SocialAuthButtons, {
  hasProvider,
  useAuthProviders,
} from '@/components/auth/SocialAuthButtons';
import { DEFAULT_GAME, GAMES, gameMeta, type GameSlug } from '@/app/games';
import { RECORD_META, formatRecordValue } from '@/app/gameScores';
import { useLocalScores } from '@/app/useLocalScores';
import { useLaunchNavigation } from '@/app/useLaunchNavigation';
import { authClient } from '@/lib/auth-client';
import { isScoreGameSlug } from '@/lib/gameRules';
import {
  fetchLeaderboard,
  fetchMyScores,
  type LeaderboardEntry,
  type LeaderboardResponse,
  type UserScoreSummary,
} from '@/lib/leaderboardApi';
import { SCORES_SYNCED_EVENT, syncLocalRecords } from '@/lib/scoreSync';

const TAB_LABELS: Record<GameSlug, string> = {
  'higher-or-lower': 'Higher or Lower',
  'whos-that-pokemon': 'Who’s That?',
  impostor: 'Impostor',
  'type-quiz': 'Type Quiz',
  'stat-stack': 'Stat Stack',
  pokedoku: 'Pokédoku',
  'poke-dive': 'Poké Dive',
};

type BoardState =
  | { status: 'loading' }
  | { status: 'ready'; data: LeaderboardResponse }
  | { status: 'error'; message: string };

type SyncState =
  | { kind: 'idle' }
  | { kind: 'syncing' }
  | { kind: 'done'; message: string }
  | { kind: 'error'; message: string };

function initialOf(name: string): string {
  const first = Array.from(name.trim())[0];
  return first ? first.toUpperCase() : '?';
}

function readInitialGame(): GameSlug {
  if (typeof window === 'undefined') return DEFAULT_GAME;
  const param = new URLSearchParams(window.location.search).get('game');
  return isScoreGameSlug(param) ? param : DEFAULT_GAME;
}

function RankBadge({ rank }: { rank: number }) {
  return (
    <span
      className={`scoreboard-rank ${rank <= 3 ? `scoreboard-rank--${rank}` : ''}`}
      aria-label={`Rank ${rank}`}
    >
      {rank}
    </span>
  );
}

function LeaderboardRow({ entry, game }: { entry: LeaderboardEntry; game: GameSlug }) {
  const delay = Math.min(entry.rank - 1, 11) * 28;
  return (
    <tr
      className={`scoreboard-row ${entry.isMe ? 'is-me' : ''} ${
        entry.rank <= 3 ? `is-podium is-podium-${entry.rank}` : ''
      }`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <td className="scoreboard-cell scoreboard-cell--rank">
        <RankBadge rank={entry.rank} />
      </td>
      <td className="scoreboard-cell scoreboard-cell--player">
        <div className="scoreboard-player-cell">
          <span className="scoreboard-avatar" aria-hidden="true">
            {entry.image ? (
              <img src={entry.image} alt="" referrerPolicy="no-referrer" loading="lazy" />
            ) : (
              initialOf(entry.name)
            )}
          </span>
          <span className="scoreboard-player">
            <span className="scoreboard-player__name">{entry.name}</span>
            {entry.isMe && <span className="scoreboard-you">You</span>}
          </span>
        </div>
      </td>
      <td className="scoreboard-cell scoreboard-cell--value">
        <span className="scoreboard-value">{formatRecordValue(game, entry.value)}</span>
      </td>
    </tr>
  );
}

export default function LeaderboardPage() {
  useEffect(() => {
    document.title = 'Leaderboard · PokéArcade';
  }, []);

  const [activeGame, setActiveGame] = useState<GameSlug>(readInitialGame);
  const [board, setBoard] = useState<BoardState>({ status: 'loading' });
  const [refreshTick, setRefreshTick] = useState(0);
  const [myScores, setMyScores] = useState<UserScoreSummary[] | null>(null);
  const [syncState, setSyncState] = useState<SyncState>({ kind: 'idle' });

  const local = useLocalScores();
  const providers = useAuthProviders();
  const { launching, launch } = useLaunchNavigation();
  const { data: session } = authClient.useSession();
  const user = session?.user;
  const userId = user?.id ?? null;

  const game = gameMeta(activeGame);
  const meta = RECORD_META[activeGame];
  const GameIcon = game.icon;
  const boardPath = `/leaderboard?game=${activeGame}`;

  const selectGame = (slug: GameSlug) => {
    if (slug === activeGame) return;
    setActiveGame(slug);
    setSyncState({ kind: 'idle' });
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('game', slug);
      window.history.replaceState(window.history.state, '', url);
    }
  };

  // Reload the selected table whenever the game, viewer or a score changes.
  useEffect(() => {
    const controller = new AbortController();
    setBoard({ status: 'loading' });
    fetchLeaderboard(activeGame, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setBoard({ status: 'ready', data });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          error instanceof Error && error.message === 'database_unavailable'
            ? 'The global leaderboard is not responding right now.'
            : 'Could not load the global leaderboard. Check your connection and try again.';
        setBoard({ status: 'error', message });
      });
    return () => controller.abort();
  }, [activeGame, userId, refreshTick]);

  useEffect(() => {
    const onSynced = () => setRefreshTick((tick) => tick + 1);
    window.addEventListener(SCORES_SYNCED_EVENT, onSynced);
    return () => window.removeEventListener(SCORES_SYNCED_EVENT, onSynced);
  }, []);

  useEffect(() => {
    if (!user) {
      setMyScores(null);
      return;
    }
    const controller = new AbortController();
    fetchMyScores(controller.signal)
      .then((next) => {
        if (!controller.signal.aborted) setMyScores(next);
      })
      .catch(() => {
        // The banner is optional; keep the board usable if this fails.
      });
    return () => controller.abort();
  }, [userId, refreshTick]);

  const localBest = useMemo(() => {
    if (!local) return null;
    return local.records[meta.key];
  }, [local, meta.key]);

  const unsyncedGames = useMemo(() => {
    if (!user || !local || !myScores) return [];
    const cloud = new Map(myScores.map((score) => [score.game, score.value]));
    return GAMES.filter((candidate) => {
      const localValue = local.records[RECORD_META[candidate.slug].key];
      return localValue > (cloud.get(candidate.slug) ?? 0);
    });
  }, [user, local, myScores]);

  const handleSync = async () => {
    if (syncState.kind === 'syncing') return;
    setSyncState({ kind: 'syncing' });
    const result = await syncLocalRecords();
    if (result.total === 0) {
      setSyncState({ kind: 'done', message: 'There are no local records to sync yet.' });
    } else if (result.failed > 0) {
      setSyncState({
        kind: 'error',
        message: `Synced ${result.uploaded} of ${result.total} records. ${result.failed} failed — try again.`,
      });
    } else {
      setSyncState({
        kind: 'done',
        message: `Synced ${result.uploaded} local ${
          result.uploaded === 1 ? 'record' : 'records'
        } to your account.`,
      });
    }
    setRefreshTick((tick) => tick + 1);
  };

  const readyData = board.status === 'ready' ? board.data : null;
  const configured = board.status !== 'ready' || board.data.configured;
  const entries = readyData?.entries ?? [];
  const totalPlayers = readyData?.totalPlayers ?? 0;
  const you = readyData?.you ?? null;
  const yourValue = user ? (you?.value ?? null) : (localBest ?? null);

  return (
    <>
      <SiteHeader />

      <main id="main" className="leaderboard-page">
        <section className="leader-hero">
          <div className="mx-auto max-w-[1180px] px-5 pt-10 pb-7 sm:px-8 sm:pb-8 lg:pt-14">
            <div className="leader-hero__grid">
              <div className="animate-fade-up">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="chip leader-chip">
                    <TrophyIcon size={14} weight="fill" aria-hidden="true" />
                    Global league
                  </span>
                  <span className="pixel-label text-ink-faint">
                    Registered players only · Best run per game
                  </span>
                </div>

                <h1 className="font-display text-ink mt-4 max-w-2xl text-5xl leading-[0.9] font-extrabold tracking-tight sm:text-6xl lg:text-[4.5rem]">
                  The <span className="leader-highlight">global</span> leaderboard.
                </h1>

                <p className="text-ink-soft mt-5 max-w-xl text-base leading-relaxed sm:text-lg">
                  One table, seven cabinets. Switch games above the board to see the best registered
                  runs — guests can watch every table, but only signed-in players hold a rank.
                </p>

                <dl className="leader-hero__stats">
                  <div>
                    <dt className="pixel-label text-ink-faint">Players ranked</dt>
                    <dd className="leader-hero__stat-value">
                      {board.status === 'loading' ? (
                        <span className="skeleton inline-block h-8 w-14 align-middle" />
                      ) : (
                        totalPlayers
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="pixel-label text-ink-faint">
                      {user ? 'Your best' : 'Your local best'}
                    </dt>
                    <dd className="leader-hero__stat-value">
                      {board.status === 'loading' && user ? (
                        <span className="skeleton inline-block h-8 w-20 align-middle" />
                      ) : yourValue !== null ? (
                        formatRecordValue(activeGame, yourValue)
                      ) : (
                        <span className="leader-hero__stat-muted">—</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="pixel-label text-ink-faint">Your rank</dt>
                    <dd className="leader-hero__stat-value">
                      {user ? (
                        board.status === 'loading' ? (
                          <span className="skeleton inline-block h-8 w-16 align-middle" />
                        ) : you ? (
                          `#${you.rank}`
                        ) : (
                          <span className="leader-hero__stat-muted">Unranked</span>
                        )
                      ) : (
                        <span className="leader-hero__stat-muted">Guest</span>
                      )}
                    </dd>
                  </div>
                </dl>
              </div>

              <aside
                className="leader-account-card animate-fade-up"
                style={{ animationDelay: '90ms' }}
                aria-label="Your player status"
              >
                {user ? (
                  <>
                    <div className="leader-account-card__identity">
                      <span className="auth-avatar auth-avatar--lg" aria-hidden="true">
                        {user.image ? (
                          <img src={user.image} alt="" referrerPolicy="no-referrer" />
                        ) : (
                          <UserCircleIcon size={32} weight="bold" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <span className="pixel-label text-ink-faint">Ranked player</span>
                        <p className="leader-account-card__name">{user.name}</p>
                      </div>
                    </div>
                    <p className="leader-account-card__copy">
                      Your best run for {game.title} is{' '}
                      <strong>
                        {you ? formatRecordValue(activeGame, you.value) : 'not posted yet'}
                      </strong>
                      {you ? `, ranked #${you.rank} of ${totalPlayers}.` : '.'}
                    </p>
                    <Link to="/account" className="btn btn-sun btn-sm leader-account-card__cta">
                      Account settings
                      <ArrowRightIcon size={15} weight="bold" aria-hidden="true" />
                    </Link>
                  </>
                ) : (
                  <>
                    <div className="leader-account-card__identity">
                      <span className="auth-avatar auth-avatar--lg" aria-hidden="true">
                        <SignInIcon size={28} weight="bold" />
                      </span>
                      <div className="min-w-0">
                        <span className="pixel-label text-ink-faint">Playing as guest</span>
                        <p className="leader-account-card__name">You’re watching the board</p>
                      </div>
                    </div>
                    <p className="leader-account-card__copy">
                      Local records stay in this browser. Sign in with Google or email to post your
                      best runs and appear in the table.
                    </p>
                    {providers === null ? (
                      <div className="auth-card-loading" aria-busy="true">
                        <span className="skeleton inline-block h-10 w-full" />
                      </div>
                    ) : providers.configured &&
                      (hasProvider(providers.providers) || providers.emailPassword) ? (
                      <>
                        {hasProvider(providers.providers) && (
                          <SocialAuthButtons
                            providers={providers.providers}
                            callbackURL={boardPath}
                            errorCallbackURL={`/login?next=${encodeURIComponent(boardPath)}&error=oauth`}
                            compact
                            labels={{
                              google: 'Sign in with Google',
                            }}
                          />
                        )}
                        {providers.emailPassword && (
                          <Link
                            to={`/login?next=${encodeURIComponent(boardPath)}`}
                            className="leader-account-card__email-link"
                          >
                            {hasProvider(providers.providers)
                              ? 'Or sign in with email'
                              : 'Sign in with email'}
                            <ArrowRightIcon size={14} weight="bold" aria-hidden="true" />
                          </Link>
                        )}
                      </>
                    ) : (
                      <Link to="/login" className="btn btn-sun btn-sm leader-account-card__cta">
                        Sign in
                        <ArrowRightIcon size={15} weight="bold" aria-hidden="true" />
                      </Link>
                    )}
                  </>
                )}
              </aside>
            </div>
          </div>
        </section>

        <section className="leaderboard-board" aria-labelledby="leaderboard-title">
          {/* Scoreboard enters after the hero; its rows stagger in as data arrives. */}
          <div className="mx-auto max-w-[1180px] px-5 pb-12 sm:px-8 lg:pb-16">
            <div
              className={`scoreboard game-theme-${game.theme} animate-fade-up`}
              style={{ animationDelay: '140ms' }}
            >
              <div className="scoreboard__top">
                <div className="scoreboard__heading">
                  <span className="pixel-label text-ink-faint">Choose a cabinet</span>
                  <h2 id="leaderboard-title" className="scoreboard__title">
                    {game.title}
                  </h2>
                  <p className="scoreboard__sub">
                    Ranked by <strong>{meta.label}</strong> · Top 100 · one best run per registered
                    player
                  </p>
                </div>
                <span className="scoreboard__metric">
                  <span className="scoreboard__metric-icon" aria-hidden="true">
                    <GameIcon size={20} weight="bold" />
                  </span>
                  <span>
                    <span className="pixel-label">Metric</span>
                    <strong>{meta.label}</strong>
                  </span>
                </span>
              </div>

              <div className="scoreboard__games" role="tablist" aria-label="Choose a game">
                {GAMES.map((tabGame) => {
                  const Icon = tabGame.icon;
                  const active = tabGame.slug === activeGame;
                  return (
                    <button
                      key={tabGame.slug}
                      type="button"
                      role="tab"
                      id={`tab-${tabGame.slug}`}
                      aria-selected={active}
                      aria-controls="scoreboard-panel"
                      tabIndex={active ? 0 : -1}
                      onClick={() => selectGame(tabGame.slug)}
                      onKeyDown={(event) => {
                        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
                        event.preventDefault();
                        const index = GAMES.findIndex((item) => item.slug === activeGame);
                        const delta = event.key === 'ArrowRight' ? 1 : -1;
                        const next = GAMES[(index + delta + GAMES.length) % GAMES.length];
                        selectGame(next.slug);
                        document.getElementById(`tab-${next.slug}`)?.focus();
                      }}
                      className={`scoreboard__tab ${active ? 'is-active' : ''}`}
                      style={{ '--tab-accent': tabGame.hex } as CSSProperties}
                    >
                      <span className="scoreboard__tab-icon" aria-hidden="true">
                        <Icon size={17} weight="bold" />
                      </span>
                      <span>{TAB_LABELS[tabGame.slug]}</span>
                    </button>
                  );
                })}
              </div>

              <div
                id="scoreboard-panel"
                role="tabpanel"
                aria-labelledby={`tab-${activeGame}`}
                className="scoreboard__panel"
              >
                {board.status === 'error' ? (
                  <div className="scoreboard-state scoreboard-state--error" role="alert">
                    <WarningCircleIcon size={34} weight="bold" aria-hidden="true" />
                    <h3>Scoreboard offline</h3>
                    <p>{board.message}</p>
                    <button
                      type="button"
                      className="btn btn-sm bg-surface"
                      onClick={() => setRefreshTick((tick) => tick + 1)}
                    >
                      <ArrowClockwiseIcon size={15} weight="bold" aria-hidden="true" />
                      Try again
                    </button>
                  </div>
                ) : (
                  <div className="scoreboard__table-scroll">
                    <table className="scoreboard-table">
                      <caption className="sr-only">
                        Global leaderboard for {game.title}, ranked by {meta.label}
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col" className="scoreboard-th scoreboard-th--rank">
                            #
                          </th>
                          <th scope="col" className="scoreboard-th">
                            Player
                          </th>
                          <th scope="col" className="scoreboard-th scoreboard-th--value">
                            {meta.label}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {board.status === 'loading' &&
                          Array.from({ length: 6 }, (_, index) => (
                            <tr key={`loading-${index}`} className="scoreboard-row is-loading">
                              <td className="scoreboard-cell scoreboard-cell--rank">
                                <span className="skeleton inline-block h-8 w-8 rounded-lg" />
                              </td>
                              <td className="scoreboard-cell scoreboard-cell--player">
                                <div className="scoreboard-player-cell">
                                  <span className="skeleton inline-block h-9 w-9 shrink-0 rounded-full" />
                                  <span
                                    className="skeleton inline-block h-5"
                                    style={{ width: `${38 + ((index * 13) % 28)}%` }}
                                  />
                                </div>
                              </td>
                              <td className="scoreboard-cell scoreboard-cell--value">
                                <span className="skeleton inline-block h-6 w-20" />
                              </td>
                            </tr>
                          ))}
                        {board.status === 'ready' &&
                          entries.map((entry) => (
                            <LeaderboardRow
                              key={`${entry.rank}-${entry.name}`}
                              entry={entry}
                              game={activeGame}
                            />
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {board.status === 'ready' && entries.length === 0 && (
                  <div className="scoreboard-state scoreboard-empty">
                    <span className="scoreboard-empty__icon" aria-hidden="true">
                      <TrophyIcon size={34} weight="bold" />
                    </span>
                    <h3>
                      {configured
                        ? 'No runs on this cabinet yet.'
                        : 'The global board is not connected yet.'}
                    </h3>
                    <p>
                      {configured
                        ? user
                          ? `Play ${game.title} to claim first place on the board.`
                          : `Be the first registered player to set a mark in ${game.title}.`
                        : 'The global leaderboard is unavailable right now. Check back soon.'}
                    </p>
                    {configured ? (
                      <Link
                        to={`/games/${activeGame}`}
                        onClick={(event) =>
                          launch(event, `/games/${activeGame}`, `leader-empty-${activeGame}`)
                        }
                        aria-busy={
                          launching === `leader-empty-${activeGame}` ||
                          launching === `leader-play-${activeGame}` ||
                          undefined
                        }
                        className={`btn btn-primary btn-sm ${
                          launching === `leader-empty-${activeGame}` ? 'is-launching' : ''
                        }`}
                      >
                        Play {game.title}
                        <ArrowRightIcon size={15} weight="bold" aria-hidden="true" />
                      </Link>
                    ) : null}
                  </div>
                )}

                {board.status === 'ready' && entries.length > 0 && (
                  <div className="scoreboard__foot">
                    {user ? (
                      you ? (
                        <>
                          <span>
                            You are <strong>#{you.rank}</strong> of {totalPlayers} with{' '}
                            <strong>{formatRecordValue(activeGame, you.value)}</strong>.
                          </span>
                          {you.rank > 100 && (
                            <span className="scoreboard__foot-note">
                              Only the top 100 are shown in the table.
                            </span>
                          )}
                        </>
                      ) : (
                        <span>
                          You haven’t posted a {game.title} score yet. Finish a run to enter the
                          board.
                        </span>
                      )
                    ) : (
                      <>
                        <span>
                          Guests can watch every table. Sign in to post scores and hold a rank.
                        </span>
                        <Link to="/login" className="btn btn-sun btn-sm scoreboard__foot-cta">
                          Sign in to rank
                          <ArrowRightIcon size={15} weight="bold" aria-hidden="true" />
                        </Link>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            {user && unsyncedGames.length > 0 && (
              <div className="leader-sync" role="region" aria-label="Sync local records">
                <div className="leader-sync__copy">
                  <strong>
                    {unsyncedGames.length} local{' '}
                    {unsyncedGames.length === 1 ? 'record is' : 'records are'} higher than your
                    account.
                  </strong>
                  <p>Send the personal bests saved in this browser to the global board.</p>
                </div>
                <button
                  type="button"
                  className={`btn btn-sun btn-sm leader-sync__btn ${
                    syncState.kind === 'syncing' ? 'is-launching' : ''
                  }`}
                  onClick={() => void handleSync()}
                  disabled={syncState.kind === 'syncing'}
                  aria-busy={syncState.kind === 'syncing' || undefined}
                >
                  {syncState.kind === 'syncing' ? (
                    <CircleNotchIcon
                      size={16}
                      weight="bold"
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <ArrowClockwiseIcon size={16} weight="bold" aria-hidden="true" />
                  )}
                  {syncState.kind === 'syncing' ? 'Syncing…' : 'Sync local records'}
                </button>
              </div>
            )}

            {syncState.kind === 'done' && (
              <p className="leader-sync__feedback leader-sync__feedback--ok" role="status">
                <CheckCircleIcon size={16} weight="bold" aria-hidden="true" />
                {syncState.message}
              </p>
            )}
            {syncState.kind === 'error' && (
              <p className="leader-sync__feedback leader-sync__feedback--error" role="alert">
                <WarningCircleIcon size={16} weight="bold" aria-hidden="true" />
                {syncState.message}
              </p>
            )}

            <div className="leader-foot">
              <p>
                Only registered players appear here. Guest records stay in this browser — sign in
                and sync them whenever you want a rank.
              </p>
              <Link
                to="/games"
                onClick={(event) => launch(event, '/games', 'leader-back')}
                aria-busy={launching === 'leader-back' || undefined}
                className={`btn btn-sun btn-sm shrink-0 ${
                  launching === 'leader-back' ? 'is-launching' : ''
                }`}
              >
                Back to all games
                <ArrowRightIcon size={15} weight="bold" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
