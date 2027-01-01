import '@fontsource-variable/instrument-sans/wght.css';
import '@fontsource-variable/newsreader/opsz.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { store } from './app/store';
import { syncSessionAcrossTabs } from './app/syncSessionAcrossTabs';
import { AppThemeProvider } from './theme/AppThemeProvider';

syncSessionAcrossTabs(store);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppThemeProvider>
      <App />
    </AppThemeProvider>
  </StrictMode>,
);
