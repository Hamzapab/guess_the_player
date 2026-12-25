import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import ClerkWrapper from './ClerkWrapper'
import '@fontsource-variable/lexend'
import './index.css'







createRoot(document.getElementById('root')!).render(
  
  <StrictMode>
    <ClerkWrapper />
  </StrictMode>,
)
