import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'leaflet/dist/leaflet.css';
import App from './App';
import { ensureAppBaseTag } from './lib/appBase';
import { LanguageProvider } from './lib/i18n';
import { applyTheme, loadTheme } from './lib/theme';
import { registerServiceWorker } from './pwa';
import './styles.css';

ensureAppBaseTag();
applyTheme(loadTheme());
registerServiceWorker();

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </StrictMode>,
  );
}
