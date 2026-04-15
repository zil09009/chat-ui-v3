// src/assets/App.tsx

/**
 * App
 *
 * Root-level component responsible only for rendering the application shell.
 * 
 * Notes for developers:
 * - Global providers (such as theming, query clients, routing, or error
 *   boundaries) should be wrapped inside AppShell or higher-level entry points
 *   (e.g., main.tsx), not here.
 * - Avoid console logging here unless strictly needed for debugging, as this
 *   component renders exactly once on application load.
 */

import AppShell from './components/layout/AppShell';

export default function App() {
  return <AppShell />;
}