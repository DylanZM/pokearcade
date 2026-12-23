import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import HomePage from './HomePage';
import GameTopBar from '@/components/site/GameTopBar';
import { baseUrl } from '@/lib/pokemon';

const HigherLower = lazy(() => import('@/components/games/higher-or-lower/HigherLower'));
const WhoIsThat = lazy(() => import('@/components/games/whos-that-pokemon/WhoIsThat'));
const Impostor = lazy(() => import('@/components/games/impostor/Impostor'));
const TypeQuiz = lazy(() => import('@/components/games/type-quiz/TypeQuiz'));
const StatStack = lazy(() => import('@/components/games/stat-stack/StatStack'));
const Pokedoku = lazy(() => import('@/components/games/pokedoku/Pokedoku'));
const PokeDive = lazy(() => import('@/components/games/poke-dive/PokeDive'));

function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title === 'PokéArcade' ? title : `${title} · PokéArcade`;
  }, [title]);
}

function GameRoute({
  slug,
  title,
  children,
}: {
  slug: string;
  title: string;
  children: ReactNode;
}) {
  usePageTitle(title);
  return (
    <div className="game-theme min-h-dvh" data-game={slug}>
      <GameTopBar />
      <main id="main" className="min-h-[calc(100dvh-4rem)]">
        <Suspense
          fallback={
            <div
              className="mx-auto w-full max-w-[1080px] px-5 pb-16 pt-8 sm:px-8 sm:pt-10"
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
      </main>
    </div>
  );
}

function NotFound() {
  usePageTitle('Page not found');
  return (
    <>
      <GameTopBar />
      <main
        id="main"
        className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-[720px] flex-col items-center justify-center px-5 py-16 text-center"
      >
        <span className="chip border-line bg-sun text-sun-ink">404</span>
        <h1 className="mt-4 font-display text-4xl font-extrabold leading-none tracking-tight text-ink sm:text-5xl">
          This cabinet is empty.
        </h1>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink-soft">
          That route does not match any game. Head back to the hub and pick another cabinet.
        </p>
        <Link to="/" className="btn btn-primary mt-6">
          Back to the hub
        </Link>
      </main>
    </>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const base = baseUrl();
  const basename = base === '/' ? undefined : base.replace(/\/$/, '');

  return (
    <BrowserRouter basename={basename}>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/games/higher-or-lower"
          element={
            <GameRoute slug="higher-or-lower" title="Higher or Lower">
              <HigherLower />
            </GameRoute>
          }
        />
        <Route
          path="/games/whos-that-pokemon"
          element={
            <GameRoute slug="whos-that-pokemon" title="Who’s That Pokémon?">
              <WhoIsThat />
            </GameRoute>
          }
        />
        <Route
          path="/games/impostor"
          element={
            <GameRoute slug="impostor" title="The Impostor">
              <Impostor />
            </GameRoute>
          }
        />
        <Route
          path="/games/type-quiz"
          element={
            <GameRoute slug="type-quiz" title="Type Quiz">
              <TypeQuiz />
            </GameRoute>
          }
        />
        <Route
          path="/games/stat-stack"
          element={
            <GameRoute slug="stat-stack" title="Stat Stack">
              <StatStack />
            </GameRoute>
          }
        />
        <Route
          path="/games/pokedoku"
          element={
            <GameRoute slug="pokedoku" title="Pokédoku">
              <Pokedoku />
            </GameRoute>
          }
        />
        <Route
          path="/games/poke-dive"
          element={
            <GameRoute slug="poke-dive" title="Poké Dive">
              <PokeDive />
            </GameRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
