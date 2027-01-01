import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import ClerkWrapper from './ClerkWrapper'
import '@fontsource-variable/lexend'
import './index.css'
import { initAnalytics } from './utils/analytics'

initAnalytics()







createRoot(document.getElementById('root')!).render(
  
  <StrictMode>
    <ClerkWrapper />
  </StrictMode>,
)
