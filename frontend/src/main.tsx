import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './i18n'
import App from './App.tsx'
import { initFirebaseAnalytics } from './utils/firebaseMessaging.ts'
import { applyThemeToDocument, normalizeThemeId } from './config/themeConfig.ts'

// Paint cached global theme immediately to prevent startup flicker before /api/theme resolves
try {
  const raw = localStorage.getItem('edl_global_theme_cache_v1');
  if (raw) {
    const parsed = JSON.parse(raw) as { currentTheme?: string };
    applyThemeToDocument(normalizeThemeId(parsed.currentTheme));
  } else {
    applyThemeToDocument('DEFAULT');
  }
} catch {
  applyThemeToDocument('DEFAULT');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

void initFirebaseAnalytics();
