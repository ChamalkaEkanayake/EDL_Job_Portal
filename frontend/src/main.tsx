import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './i18n'
import App from './App.tsx'
import { initFirebaseAnalytics } from './utils/firebaseMessaging.ts'

// Sync persisted dark mode immediately before initial render
try {
  const savedDark =
    localStorage.getItem('edl_dark_mode') ?? localStorage.getItem('ceb_dark_mode');
  if (savedDark === 'true') {
    document.documentElement.classList.add('dark');
  }
} catch {
  // ignore storage errors
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

void initFirebaseAnalytics();
