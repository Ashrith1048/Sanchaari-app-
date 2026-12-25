import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
createRoot(document.getElementById('root')!).render(<StrictMode><ErrorBoundary page><App /></ErrorBoundary></StrictMode>)

// installable app: register the service worker once the page has loaded
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
}
