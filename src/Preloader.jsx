import { useEffect, useRef, useState } from 'react'
import { onSound, toggle as toggleSound, sfx } from './sound.js'
import { asset } from './asset.js'

/*
 * Opening sequence, rebuilt from the reference preloader (REA: 3k4we0mhefni8.js + .pl-* CSS):
 *  - hard-cut frames alternating giant words and photos, accelerating 420ms → 60ms,
 *    flips, accent-inverted frames, film grain (reference: pl-word / pl-cut / grain)
 *  - after the full-bleed title word, letterbox bars ease in (cosine) over the fast tail
 *  - a held "poster" frame (stacked words + photo), bars shut, then split open (.9s) onto the hero
 * Extras: gate weave + light leaks per frame, optional synthesized shutter clicks, skip (button / Esc / Enter),
 * plays on every load (skippable), never for reduced-motion users.
 * Photos: Unsplash License (see public/pl/CREDITS.txt).
 */

const V = (n) => asset(`/pl/v2/${n}.jpg`)
// soft, airy, pastel travel frames (graded + grained in CSS)
const PHOTOS = { // in order of first appearance, so the cache warms in that order
  wing: { src: V('extra1'), pos: '60% 45%' },
  tokyo: { src: V('tokyo'), pos: '57% 60%' },
  sf: { src: V('sf'), pos: '45% 60%' },
  vegas: { src: V('vegas'), pos: '55% 45%' },
  fuji: { src: V('fuji'), pos: '50% 45%' },
  me: { src: asset('/pl/vanshika.jpg'), pos: '45% 40%' },
  nyc: { src: V('nyc'), pos: '50% 62%' },
  sea: { src: V('extra2'), pos: '50% 55%' },
  kyoto: { src: V('kyoto'), pos: '60% 55%' },
  haze: { src: V('extra3'), pos: '50% 55%' },
  santorini: { src: V('santorini'), pos: '45% 60%' },
  paris: { src: V('paris'), pos: '50% 40%' },
}
// code → passport: every build is a ticket somewhere
const WORDS = ['CODE', 'TO', 'SEE', 'THE', 'WORLD']

const SEQ = [
  { ms: 420, word: 'CODE' }, { ms: 360, photo: 'wing' }, { ms: 310, word: 'TO' }, { ms: 270, photo: 'tokyo' },
  { ms: 230, word: 'SEE' }, { ms: 200, photo: 'sf' }, { ms: 170, word: 'THE' }, { ms: 150, photo: 'vegas' },
  { ms: 260, word: 'WORLD', full: true },
  { ms: 110, photo: 'fuji' }, { ms: 90, word: 'CODE' }, { ms: 80, photo: 'me', flip: true, mono: true }, { ms: 70, word: 'TO' },
  { ms: 60, photo: 'nyc' }, { ms: 60, word: 'SEE', invert: true }, { ms: 60, photo: 'sea', mono: true }, { ms: 60, word: 'THE' },
  { ms: 60, photo: 'kyoto' }, { ms: 60, word: 'WORLD' }, { ms: 60, photo: 'haze' },
  { ms: 60, word: 'CODE', invert: true }, { ms: 60, photo: 'santorini' }, { ms: 60, word: 'TO' }, { ms: 60, photo: 'paris', mono: true },
  { ms: 60, word: 'SEE' }, { ms: 60, photo: 'tokyo', flip: true }, { ms: 60, word: 'THE', invert: true }, { ms: 60, photo: 'sf', mono: true },
  { ms: 60, word: 'WORLD' }, { ms: 60, photo: 'wing', flip: true }, { ms: 70, word: 'CODE', invert: true },
  { ms: 1100, poster: true },
]
const TAIL_FROM = SEQ.findIndex((f) => f.full) + 1
const POSTER = SEQ.length - 1
const KEY = 'vm-intro-seen'

export function shouldPlay() {
  if (new URLSearchParams(location.search).has('preloader')) return true
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  const nav = performance.getEntriesByType('navigation')[0]
  return nav?.type !== 'back_forward'
}

export default function Preloader({ onDone }) {
  const [stage, setStage] = useState('play') // play → open → gone (no counter: straight into the cuts)
  const [i, setI] = useState(0)
  const [bars, setBars] = useState(0)
  const [snd, setSnd] = useState({ enabled: true, unlocked: false, playing: false })
  useEffect(() => onSound(setSnd), [])
  const timers = useRef([])
  const finished = useRef(false)
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  const finish = () => {
    if (finished.current) return
    finished.current = true
    timers.current.forEach(clearTimeout)
    try { sessionStorage.setItem(KEY, '1') } catch {}
    setBars(1); setStage('open')
    document.documentElement.classList.remove('pl-lock')
    doneRef.current?.()
    setTimeout(() => setStage('gone'), 1150)
  }

  // lock scroll, warm the image cache while the first word frame is on screen
  useEffect(() => {
    document.documentElement.classList.add('pl-lock')
    Object.values(PHOTOS).forEach((p) => { const im = new Image(); im.src = p.src; im.decode?.().catch(() => {}) })
    const key = (e) => { if (e.key === 'Escape' || e.key === 'Enter') finish() }
    addEventListener('keydown', key)
    return () => { removeEventListener('keydown', key); timers.current.forEach(clearTimeout); document.documentElement.classList.remove('pl-lock') }
  }, [])

  // the cut sequence
  useEffect(() => {
    if (stage !== 'play') return
    let t = 0
    const at = (fn, ms) => timers.current.push(setTimeout(fn, ms))
    const starts = SEQ.map((f, k) => { const s = t; at(() => { setI(k); if (f.poster) sfx.open(); else if (f.word || k % 3 === 0) sfx.shutter() }, s); t += f.ms; return s })
    const tail0 = starts[TAIL_FROM], posterAt = starts[POSTER], total = t
    let raf
    const t0 = performance.now()
    const tick = () => {
      const e = performance.now() - t0
      // letterbox in over the fast tail, hold at 13% for the poster, shut at the very end
      const p = Math.min(Math.max(0, e - tail0) / (posterAt - tail0), 1)
      let b = ((1 - Math.cos(p * Math.PI)) / 2) * 0.26
      if (e > total - 280) b = 0.26 + (1 - 0.26) * Math.min(1, (e - (total - 280)) / 280)
      setBars(b)
      if (e < total && !finished.current) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    at(finish, total + 60)
    return () => cancelAnimationFrame(raf)
  }, [stage])

  if (stage === 'gone') return null
  const f = SEQ[i]
  const ph = f.photo && PHOTOS[f.photo]
  const weave = `translate(${((i * 37) % 5) - 2}px, ${((i * 53) % 5) - 2}px)`

  return (
    <div id="preloader" className={stage === 'open' ? 'is-open' : ''} aria-hidden={stage === 'open'} role="dialog" aria-label="Intro">
      {stage === 'play' && !f.poster && (
        <div className={`pl-frame ${f.invert ? 'is-accent' : 'is-black'}`} style={{ transform: weave }}>
          {f.word && <span className={`pl-word ${f.full ? 'is-full' : ''}`}>{f.word}</span>}
          {ph && (
            <div className={`pl-cut ${f.invert ? 'inv' : ''} ${ph.mono || f.mono ? 'mono' : ''}`} style={{ backgroundImage: `url(${ph.src})`, backgroundPosition: ph.pos, transform: f.flip ? 'scaleX(-1)' : undefined, '--gx': `${(i * 97) % 256}px`, '--gy': `${(i * 53) % 256}px` }}>
              <span className="pl-leak" style={{ '--lx': `${(i * 41) % 100}%` }} />
            </div>
          )}
        </div>
      )}

      {stage === 'play' && f.poster && (
        <div className="pl-frame is-black pl-poster">
          <div className="pl-poster-photo" style={{ backgroundImage: `url(${PHOTOS.fuji.src})`, backgroundPosition: '50% 45%' }} />
          <div className="pl-poster-words">{WORDS.map((w, k) => <span key={w} style={{ '--k': k }}>{w}</span>)}</div>
        </div>
      )}

      <span className="pl-bar pl-bar--t" style={stage === 'open' ? undefined : { transform: `scaleY(${bars})` }} />
      <span className="pl-bar pl-bar--b" style={stage === 'open' ? undefined : { transform: `scaleY(${bars})` }} />

      {stage !== 'open' && (
        <div className="pl-ui">
          <button data-sound-toggle className={`pl-sound${snd.enabled && !snd.unlocked ? ' is-tap' : ''}`} onClick={(e) => { e.stopPropagation(); toggleSound() }}>
            {snd.playing ? 'sound on ♪' : snd.enabled ? 'tap for sound ♪' : 'sound off'}
          </button>
          <button className="pl-skip" onClick={finish}>skip intro →</button>
        </div>
      )}
    </div>
  )
}
