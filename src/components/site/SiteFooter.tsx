import { Link } from 'react-router-dom';
import { GithubLogoIcon } from '@phosphor-icons/react';
import { baseUrl } from '@/lib/pokemon';

export default function SiteFooter() {
  const base = baseUrl();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-footer__rail" aria-hidden="true" />
      <div className="site-footer__inner">
        <div className="site-footer__main">
          <Link to="/" className="site-footer__brand" aria-label="PokéArcade home">
            <img
              src={`${base}favicon.svg`}
              width={36}
              height={36}
              alt=""
              className="size-9 rounded-[10px] shadow-hard-sm"
            />
            <span>
              Poké <span className="text-brand">Arcade</span>
            </span>
          </Link>

          <nav aria-label="Footer" className="site-footer__nav">
            <Link to="/games" className="footer-link">
              Games
            </Link>
            <Link to="/leaderboard" className="footer-link">
              Leaderboard
            </Link>
            <a
              href="https://github.com/DylanZM/pokearcade"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-link"
            >
              <GithubLogoIcon size={16} weight="bold" aria-hidden="true" />
              GitHub
            </a>
          </nav>
        </div>

        <div className="site-footer__bottom">
          <p className="font-bold text-ink">© {year} PokéArcade</p>
          <p>
            Fan-made project. Not affiliated with Nintendo, Creatures Inc. or GAME FREAK.
          </p>
        </div>
      </div>
    </footer>
  );
}
