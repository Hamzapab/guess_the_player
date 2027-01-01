// Umami analytics (self-hosted, privacy-friendly, no cookies).
// Enabled only when VITE_UMAMI_WEBSITE_ID is set at build time.
const WEBSITE_ID = import.meta.env.VITE_UMAMI_WEBSITE_ID as string | undefined;
const SCRIPT_SRC =
  (import.meta.env.VITE_UMAMI_SCRIPT_URL as string | undefined) || '/stats/script.js';

declare global {
  interface Window {
    umami?: { track: (event: string, data?: Record<string, unknown>) => void };
  }
}

export const initAnalytics = () => {
  if (!WEBSITE_ID || document.querySelector('script[data-website-id]')) return;
  const script = document.createElement('script');
  script.defer = true;
  script.src = SCRIPT_SRC;
  script.setAttribute('data-website-id', WEBSITE_ID);
  document.head.appendChild(script);
};

export const trackEvent = (event: string, data?: Record<string, unknown>) => {
  try {
    window.umami?.track(event, data);
  } catch {
    // Analytics must never break the game.
  }
};
