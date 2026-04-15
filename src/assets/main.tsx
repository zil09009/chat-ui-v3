// src/assets/main.tsx

/**
 * Application Entry Point
 *
 * Responsible for:
 * - Mounting the React application to the #root element.
 * - Applying global styles (index.css).
 * - Wrapping the app with React.StrictMode for highlighting lifecycle issues.
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Create the root React app instance and mount <App />.
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);