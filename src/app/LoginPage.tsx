import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowClockwiseIcon,
  ArrowRightIcon,
  GoogleLogoIcon,
  ShieldCheckIcon,
  TrophyIcon,
  UserCircleIcon,
} from '@phosphor-icons/react';
import SiteHeader from '@/components/site/SiteHeader';
import SocialAuthButtons, { useAuthProviders } from '@/components/auth/SocialAuthButtons';
import EmailPasswordForm from '@/components/auth/EmailPasswordForm';
import { authClient } from '@/lib/auth-client';

function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/login')) {
    return '/leaderboard';
  }
  return raw;
}

export default function LoginPage() {
  useEffect(() => {
    document.title = 'Sign in · PokéArcade';
  }, []);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get('next'));
  const oauthError = searchParams.get('error');
  const providers = useAuthProviders();
  const { data: session, isPending } = authClient.useSession();
  const hasSocialArea = Boolean(
    providers &&
    (providers.providers.google ||
      providers.providers.discord ||
      providers.disabledProviders.google ||
      providers.disabledProviders.discord),
  );

  return (
    <>
      <SiteHeader />
      <main id="main" className="login-page">
        <div className="mx-auto max-w-[1080px] px-5 py-10 sm:px-8 lg:py-16">
          <div className="login-grid">
            <section className="login-copy animate-fade-up">
              <span className="chip leader-chip">
                <TrophyIcon size={14} weight="fill" aria-hidden="true" />
                Global leaderboard
              </span>
              <h1 className="font-display text-ink mt-4 max-w-xl text-5xl leading-[0.9] font-extrabold tracking-tight sm:text-6xl">
                Sign in and put your <span className="leader-highlight">name</span> on the board.
              </h1>
              <p className="text-ink-soft mt-5 max-w-lg text-base leading-relaxed sm:text-lg">
                An account keeps your best runs on the global leaderboard and saves them for every
                device you play on. Playing as a guest always works — your records just stay in this
                browser.
              </p>

              <ul className="login-benefits">
                <li>
                  <span className="login-benefits__icon" aria-hidden="true">
                    <TrophyIcon size={18} weight="bold" />
                  </span>
                  <span>
                    <strong>Ranked on every cabinet.</strong> Your best score per game appears
                    beside every other registered player.
                  </span>
                </li>
                <li>
                  <span className="login-benefits__icon" aria-hidden="true">
                    <ArrowClockwiseIcon size={18} weight="bold" />
                  </span>
                  <span>
                    <strong>Your runs follow you.</strong> Import the records already saved in this
                    browser and pick them up on another device.
                  </span>
                </li>
                <li>
                  <span className="login-benefits__icon" aria-hidden="true">
                    <ShieldCheckIcon size={18} weight="bold" />
                  </span>
                  <span>
                    <strong>Pick how you sign in.</strong> Use Google in one click, or your email
                    and password — both can open the same account.
                  </span>
                </li>
              </ul>
            </section>

            <section className="login-card animate-fade-up" style={{ animationDelay: '90ms' }}>
              {isPending ? (
                <div className="auth-card-loading" aria-busy="true">
                  <span className="skeleton inline-block h-7 w-40" />
                  <span className="skeleton mt-4 inline-block h-11 w-full" />
                  <span className="skeleton mt-3 inline-block h-11 w-full" />
                </div>
              ) : session?.user ? (
                <div className="auth-signed-in">
                  <span className="auth-avatar auth-avatar--lg" aria-hidden="true">
                    {session.user.image ? (
                      <img src={session.user.image} alt="" />
                    ) : (
                      <UserCircleIcon size={34} weight="bold" />
                    )}
                  </span>
                  <h2 className="font-display text-ink mt-3 text-2xl leading-tight font-extrabold">
                    You’re already signed in
                  </h2>
                  <p className="text-ink-soft mt-1 text-sm font-semibold">
                    {session.user.name} · {session.user.email}
                  </p>
                  <div className="mt-5 flex flex-col gap-2.5">
                    <button
                      type="button"
                      className="btn btn-primary w-full"
                      onClick={() => navigate(next)}
                    >
                      {next.startsWith('/account') ? 'Go to your account' : 'Go to the leaderboard'}
                      <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
                    </button>
                    <Link to="/account" className="btn bg-surface w-full">
                      Account settings
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  <div className="login-card__head">
                    <span className="pixel-label text-ink-faint">Player login</span>
                    <h2 className="font-display text-ink text-2xl leading-tight font-extrabold">
                      Sign in to your account
                    </h2>
                    <p className="text-ink-soft mt-1 text-sm leading-relaxed font-semibold">
                      Use Google or your email and password — the same email opens the same player
                      account. You’ll come right back to the arcade.
                    </p>
                  </div>

                  {oauthError && (
                    <p className="auth-note auth-note--error" role="alert">
                      Sign-in was cancelled or could not be completed. Try again below.
                    </p>
                  )}

                  {providers && !providers.configured ? (
                    <p className="auth-note auth-note--warn" role="status">
                      Accounts are unavailable right now. Guests can still play and keep records in
                      this browser.
                    </p>
                  ) : providers === null ? (
                    <div className="auth-card-loading" aria-busy="true">
                      <span className="skeleton inline-block h-11 w-full" />
                      <span className="skeleton mt-3 inline-block h-11 w-full" />
                    </div>
                  ) : (
                    <>
                      {hasSocialArea && (
                        <SocialAuthButtons
                          providers={providers.providers}
                          disabledProviders={providers.disabledProviders}
                          callbackURL={next}
                          errorCallbackURL={`/login?next=${encodeURIComponent(next)}&error=oauth`}
                        />
                      )}
                      {providers.emailPassword && (
                        <>
                          {hasSocialArea && (
                            <div className="auth-divider">
                              <span>or use email</span>
                            </div>
                          )}
                          <EmailPasswordForm next={next} />
                        </>
                      )}
                    </>
                  )}

                  <p className="login-card__fine">
                    <GoogleLogoIcon size={14} weight="bold" aria-hidden="true" />
                    Google and email are only used to verify who you are. Your email is never shown
                    on the leaderboard.
                  </p>
                </>
              )}
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
