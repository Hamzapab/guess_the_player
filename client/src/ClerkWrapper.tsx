import { BrowserRouter } from 'react-router-dom'
import './i18n.ts';
import { ClerkProvider } from '@clerk/clerk-react'
import { enUS } from '@clerk/localizations'
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import App from './App.tsx'

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY

if (!PUBLISHABLE_KEY) {
  throw new Error("Missing Publishable Key")
}

type ClerkLocalization = typeof enUS;

export default function ClerkWrapper() {
  const { i18n } = useTranslation();
  const [localization, setLocalization] = useState<ClerkLocalization>(enUS);

  useEffect(() => {
    
    document.documentElement.setAttribute(
      "dir",
      i18n.language === "ar" ? "rtl" : "ltr"
    );
    document.documentElement.setAttribute(
      "lang",
      i18n.language
    );
  }, [i18n.language]);

  useEffect(() => {
    // Load fr/ar Clerk localizations on demand instead of bundling all three.
    let cancelled = false;
    if (i18n.language === 'fr') {
      import('@clerk/localizations/fr-FR').then((m) => { if (!cancelled) setLocalization(m.frFR); });
    } else if (i18n.language === 'ar') {
      import('@clerk/localizations/ar-SA').then((m) => { if (!cancelled) setLocalization(m.arSA); });
    } else {
      setLocalization(enUS);
    }
    return () => { cancelled = true; };
  }, [i18n.language]);

  return (
    <ClerkProvider
      localization={localization}
      publishableKey={PUBLISHABLE_KEY}
      afterSignOutUrl={"/auth"}
    >
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ClerkProvider>
  );
}