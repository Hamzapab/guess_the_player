import { useEffect } from 'react';

const SITE = 'https://pitchguessfc.com';

/**
 * Per-route title/description/canonical for the SPA, so /leaderboard and
 * /how-to-play are not treated as duplicates of the homepage.
 */
export const usePageMeta = (title: string, description: string, path: string) => {
  useEffect(() => {
    document.title = title;
    const setMeta = (selector: string, attr: string, value: string) => {
      document.querySelector(selector)?.setAttribute(attr, value);
    };
    setMeta('meta[name="description"]', 'content', description);
    setMeta('link[rel="canonical"]', 'href', `${SITE}${path}`);
    setMeta('meta[property="og:title"]', 'content', title);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[property="og:url"]', 'content', `${SITE}${path}`);
  }, [title, description, path]);
};
