import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'
import { perfProbe } from './perf.js'
perfProbe()
// every load starts at the very top: no browser scroll restore, no stale #hash jump
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
if (location.hash) history.replaceState(null, '', location.pathname + location.search)
window.scrollTo(0, 0)
addEventListener('pageshow', (e) => { if (e.persisted) { window.__lenis ? window.__lenis.scrollTo(0, { immediate: true, force: true }) : window.scrollTo(0, 0) } })
addEventListener('beforeunload', () => window.scrollTo(0, 0))
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)
