import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Share, X } from 'lucide-react';
import { trackEvent } from '../utils/analytics';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'pwa-install-dismissed';

export const InstallPrompt = () => {
  const { t } = useTranslation();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHelp, setShowIosHelp] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(DISMISS_KEY)) return;
    const standalone = window.matchMedia('(display-mode: standalone)').matches
      || (window.navigator as { standalone?: boolean }).standalone;
    if (standalone) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setVisible(true);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);

    // iOS Safari has no install event: show Add-to-Home-Screen guidance.
    const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
    const isSafari = /safari/i.test(window.navigator.userAgent)
      && !/crios|fxios/i.test(window.navigator.userAgent);
    if (isIos && isSafari) setVisible(true);

    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, '1');
    setVisible(false);
  };

  const install = async () => {
    if (!deferred) { setShowIosHelp(true); return; }
    await deferred.prompt();
    const choice = await deferred.userChoice;
    trackEvent('pwa_install_prompt', { outcome: choice.outcome });
    setDeferred(null);
    setVisible(false);
  };

  return (
    <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:end-4 z-40 max-w-sm bg-[#192233] border border-white/10 rounded-2xl p-4 text-white shadow-2xl">
      <div className="flex items-start gap-3">
        <img src="/images/icon-192.png" alt="" width={40} height={40} className="rounded-lg" />
        <div className="flex-1">
          <p className="font-bold text-sm">{t('pwa.title')}</p>
          <p className="text-xs text-slate-300 mt-0.5">
            {showIosHelp ? t('pwa.iosHelp') : t('pwa.body')}
          </p>
          <div className="flex gap-2 mt-3">
            {!showIosHelp && (
              <button
                type="button"
                onClick={install}
                className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-2 rounded-lg"
              >
                {deferred ? <Download size={14} /> : <Share size={14} />}
                {t('pwa.install')}
              </button>
            )}
            <button
              type="button"
              onClick={dismiss}
              className="text-slate-300 hover:text-white text-xs font-semibold px-3 py-2"
            >
              {t('pwa.later')}
            </button>
          </div>
        </div>
        <button type="button" onClick={dismiss} aria-label={t('pwa.later')} className="text-slate-400 hover:text-white">
          <X size={16} />
        </button>
      </div>
    </div>
  );
};
