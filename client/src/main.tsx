import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import ClerkWrapper from './ClerkWrapper'
import '@fontsource-variable/lexend'
import './index.css'
import { initAnalytics } from './utils/analytics'

initAnalytics()

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}







createRoot(document.getElementById('root')!).render(
  
  <StrictMode>
    <ClerkWrapper />
  </StrictMode>,
)
