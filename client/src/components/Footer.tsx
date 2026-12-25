import { Link } from 'react-router-dom';
import { HelpCircle, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const XIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

export const Footer = () => {
  const { t } = useTranslation();

  return (
    <footer className="w-full bg-slate-900 border-t border-slate-800 mt-auto shadow-[0_-4px_20px_-10px_rgba(0,0,0,0.5)]">
      <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-col items-center md:items-start">
            <span className="text-lg font-black text-emerald-300 italic uppercase tracking-wider">
              PitchGuess FC
            </span>
            <p className="text-xs text-slate-300 mt-1">
              © {new Date().getFullYear()} {t("footer.copyright")}
            </p>
          </div>

          <div className="flex items-center gap-6 text-sm font-medium text-slate-200">
            <Link
              to="/how-to-play"
              className="flex items-center gap-1.5 hover:text-emerald-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded"
            >
              <HelpCircle size={16} aria-hidden="true" />
              <span>{t("footer.howToPlay")}</span>
            </Link>
            <button type="button" className="flex items-center gap-1.5 hover:text-amber-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>{t("footer.reportBug")}</span>
            </button>
            <div className="h-4 w-px bg-slate-700 hidden sm:block" aria-hidden="true"></div>
            <a
              href="https://x.com/hamza_webdev"
              target="_blank"
              rel="noreferrer"
              aria-label="Guess The Player on X"
              className="hover:text-cyan-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded p-1"
            >
              <XIcon />
            </a>
            <a
              href="https://github.com/Hamzapab"
              target="_blank"
              rel="noreferrer"
              aria-label="Guess The Player on GitHub"
              className="hover:text-cyan-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded p-1"
            >
              <span className="text-sm font-semibold">GitHub</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};