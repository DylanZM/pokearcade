import { lazy, Suspense, useEffect, useLayoutEffect, type ReactNode } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import HomePage from './HomePage';
import GamesPage from './GamesPage';
import LeaderboardPage from './LeaderboardPage';
import LoginPage from './LoginPage';
import AccountPage from './AccountPage';
import SiteHeader from '@/components/site/SiteHeader';
import ScoreSyncBridge from '@/components/auth/ScoreSyncBridge';
import { baseUrl, loadDexEntries, loadPokedex } from '@/lib/pokemon';
import { gameMeta, type GameSlug } from './games';
import { PageTransitionProvider } from './pageTransition';
import { useLaunchNavigation } from './useLaunchNavigation';

const gameImports = {
  'higher-or-lower': () => import('@/components/games/higher-or-lower/HigherLower'),
  'whos-that-pokemon': () => import('@/components/games/whos-that-pokemon/WhoIsThat'),
  impostor: () => import('@/components/games/impostor/Impostor'),
  'type-quiz': () => import('@/components/games/type-quiz/TypeQuiz'),
  'stat-stack': () => import('@/components/games/stat-stack/StatStack'),
  pokedoku: () => import('@/components/games/pokedoku/Pokedoku'),
  'poke-dive': () => import('@/components/games/poke-dive/PokeDive'),
} as const;

const HigherLower = lazy(gameImports['higher-or-lower']);
const WhoIsThat = lazy(gameImports['whos-that-pokemon']);
const Impostor = lazy(gameImports.impostor);
const TypeQuiz = lazy(gameImports['type-quiz']);
const StatStack = lazy(gameImports['stat-stack']);
const Pokedoku = lazy(gameImports.pokedoku);
const PokeDive = lazy(gameImports['poke-dive']);

function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title === 'PokéArcade' ? title : `${title} · PokéArcade`;
  }, [title]);
}

function GameRoute({
  title,
  slug,
  children,
}: {
  title: string;
  slug: GameSlug;
  children: ReactNode;
}) {
  usePageTitle(title);
  const { theme } = gameMeta(slug);

  return (
    <>
      <SiteHeader />
      <main id="main" className="min-h-[calc(100dvh-68px)]">
        <div className={`game-stage game-screen game-theme-${theme}`}>
          <Suspense
            fallback={
              <div
                className="mx-auto w-full max-w-[1080px] px-5 pt-8 pb-16 sm:px-8 sm:pt-10"
                aria-busy="true"
                aria-label={`Loading ${title}`}
              >
                <div className="skeleton h-8 w-32" />
                <div className="skeleton mt-3 h-14 w-72 max-w-full" />
                <div className="skeleton mt-7 h-80 w-full rounded-[1.75rem]" />
              </div>
            }
          >
            {children}
          </Suspense>
        </div>
      </main>
    </>
  );
}

function NotFound() {
  usePageTitle('Page not found');
  const { launching, launch } = useLaunchNavigation();
  return (
    <>
      <SiteHeader />
      <main id="main" className="game-stage">
        <div className="mx-auto flex min-h-[calc(100dvh-68px)] max-w-[720px] flex-col items-center justify-center px-5 py-16 text-center">
          <span className="chip border-line bg-sun text-sun-ink">404</span>
          <h1 className="font-display text-ink mt-4 text-4xl leading-none font-extrabold tracking-tight sm:text-5xl">
            This cabinet is empty.
          </h1>
          <p className="text-ink-soft mt-3 max-w-md text-[15px] leading-relaxed">
            That route does not match any game. Head back to the arcade and pick another cabinet.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/games"
              onClick={(event) => launch(event, '/games', 'notfound-games')}
              className={`btn btn-primary ${launching === 'notfound-games' ? 'is-launching' : ''}`}
            >
              Browse all games
            </Link>
            <Link
              to="/"
              onClick={(event) => launch(event, '/', 'notfound-home')}
              className={`btn bg-surface ${launching === 'notfound-home' ? 'is-launching' : ''}`}
            >
              Back to home
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}

/**
 * Resets scroll on page changes and jumps to in-page anchors once the
 * destination has rendered.
 */
function ScrollManager() {
  const { pathname, hash, key } = useLocation();

  useLayoutEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      const target = document.getElementById(id);
      if (target) {
        // Jump instantly so a route change never animates through the old page.
        target.scrollIntoView({ block: 'start', behavior: 'instant' });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, hash, key]);

  return null;
}

export default function App() {
  const base = baseUrl();
  const basename = base === '/' ? undefined : base.replace(/\/$/, '');

  // Warm the static data right away and the game chunks once the first screen
  // is idle, so opening a game does not wait for downloads.
  useEffect(() => {
    void loadPokedex().catch(() => {});
    void loadDexEntries().catch(() => {});
    const idle =
      window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 1200));
    const handle = idle(() => {
      for (const loadGame of Object.values(gameImports)) void loadGame();
    });
    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
    };
  }, []);

  return (
    <BrowserRouter basename={basename}>
      <ScrollManager />
      <ScoreSyncBridge />
      <PageTransitionProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/games" element={<GamesPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route
            path="/games/higher-or-lower"
            element={
              <GameRoute title="Higher or Lower" slug="higher-or-lower">
                <HigherLower />
              </GameRoute>
            }
          />
          <Route
            path="/games/whos-that-pokemon"
            element={
              <GameRoute title="Who’s That Pokémon?" slug="whos-that-pokemon">
                <WhoIsThat />
              </GameRoute>
            }
          />
          <Route
            path="/games/impostor"
            element={
              <GameRoute title="The Impostor" slug="impostor">
                <Impostor />
              </GameRoute>
            }
          />
          <Route
            path="/games/type-quiz"
            element={
              <GameRoute title="Type Quiz" slug="type-quiz">
                <TypeQuiz />
              </GameRoute>
            }
          />
          <Route
            path="/games/stat-stack"
            element={
              <GameRoute title="Stat Stack" slug="stat-stack">
                <StatStack />
              </GameRoute>
            }
          />
          <Route
            path="/games/pokedoku"
            element={
              <GameRoute title="Pokédoku" slug="pokedoku">
                <Pokedoku />
              </GameRoute>
            }
          />
          <Route
            path="/games/poke-dive"
            element={
              <GameRoute title="Poké Dive" slug="poke-dive">
                <PokeDive />
              </GameRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </PageTransitionProvider>
    </BrowserRouter>
  );
}
