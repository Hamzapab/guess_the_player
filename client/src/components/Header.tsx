import { useUser, useAuth, useClerk } from "@clerk/clerk-react";
import { useState, useRef, useEffect } from "react";
import { User, LogOut, Settings, Podium } from "lucide-react";
import LanguageDropdown from "../components/LanguageToggle";
import logo from "../assets/optimized/logo.webp";
import { Link, useLocation } from 'react-router-dom';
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
          {isSignedIn && <UserProfile />}
        </nav>
      </div>
    </header>
  )
}