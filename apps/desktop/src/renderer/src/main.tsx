import { applyTheme, createLocalThemeStore, normalizeTheme, resolveTheme } from '@orqivo/ui';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

// Apply the saved theme before the first render so a light/Classic user never sees a flash of the defaults.
applyTheme(
  document.documentElement,
  resolveTheme(
    normalizeTheme(createLocalThemeStore().load()),
    window.matchMedia('(prefers-color-scheme: dark)').matches,
  ),
);

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element in index.html');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
