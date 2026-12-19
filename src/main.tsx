import '@fontsource/merriweather/400.css';
import '@fontsource/merriweather/700.css';
import '@fontsource/open-sans/400.css';
import '@fontsource/open-sans/600.css';
import '@fontsource/open-sans/700.css';
import './styles/tokens.css';
import './styles/global.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Elemento #root não encontrado.');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
