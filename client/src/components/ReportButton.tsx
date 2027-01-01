import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Bug, X } from 'lucide-react';
import { useCurrentUser, useApiToken } from '../hooks/useCurrentUser';

const BACKEND_API = import.meta.env.VITE_BACKEND_API;

type Category = 'bug' | 'suggestion' | 'other';

export const ReportButton = () => {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const currentUser = useCurrentUser();
  const getToken = useApiToken();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<Category>('bug');
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const roomMatch = location.pathname.match(/^\/game\/(.+)$/);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 3) return;
    setState('sending');
    try {
      const token = await getToken();
      const res = await fetch(`${BACKEND_API}/api/reports`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          category,
          message: message.trim(),
          username: currentUser.username,
          context: {
            page: location.pathname,
            roomId: roomMatch?.[1],
            language: i18n.language,
            screen: `${window.innerWidth}x${window.innerHeight}`,
          },
        }),
      });
      if (!res.ok) throw new Error('failed');
      setState('sent');
      setMessage('');
      setTimeout(() => { setOpen(false); setState('idle'); }, 1800);
    } catch {
      setState('error');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('report.button')}
        title={t('report.button')}
        className="fixed bottom-4 end-4 z-40 flex items-center gap-1.5 rounded-full bg-slate-800/90 hover:bg-slate-700 border border-white/10 text-slate-200 text-xs font-semibold px-3 py-2 shadow-lg backdrop-blur transition-colors"
      >
        <Bug size={15} aria-hidden="true" />
        <span className="hidden sm:inline">{t('report.button')}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#192233] border border-white/10 rounded-2xl p-6 text-white shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label={t('report.title')}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">{t('report.title')}</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t('report.close')}
                className="text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex gap-2 mb-3" role="group" aria-label={t('report.category')}>
              {(['bug', 'suggestion', 'other'] as Category[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={category === c}
                  onClick={() => setCategory(c)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    category === c ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {t(`report.${c}`)}
                </button>
              ))}
            </div>

            <label htmlFor="report-message" className="sr-only">{t('report.message')}</label>
            <textarea
              id="report-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t('report.placeholder')}
              rows={4}
              maxLength={2000}
              autoFocus
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 mb-3 resize-none"
            />

            {state === 'sent' && (
              <p className="text-emerald-400 text-sm mb-3" role="status">{t('report.sent')}</p>
            )}
            {state === 'error' && (
              <p className="text-red-400 text-sm mb-3" role="alert">{t('report.failed')}</p>
            )}

            <button
              type="submit"
              disabled={state === 'sending' || message.trim().length < 3}
              className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold py-2.5 rounded-lg transition-colors"
            >
              {state === 'sending' ? t('report.sending') : t('report.send')}
            </button>
          </form>
        </div>
      )}
    </>
  );
};
