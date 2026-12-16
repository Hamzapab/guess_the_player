import { useNavigate } from 'react-router-dom';
import { HelpCircle, AlertTriangle } from 'lucide-react';
import { FaGithub } from "react-icons/fa";
import { FaXTwitter } from 'react-icons/fa6';
import { useTranslation } from 'react-i18next';

export const Footer = () => {
   const navigate = useNavigate();
   const { t } = useTranslation();


  return (
    <footer className="w-full bg-slate-900 border-t border-slate-800 mt-auto shadow-[0_-4px_20px_-10px_rgba(0,0,0,0.5)]">
      <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Left section: Brand & Copyright */}
          <div className="flex flex-col items-center md:items-start">
            <span className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400 italic uppercase tracking-wider">
              PitchGuess FC
            </span>
            <p className="text-xs text-slate-500 mt-1">
              © {new Date().getFullYear()} {t("footer.copyright")}
            </p>
          </div>

          {/* Middle section: Quick Links */}
          <div className="flex items-center gap-6 text-sm font-medium text-slate-400">
            <button className="flex items-center gap-1.5 cursor-pointer hover:text-emerald-400 transition-colors"
            onClick={() => navigate("/how-to-play")}
            >
              <HelpCircle size={16} />
              <span>{t("footer.howToPlay")}</span>
            </button>
            <button className="flex items-center gap-1.5 hover:text-amber-400 transition-colors">
              <AlertTriangle size={16} />
              <span>{t("footer.reportBug")}</span>
            </button>
            <div className="h-4 w-px bg-slate-700 hidden sm:block"></div>
            <a href="https://x.com/hamza_webdev" className="hover:text-cyan-400 transition-colors">
              <FaXTwitter size={18} />
            </a>
            <a href="https://github.com/Hamzapab" className="hover:text-cyan-400 transition-colors">
              <FaGithub size={18} />
            </a>
          </div>

  

        </div>
      </div>
    </footer>
  );
};