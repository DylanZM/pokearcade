import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type SubmitEvent,
} from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowClockwiseIcon,
  ArrowRightIcon,
  CameraIcon,
  CheckCircleIcon,
  CircleNotchIcon,
  GoogleLogoIcon,
  KeyIcon,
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
import { PASSWORD_HINT, validateNewPassword } from '@/lib/credentials';
import { DISPLAY_NAME_HINT, validateDisplayName } from '@/lib/displayName';
import {
  fetchAccountSecurity,
  fetchMyScores,
  saveAccountPassword,
  updateDisplayName,
  updateProfileImage,
  type AccountSecurity,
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

type PasswordStatus =
  | { kind: 'idle' }
  | { kind: 'saving' }
  | { kind: 'saved'; message: string }
  | { kind: 'error'; message: string };

type SecurityState =
  { kind: 'loading' } | { kind: 'ready'; security: AccountSecurity } | { kind: 'error' };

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
  const [searchParams] = useSearchParams();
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
  const [security, setSecurity] = useState<SecurityState>({ kind: 'loading' });
  const [securityTick, setSecurityTick] = useState(0);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<PasswordStatus>({ kind: 'idle' });
  const [linkingGoogle, setLinkingGoogle] = useState(false);
  const [linkError, setLinkError] = useState(() => searchParams.get('error') === 'link');
  const [signingOut, setSigningOut] = useState(false);

  const avatarSrc = photoOverride !== undefined ? photoOverride : (user?.image ?? null);
  const hasPassword = security.kind === 'ready' && security.security.hasPassword;
  const googleLinked = security.kind === 'ready' && security.security.providers.includes('google');

  useEffect(() => {
    if (user) {
      setName(user.name);
      setNameStatus({ kind: 'idle' });
    }
    setPhotoOverride(undefined);
    setPhotoStatus({ kind: 'idle' });
    setPasswordStatus({ kind: 'idle' });
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setLinkError(searchParams.get('error') === 'link');
  }, [user?.id]);

  useEffect(() => {
    if (!user) {
      setSecurity({ kind: 'loading' });
      return;
    }
    const controller = new AbortController();
    setSecurity({ kind: 'loading' });
    void fetchAccountSecurity(controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      if (result.ok) {
        setSecurity({ kind: 'ready', security: result.security });
      } else {
        setSecurity({ kind: 'error' });
      }
    });
    return () => controller.abort();
  }, [user?.id, securityTick]);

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

  const handleLinkGoogle = async () => {
    if (linkingGoogle) return;
    setLinkError(false);
    setLinkingGoogle(true);
    try {
      const result = await authClient.linkSocial({
        provider: 'google',
        callbackURL: '/account',
        errorCallbackURL: '/account?error=link',
      });
      if (result?.error) {
        setLinkError(true);
        setLinkingGoogle(false);
      }
    } catch {
      setLinkError(true);
      setLinkingGoogle(false);
    }
  };

  const handlePasswordSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (passwordStatus.kind === 'saving' || security.kind !== 'ready') return;

    if (security.security.hasPassword && !currentPassword) {
      setPasswordStatus({ kind: 'error', message: 'Enter your current password to change it.' });
      return;
    }
    if (!validateNewPassword(newPassword)) {
      setPasswordStatus({ kind: 'error', message: PASSWORD_HINT });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ kind: 'error', message: 'The new passwords do not match.' });
      return;
    }

    const wasSet = security.security.hasPassword;
    setPasswordStatus({ kind: 'saving' });
    const result = await saveAccountPassword({
      newPassword,
      currentPassword: wasSet ? currentPassword : undefined,
    });
    if (!result.ok) {
      setPasswordStatus({
        kind: 'error',
        message: result.message ?? 'Could not save your password. Try again.',
      });
      return;
    }

    setSecurity({ kind: 'ready', security: result.security });
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordStatus({
      kind: 'saved',
      message: wasSet
        ? 'Password updated. You can still sign in with your email and password.'
        : 'Password saved. You can now sign in with your email and password too.',
    });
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
              Set your photo and leaderboard name, choose how you sign in and check where every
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
                  style={{ animationDelay: '60ms' }}
                  aria-labelledby="security-title"
                >
                  <div className="account-card__head">
                    <div>
                      <span className="pixel-label text-ink-faint">Sign-in methods</span>
                      <h2
                        id="security-title"
                        className="font-display text-ink mt-1 text-2xl leading-tight font-extrabold"
                      >
                        Google & password
                      </h2>
                    </div>
                  </div>
                  <p className="text-ink-soft mt-2 text-sm leading-relaxed">
                    Use Google or your email and password to open this same account. Both keep your
                    ranks and records together.
                  </p>

                  {linkError && (
                    <p className="auth-note auth-note--error animate-fade-up" role="alert">
                      Google could not be connected. Use the Google account with the same email and
                      try again.
                    </p>
                  )}

                  {security.kind === 'loading' ? (
                    <div className="account-methods" aria-busy="true">
                      <div className="account-method">
                        <span className="skeleton inline-block size-10 rounded-xl" />
                        <span className="skeleton inline-block h-4 w-36" />
                      </div>
                      <div className="account-method">
                        <span className="skeleton inline-block size-10 rounded-xl" />
                        <span className="skeleton inline-block h-4 w-44" />
                      </div>
                    </div>
                  ) : security.kind === 'error' ? (
                    <div className="account-error" role="alert">
                      <p>Could not load your sign-in methods.</p>
                      <button
                        type="button"
                        className="btn btn-sm bg-surface"
                        onClick={() => setSecurityTick((tick) => tick + 1)}
                      >
                        <ArrowClockwiseIcon size={15} weight="bold" aria-hidden="true" />
                        Retry
                      </button>
                    </div>
                  ) : (
                    <div className="account-methods">
                      <div className="account-method">
                        <span
                          className="account-method__icon account-method__icon--google"
                          aria-hidden="true"
                        >
                          <GoogleLogoIcon size={20} weight="bold" />
                        </span>
                        <div className="account-method__copy">
                          <strong>Google</strong>
                          <span>
                            {googleLinked
                              ? `Connected as ${user.email}`
                              : 'Connect the Google account with this same email.'}
                          </span>
                        </div>
                        {googleLinked ? (
                          <span className="account-method__status account-method__status--on">
                            <CheckCircleIcon size={14} weight="bold" aria-hidden="true" />
                            Connected
                          </span>
                        ) : providers === null ? (
                          <span className="skeleton inline-block h-9 w-24 shrink-0" />
                        ) : providers.providers.google ? (
                          <button
                            type="button"
                            className="btn btn-sm bg-surface shrink-0"
                            onClick={() => void handleLinkGoogle()}
                            disabled={linkingGoogle}
                            aria-busy={linkingGoogle || undefined}
                          >
                            {linkingGoogle ? (
                              <CircleNotchIcon
                                size={15}
                                weight="bold"
                                className="animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <GoogleLogoIcon size={15} weight="bold" aria-hidden="true" />
                            )}
                            {linkingGoogle ? 'Opening…' : 'Connect'}
                          </button>
                        ) : (
                          <span className="account-method__status">Unavailable</span>
                        )}
                      </div>

                      <div className="account-method account-method--password">
                        <div className="account-method__row">
                          <span className="account-method__icon" aria-hidden="true">
                            <KeyIcon size={20} weight="bold" />
                          </span>
                          <div className="account-method__copy">
                            <strong>Email & password</strong>
                            <span>{user.email}</span>
                          </div>
                          <span
                            className={`account-method__status ${
                              hasPassword ? 'account-method__status--on' : ''
                            }`}
                          >
                            {hasPassword ? 'Ready' : 'Not set'}
                          </span>
                        </div>
                        <p className="account-hint">
                          {hasPassword
                            ? 'Change your password here. Use your email and password on the sign-in page.'
                            : 'Add a password to sign in with your email too, even if you first joined with Google.'}
                        </p>
                        <form
                          className="account-password-form"
                          onSubmit={(event) => void handlePasswordSubmit(event)}
                          noValidate
                        >
                          {hasPassword && (
                            <div className="account-password-form__field">
                              <label
                                htmlFor="account-current-password"
                                className="pixel-label text-ink-faint"
                              >
                                Current password
                              </label>
                              <input
                                id="account-current-password"
                                name="current-password"
                                type="password"
                                value={currentPassword}
                                onChange={(event) => {
                                  setCurrentPassword(event.target.value);
                                  if (passwordStatus.kind !== 'idle') {
                                    setPasswordStatus({ kind: 'idle' });
                                  }
                                }}
                                autoComplete="current-password"
                                placeholder="Your current password"
                                className="account-input"
                              />
                            </div>
                          )}
                          <div className="account-password-form__grid">
                            <div className="account-password-form__field">
                              <label
                                htmlFor="account-new-password"
                                className="pixel-label text-ink-faint"
                              >
                                New password
                              </label>
                              <input
                                id="account-new-password"
                                name="new-password"
                                type="password"
                                value={newPassword}
                                onChange={(event) => {
                                  setNewPassword(event.target.value);
                                  if (passwordStatus.kind !== 'idle') {
                                    setPasswordStatus({ kind: 'idle' });
                                  }
                                }}
                                autoComplete="new-password"
                                placeholder="At least 8 characters"
                                aria-describedby="account-password-hint"
                                className="account-input"
                              />
                            </div>
                            <div className="account-password-form__field">
                              <label
                                htmlFor="account-confirm-password"
                                className="pixel-label text-ink-faint"
                              >
                                Confirm password
                              </label>
                              <input
                                id="account-confirm-password"
                                name="confirm-password"
                                type="password"
                                value={confirmPassword}
                                onChange={(event) => {
                                  setConfirmPassword(event.target.value);
                                  if (passwordStatus.kind !== 'idle') {
                                    setPasswordStatus({ kind: 'idle' });
                                  }
                                }}
                                autoComplete="new-password"
                                placeholder="Repeat your password"
                                aria-describedby="account-password-hint"
                                className="account-input"
                              />
                            </div>
                          </div>
                          <p id="account-password-hint" className="account-hint">
                            {PASSWORD_HINT}
                          </p>
                          {passwordStatus.kind === 'saved' && (
                            <p className="account-feedback account-feedback--ok" role="status">
                              <CheckCircleIcon size={16} weight="bold" aria-hidden="true" />
                              {passwordStatus.message}
                            </p>
                          )}
                          {passwordStatus.kind === 'error' && (
                            <p className="account-feedback account-feedback--error" role="alert">
                              <WarningCircleIcon size={16} weight="bold" aria-hidden="true" />
                              {passwordStatus.message}
                            </p>
                          )}
                          <button
                            type="submit"
                            className={`btn btn-primary btn-sm ${
                              passwordStatus.kind === 'saving' ? 'is-launching' : ''
                            }`}
                            disabled={passwordStatus.kind === 'saving'}
                            aria-busy={passwordStatus.kind === 'saving' || undefined}
                          >
                            {passwordStatus.kind === 'saving' && (
                              <CircleNotchIcon
                                size={16}
                                weight="bold"
                                className="animate-spin"
                                aria-hidden="true"
                              />
                            )}
                            {passwordStatus.kind === 'saving'
                              ? 'Saving…'
                              : hasPassword
                                ? 'Update password'
                                : 'Set password'}
                          </button>
                        </form>
                      </div>
                    </div>
                  )}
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
