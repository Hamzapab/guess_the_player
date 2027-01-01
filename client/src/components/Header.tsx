import { useUser, useAuth, useClerk } from "@clerk/react";
import { useState, useRef, useEffect } from "react";
import { User, LogOut, Settings, Podium } from "lucide-react";
import LanguageDropdown from "../components/LanguageToggle";
import logo from "../assets/optimized/logo.webp";
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useGuestStore } from '../store/guestStore';
import { useTranslation } from 'react-i18next';

// Profile page
const UserProfile = () => {
  const { user } = useUser();
  const { t } = useTranslation();
  const { i18n } = useTranslation();
  const { signOut } = useAuth();
  const { openUserProfile } = useClerk();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const dropSide = i18n.language === 'en' || i18n.language === 'fr' ? 'right-0' : 'left-0'

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    setIsOpen(false);
    await signOut();
  };

  const handleOpenProfile = () => {
    setIsOpen(false);
    openUserProfile();
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-8 h-8 rounded-full overflow-hidden bg-[#192233] flex items-center justify-center shrink-0 cursor-pointer"
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-label={t("auth.profile")}
      >
        {user?.imageUrl ? (
          <img
            src={user.imageUrl}
            alt=""
            width={32}
            height={32}
            className="w-full h-full object-cover"
          />
        ) : (
          <User className="w-4 h-4 text-slate-200" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div className={`absolute ${dropSide} mt-2 w-48 rounded-md bg-[#192233] shadow-lg py-1 z-50 border border-white/10`}>
          <p className="px-4 py-2 text-sm text-white truncate">
            {user?.fullName ?? user?.username ?? t("ui.user")}
          </p>
          <div className="border-t border-white/10" />
          <button
            type="button"
            onClick={handleOpenProfile}
            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-200 hover:bg-white/5 hover:text-white cursor-pointer"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            {t("auth.profile")}
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-200 hover:bg-white/5 hover:text-white cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            {t("auth.signOut")}
          </button>
        </div>
      )}
    </div>
  );
};

// Header
export const Header = () => {
  const { t } = useTranslation();
  const { isSignedIn } = useUser();
  const location = useLocation();
  const navigate = useNavigate();
  const guest = useGuestStore((state) => state.guest);
  const playAsGuest = useGuestStore((state) => state.playAsGuest);
  const exitGuest = useGuestStore((state) => state.exitGuest);
  const [guestModalOpen, setGuestModalOpen] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestBusy, setGuestBusy] = useState(false);
  const [guestError, setGuestError] = useState('');

  const handlePlayAsGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuestBusy(true);
    setGuestError('');
    try {
      await playAsGuest(guestName.trim());
      setGuestModalOpen(false);
      navigate('/');
    } catch {
      setGuestError(t('auth.guestFailed'));
    } finally {
      setGuestBusy(false);
    }
  };

  const isLeaderboard = location.pathname === "/leaderboard";

  return (
    <header className="bg-[#020617] border-b border-[#1E293B] text-white shadow-[0_-4px_20px_-10px_rgba(0,0,0,0.5)]">
      <div className="container max-w-7xl flex justify-between mx-auto py-2 px-4">
        <Link to="/" className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded" aria-label={t("header.title")}>
          <img src={logo} alt="" width={50} height={45} />
          <span className="hidden md:block font-semibold">{t("header.title")}</span>
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-4 text-xs">
          <LanguageDropdown />

          <Link
            to={isLeaderboard ? "/" : "/leaderboard"}
            className="flex items-center justify-center gap-1.5 text-slate-100 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded px-1 py-1"
          >
            {isLeaderboard ? "" : <Podium className="text-amber-300" size={18} aria-hidden="true" />}
            {isLeaderboard ? t("header.home") : t("header.leaderboard")}
          </Link>
          {!isSignedIn && !guest && (
            <button
              type="button"
              onClick={() => setGuestModalOpen(true)}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg px-3 py-1.5 transition-colors cursor-pointer"
            >
              <User size={16} aria-hidden="true" />
              {t("header.guest")}
            </button>
          )}
          {!isSignedIn && guest && (
            <span className="flex items-center gap-2">
              <span className="hidden sm:inline text-slate-200">{guest.username}</span>
              <button
                type="button"
                onClick={() => { exitGuest(); navigate('/auth'); }}
                className="flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer"
                aria-label={t("auth.guestExit")}
                title={t("auth.guestExit")}
              >
                <LogOut size={16} aria-hidden="true" />
              </button>
            </span>
          )}
          {isSignedIn && <UserProfile />}
        </nav>
      </div>
      {guestModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setGuestModalOpen(false)}
        >
          <form
            onSubmit={handlePlayAsGuest}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#192233] border border-white/10 rounded-2xl p-6 text-white shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label={t("header.guest")}
          >
            <h2 className="text-lg font-bold mb-1">{t("header.guest")}</h2>
            <p className="text-sm text-slate-300 mb-4">{t("auth.guestNote")}</p>
            <label htmlFor="guest-name" className="block text-sm font-medium mb-1">
              {t("auth.guestName")}
            </label>
            <input
              id="guest-name"
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder={t("auth.guestNamePlaceholder")}
              maxLength={20}
              autoFocus
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-emerald-500 mb-3"
            />
            {guestError && <p className="text-red-400 text-sm mb-3" role="alert">{guestError}</p>}
            <button
              type="submit"
              disabled={guestBusy}
              className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold py-2.5 rounded-lg transition-colors cursor-pointer"
            >
              {t("auth.guestStart")}
            </button>
          </form>
        </div>
      )}
    </header>
  )
}