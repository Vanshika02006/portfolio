import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import './styles.css'
import { perfProbe } from './perf.js'
perfProbe()
// every load starts at the very top: no browser scroll restore, no stale #hash jump
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
if (location.hash) history.replaceState(null, '', location.pathname + location.search)
window.scrollTo(0, 0)
addEventListener('pageshow', (e) => { if (e.persisted) { window.__lenis ? window.__lenis.scrollTo(0, { immediate: true, force: true }) : window.scrollTo(0, 0) } })
addEventListener('beforeunload', () => window.scrollTo(0, 0))
// Vercel Web Analytics + Speed Insights; their scripts only exist on Vercel, so skip them on the GitHub Pages copy
const onVercel = !location.hostname.endsWith('github.io')
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    {onVercel && <Analytics />}
    {onVercel && <SpeedInsights />}
  </StrictMode>,
)
