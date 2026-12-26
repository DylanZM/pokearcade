import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type SubmitEvent,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowClockwiseIcon,
  ArrowRightIcon,
  CameraIcon,
  CheckCircleIcon,
  CircleNotchIcon,
  SignOutIcon,
  TrashIcon,
  TrophyIcon,
  UserCircleIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';
import SiteHeader from '@/components/site/SiteHeader';
import SocialAuthButtons, { useAuthProviders } from '@/components/auth/SocialAuthButtons';
import EmailPasswordForm from '@/components/auth/EmailPasswordForm';
import { GAMES, type GameSlug } from '@/app/games';
import { RECORD_META, formatRecordValue } from '@/app/gameScores';
import { useLocalScores } from '@/app/useLocalScores';
import { AVATAR_FILE_HINT } from '@/lib/avatar';
import { createAvatarDataUrl } from '@/lib/avatarFile';
import { authClient } from '@/lib/auth-client';
import { DISPLAY_NAME_HINT, validateDisplayName } from '@/lib/displayName';
import {
  fetchMyScores,
  updateDisplayName,
  updateProfileImage,
  type UserScoreSummary,
} from '@/lib/leaderboardApi';
import { SCORES_SYNCED_EVENT, syncLocalRecords } from '@/lib/scoreSync';

type NameStatus =
  | { kind: 'idle' }
  | { kind: 'saving' }
  | { kind: 'saved'; message: string }
  | { kind: 'error'; message: string };

type SyncStatus =
  | { kind: 'idle' }
  | { kind: 'syncing' }
  | { kind: 'done'; message: string }
  | { kind: 'error'; message: string };

type PhotoStatus =
  | { kind: 'idle' }
  | { kind: 'saving' }
  | { kind: 'saved'; message: string }
  | { kind: 'error'; message: string };

function AccountGate({ providersReady }: { providersReady: ReturnType<typeof useAuthProviders> }) {
  const hasSocial = Boolean(
    providersReady &&
    (providersReady.providers.google ||
      providersReady.providers.discord ||
      providersReady.disabledProviders.google ||
      providersReady.disabledProviders.discord),
  );
  return (
    <section className="account-card account-gate animate-fade-up">
      <span className="auth-avatar auth-avatar--lg" aria-hidden="true">
        <UserCircleIcon size={34} weight="bold" />
      </span>
      <h2 className="font-display text-ink mt-3 text-3xl leading-tight font-extrabold">
        Sign in to open your player card.
      </h2>
      <p className="text-ink-soft mt-2 max-w-md text-sm leading-relaxed sm:text-base">
        Accounts keep your best scores on the global leaderboard and sync them across devices. You
        can keep playing as a guest at any time.
      </p>
      <div className="mt-5 w-full max-w-md">
        {providersReady === null ? (
          <div className="auth-card-loading" aria-busy="true">
            <span className="skeleton inline-block h-11 w-full" />
            <span className="skeleton mt-3 inline-block h-11 w-full" />
          </div>
        ) : !providersReady.configured ? (
          <p className="auth-note auth-note--warn" role="status">
            Accounts are unavailable right now. Guests can still play and keep records in this
            browser.
          </p>
        ) : (
          <>
            {hasSocial && (
              <SocialAuthButtons
                providers={providersReady.providers}
                disabledProviders={providersReady.disabledProviders}
                callbackURL="/account"
                errorCallbackURL="/login?next=%2Faccount&error=oauth"
              />
            )}
            {providersReady.emailPassword && (
              <>
                {hasSocial && (
                  <div className="auth-divider">
                    <span>or use email</span>
                  </div>
                )}
                <EmailPasswordForm next="/account" />
              </>
            )}
          </>
        )}
      </div>
      <Link to="/leaderboard" className="btn bg-surface mt-5">
        Back to leaderboard
        <ArrowRightIcon size={15} weight="bold" aria-hidden="true" />
      </Link>
    </section>
  );
}

export default function AccountPage() {
  useEffect(() => {
    document.title = 'Account · PokéArcade';
  }, []);

  const navigate = useNavigate();
  const { data: session, isPending, refetch } = authClient.useSession();
  const providers = useAuthProviders();
  const local = useLocalScores();
  const user = session?.user;
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [nameStatus, setNameStatus] = useState<NameStatus>({ kind: 'idle' });
  const [photoOverride, setPhotoOverride] = useState<string | null | undefined>(undefined);
  const [photoStatus, setPhotoStatus] = useState<PhotoStatus>({ kind: 'idle' });
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({ kind: 'idle' });
  const [scores, setScores] = useState<UserScoreSummary[] | null>(null);
  const [scoresError, setScoresError] = useState<string | null>(null);
  const [scoresLoading, setScoresLoading] = useState(false);
  const [scoresTick, setScoresTick] = useState(0);
  const [signingOut, setSigningOut] = useState(false);

  const avatarSrc = photoOverride !== undefined ? photoOverride : (user?.image ?? null);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setNameStatus({ kind: 'idle' });
    }
    setPhotoOverride(undefined);
    setPhotoStatus({ kind: 'idle' });
  }, [user?.id]);

  useEffect(() => {
    const onSynced = () => setScoresTick((tick) => tick + 1);
    window.addEventListener(SCORES_SYNCED_EVENT, onSynced);
    return () => window.removeEventListener(SCORES_SYNCED_EVENT, onSynced);
  }, []);

  const loadScores = useCallback((signal?: AbortSignal) => {
    setScoresLoading(true);
    setScoresError(null);
    fetchMyScores(signal)
      .then((next) => {
        if (signal?.aborted) return;
        setScores(next);
      })
      .catch(() => {
        if (signal?.aborted) return;
        setScoresError('Could not load your global scores. Try again in a moment.');
      })
      .finally(() => {
        if (!signal?.aborted) setScoresLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!user) {
      setScores(null);
      return;
    }
    const controller = new AbortController();
    loadScores(controller.signal);
    return () => controller.abort();
  }, [user?.id, scoresTick, loadScores]);

  const localRows = useMemo(() => {
    if (!local) return null;
    return GAMES.map((game) => ({
      game,
      value: local.records[RECORD_META[game.slug].key],
    })).filter((row) => row.value > 0);
  }, [local]);

  const cloudByGame = useMemo(() => {
    const map = new Map<GameSlug, UserScoreSummary>();
    for (const score of scores ?? []) map.set(score.game, score);
    return map;
  }, [scores]);

  const handleSaveName = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = validateDisplayName(name);
    if (!cleaned) {
      setNameStatus({ kind: 'error', message: DISPLAY_NAME_HINT });
      return;
    }
    setNameStatus({ kind: 'saving' });
    const result = await updateDisplayName(cleaned);
    if (!result.ok) {
      setNameStatus({
        kind: 'error',
        message: result.message ?? 'Could not update your display name. Try again.',
      });
      return;
    }
    setName(result.name);
    setNameStatus({ kind: 'saved', message: 'Display name updated.' });
    await refetch();
    setScoresTick((tick) => tick + 1);
  };

  const handlePhotoFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file || photoStatus.kind === 'saving') return;

    setPhotoStatus({ kind: 'saving' });
    const prepared = await createAvatarDataUrl(file);
    if (!prepared.ok) {
      setPhotoStatus({ kind: 'error', message: prepared.message });
      return;
    }

    const previous = photoOverride;
    setPhotoOverride(prepared.dataUrl);
    const result = await updateProfileImage(prepared.dataUrl);
    if (!result.ok) {
      setPhotoOverride(previous);
      setPhotoStatus({
        kind: 'error',
        message: result.message ?? 'Could not update your photo. Try again.',
      });
      return;
    }

    setPhotoOverride(result.image);
    setPhotoStatus({ kind: 'saved', message: 'Profile photo updated.' });
    await refetch();
  };

  const handleRemovePhoto = async () => {
    if (photoStatus.kind === 'saving' || !avatarSrc) return;

    const previous = photoOverride;
    setPhotoStatus({ kind: 'saving' });
    setPhotoOverride(null);
    const result = await updateProfileImage(null);
    if (!result.ok) {
      setPhotoOverride(previous);
      setPhotoStatus({
        kind: 'error',
        message: result.message ?? 'Could not remove your photo. Try again.',
      });
      return;
    }

    setPhotoOverride(null);
    setPhotoStatus({ kind: 'saved', message: 'Profile photo removed.' });
    await refetch();
  };

  const handleSync = async () => {
    if (syncStatus.kind === 'syncing') return;
    setSyncStatus({ kind: 'syncing' });
    const result = await syncLocalRecords();
    if (result.total === 0) {
      setSyncStatus({ kind: 'done', message: 'There are no local records to sync yet.' });
    } else if (result.failed > 0) {
      setSyncStatus({
        kind: 'error',
        message: `Synced ${result.uploaded} of ${result.total} records. ${result.failed} failed — try again.`,
      });
    } else {
      setSyncStatus({
        kind: 'done',
        message: `Synced ${result.uploaded} local ${
          result.uploaded === 1 ? 'record' : 'records'
        } to your account.`,
      });
    }
    setScoresTick((tick) => tick + 1);
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await authClient.signOut();
    } finally {
      setSigningOut(false);
      navigate('/');
    }
  };

  return (
    <>
      <SiteHeader />
      <main id="main" className="account-page">
        <div className="mx-auto max-w-[1120px] px-5 py-10 sm:px-8 lg:py-14">
          <div className="account-hero animate-fade-up">
            <span className="chip leader-chip">
              <TrophyIcon size={14} weight="fill" aria-hidden="true" />
              Player card
            </span>
            <h1 className="font-display text-ink mt-4 max-w-2xl text-5xl leading-[0.92] font-extrabold tracking-tight sm:text-6xl">
              Your <span className="leader-highlight">arcade</span> account.
            </h1>
            <p className="text-ink-soft mt-4 max-w-xl text-base leading-relaxed">
              Set your photo and leaderboard name, sync your local records and check where every
              cabinet ranks you.
            </p>
          </div>

          {isPending ? (
            <div className="account-card mt-8 max-w-xl" aria-busy="true">
              <span className="skeleton inline-block h-8 w-48" />
              <span className="skeleton mt-4 inline-block h-5 w-64" />
              <span className="skeleton mt-6 inline-block h-11 w-full" />
            </div>
          ) : !user ? (
            <div className="mt-8">
              <AccountGate providersReady={providers} />
            </div>
          ) : (
            <div className="account-grid mt-8">
              <div className="account-col">
                <section className="account-card animate-fade-up" aria-labelledby="profile-title">
                  <div className="account-profile">
                    <span className="auth-avatar auth-avatar--lg" aria-hidden="true">
                      {avatarSrc ? (
                        <img src={avatarSrc} alt="" referrerPolicy="no-referrer" />
                      ) : (
                        <UserCircleIcon size={34} weight="bold" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <h2
                        id="profile-title"
                        className="font-display text-ink text-2xl leading-tight font-extrabold"
                      >
                        {user.name}
                      </h2>
                      <p className="text-ink-soft truncate text-sm font-semibold">{user.email}</p>
                    </div>
                  </div>

                  <div className="account-photo">
                    <div className="account-photo__actions">
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        tabIndex={-1}
                        aria-hidden="true"
                        onChange={(event) => void handlePhotoFile(event)}
                      />
                      <button
                        type="button"
                        className="btn btn-sm bg-surface"
                        onClick={() => photoInputRef.current?.click()}
                        disabled={photoStatus.kind === 'saving'}
                        aria-busy={photoStatus.kind === 'saving' || undefined}
                      >
                        {photoStatus.kind === 'saving' ? (
                          <CircleNotchIcon
                            size={16}
                            weight="bold"
                            className="animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <CameraIcon size={16} weight="bold" aria-hidden="true" />
                        )}
                        {photoStatus.kind === 'saving'
                          ? 'Saving…'
                          : avatarSrc
                            ? 'Change photo'
                            : 'Add photo'}
                      </button>
                      {avatarSrc && (
                        <button
                          type="button"
                          className="btn btn-sm bg-surface"
                          onClick={() => void handleRemovePhoto()}
                          disabled={photoStatus.kind === 'saving'}
                        >
                          <TrashIcon size={16} weight="bold" aria-hidden="true" />
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="account-hint">{AVATAR_FILE_HINT}</p>
                    {photoStatus.kind === 'saved' && (
                      <p className="account-feedback account-feedback--ok" role="status">
                        <CheckCircleIcon size={16} weight="bold" aria-hidden="true" />
                        {photoStatus.message}
                      </p>
                    )}
                    {photoStatus.kind === 'error' && (
                      <p className="account-feedback account-feedback--error" role="alert">
                        <WarningCircleIcon size={16} weight="bold" aria-hidden="true" />
                        {photoStatus.message}
                      </p>
                    )}
                  </div>

                  <form className="account-form" onSubmit={handleSaveName} noValidate>
                    <label htmlFor="display-name" className="pixel-label text-ink-faint">
                      Leaderboard name
                    </label>
                    <div className="account-form__row">
                      <input
                        id="display-name"
                        name="display-name"
                        type="text"
                        value={name}
                        onChange={(event) => {
                          setName(event.target.value);
                          if (nameStatus.kind !== 'idle') setNameStatus({ kind: 'idle' });
                        }}
                        maxLength={24}
                        autoComplete="nickname"
                        aria-describedby="display-name-hint"
                        aria-invalid={nameStatus.kind === 'error' || undefined}
                        className="account-input"
                        placeholder="Your leaderboard name"
                      />
                      <button
                        type="submit"
                        className={`btn btn-primary btn-sm shrink-0 ${
                          nameStatus.kind === 'saving' ? 'is-launching' : ''
                        }`}
                        disabled={nameStatus.kind === 'saving'}
                        aria-busy={nameStatus.kind === 'saving' || undefined}
                      >
                        {nameStatus.kind === 'saving' ? (
                          <CircleNotchIcon
                            size={16}
                            weight="bold"
                            className="animate-spin"
                            aria-hidden="true"
                          />
                        ) : null}
                        {nameStatus.kind === 'saving' ? 'Saving…' : 'Save name'}
                      </button>
                    </div>
                    <p id="display-name-hint" className="account-hint">
                      Shown on the global leaderboard. 2–24 letters, numbers, spaces, dots, dashes
                      or underscores.
                    </p>
                    {nameStatus.kind === 'saved' && (
                      <p className="account-feedback account-feedback--ok" role="status">
                        <CheckCircleIcon size={16} weight="bold" aria-hidden="true" />
                        {nameStatus.message}
                      </p>
                    )}
                    {nameStatus.kind === 'error' && (
                      <p className="account-feedback account-feedback--error" role="alert">
                        <WarningCircleIcon size={16} weight="bold" aria-hidden="true" />
                        {nameStatus.message}
                      </p>
                    )}
                  </form>

                  <div className="account-card__foot">
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      disabled={signingOut}
                      aria-busy={signingOut || undefined}
                      className="btn btn-sm bg-surface account-signout"
                    >
                      <SignOutIcon size={16} weight="bold" aria-hidden="true" />
                      {signingOut ? 'Signing out…' : 'Sign out'}
                    </button>
                  </div>
                </section>

                <section
                  className="account-card animate-fade-up"
                  style={{ animationDelay: '110ms' }}
                  aria-labelledby="local-title"
                >
                  <div className="account-card__head">
                    <div>
                      <span className="pixel-label text-ink-faint">This browser</span>
                      <h2
                        id="local-title"
                        className="font-display text-ink mt-1 text-2xl leading-tight font-extrabold"
                      >
                        Local records
                      </h2>
                    </div>
                    <button
                      type="button"
                      className={`btn btn-sun btn-sm shrink-0 ${
                        syncStatus.kind === 'syncing' ? 'is-launching' : ''
                      }`}
                      onClick={() => void handleSync()}
                      disabled={syncStatus.kind === 'syncing' || localRows === null}
                      aria-busy={syncStatus.kind === 'syncing' || undefined}
                    >
                      {syncStatus.kind === 'syncing' ? (
                        <CircleNotchIcon
                          size={16}
                          weight="bold"
                          className="animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <ArrowClockwiseIcon size={16} weight="bold" aria-hidden="true" />
                      )}
                      {syncStatus.kind === 'syncing' ? 'Syncing…' : 'Sync local records'}
                    </button>
                  </div>
                  <p className="text-ink-soft mt-2 text-sm leading-relaxed">
                    Guest runs stay in this browser. Sync them once to send each personal best to
                    your account — the higher value is kept.
                  </p>

                  {localRows === null ? (
                    <div className="account-local-list" aria-busy="true">
                      <span className="skeleton inline-block h-9 w-full" />
                      <span className="skeleton inline-block h-9 w-full" />
                    </div>
                  ) : localRows.length === 0 ? (
                    <p className="account-empty">
                      No local records in this browser yet. Play a cabinet as a guest and your best
                      run will show up here.
                    </p>
                  ) : (
                    <ul className="account-local-list">
                      {localRows.map((row) => (
                        <li key={row.game.slug}>
                          <Link to={`/games/${row.game.slug}`} className="account-local-row">
                            <span className="account-local-row__name">{row.game.title}</span>
                            <span className="account-local-row__value">
                              {formatRecordValue(row.game.slug, row.value)}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}

                  {syncStatus.kind === 'done' && (
                    <p className="account-feedback account-feedback--ok" role="status">
                      <CheckCircleIcon size={16} weight="bold" aria-hidden="true" />
                      {syncStatus.message}
                    </p>
                  )}
                  {syncStatus.kind === 'error' && (
                    <p className="account-feedback account-feedback--error" role="alert">
                      <WarningCircleIcon size={16} weight="bold" aria-hidden="true" />
                      {syncStatus.message}
                    </p>
                  )}
                </section>
              </div>

              <section
                className="account-card account-card--scores animate-fade-up"
                style={{ animationDelay: '150ms' }}
                aria-labelledby="cloud-title"
              >
                <div className="account-card__head">
                  <div>
                    <span className="pixel-label text-ink-faint">Global leaderboard</span>
                    <h2
                      id="cloud-title"
                      className="font-display text-ink mt-1 text-2xl leading-tight font-extrabold"
                    >
                      Your ranks
                    </h2>
                  </div>
                  <Link to="/leaderboard" className="btn btn-sm bg-surface shrink-0">
                    Open board
                    <ArrowRightIcon size={15} weight="bold" aria-hidden="true" />
                  </Link>
                </div>

                {scoresError ? (
                  <div className="account-error" role="alert">
                    <p>{scoresError}</p>
                    <button
                      type="button"
                      className="btn btn-sm bg-surface"
                      onClick={() => loadScores()}
                    >
                      <ArrowClockwiseIcon size={15} weight="bold" aria-hidden="true" />
                      Retry
                    </button>
                  </div>
                ) : (
                  <div className="account-ranks">
                    <div className="account-ranks__head" aria-hidden="true">
                      <span>Game</span>
                      <span>Best</span>
                      <span>Rank</span>
                    </div>
                    {GAMES.map((game) => {
                      const cloud = cloudByGame.get(game.slug);
                      const GameIcon = game.icon;
                      return (
                        <div className="account-rank-row" key={game.slug}>
                          <Link
                            to={`/games/${game.slug}`}
                            className="account-rank-row__game"
                            aria-label={`Play ${game.title}`}
                          >
                            <span
                              className={`account-rank-row__icon game-theme-${game.theme}`}
                              aria-hidden="true"
                            >
                              <GameIcon size={17} weight="bold" />
                            </span>
                            <span className="min-w-0">
                              <span className="account-rank-row__title">{game.title}</span>
                              <span className="account-rank-row__metric">
                                {RECORD_META[game.slug].label}
                              </span>
                            </span>
                          </Link>
                          {scoresLoading && scores === null ? (
                            <>
                              <span className="skeleton inline-block h-6 w-16" />
                              <span className="skeleton inline-block h-6 w-20" />
                            </>
                          ) : cloud ? (
                            <>
                              <span className="account-rank-row__value">
                                {formatRecordValue(game.slug, cloud.value)}
                              </span>
                              <span className="account-rank-row__rank">
                                <strong>#{cloud.rank}</strong>
                                <span>of {cloud.totalPlayers}</span>
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="account-rank-row__none">—</span>
                              <span className="account-rank-row__none">Not ranked yet</span>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <p className="account-hint account-hint--foot">
                  Rankings update after each run. Best score per player counts once on each cabinet.
                </p>
              </section>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
