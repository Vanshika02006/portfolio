import { useEffect, useRef, useState } from 'react'
import Scribbles from './Scribbles.jsx'
import { asset } from './asset.js'

/*
 * Hero rebuilt from the reference (REA capture):
 *  - 4:3 container-query stage, cutout anchored bottom-centre, cropped at the hips
 *  - HELLO / {{ first name }} / MEET / NAME hugging the figure, rising out of a clip (60ms stagger)
 *  - byline types char-by-char with a caret once the words land
 *  - rough brush strokes running up both sides of the body + flower doodles in the hair,
 *    revealed with the reference's stepped "scratch" + jitter, golden-ratio beat
 * Extras: mouse parallax (words / figure / strokes on different depths), scroll split.
 */

const BYLINE = 'A FULL-STACK/AI-ML DEV WITH A LITTLE CHAOS.'
const KEY = 'vm-first-name'
export default function Hero({ name = 'Vanshika', ready = true }) {
  const ref = useRef(null)
  const stage = useRef(null)
  const [live, setLive] = useState(false)
  const [first, setFirst] = useState('')
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    try { setFirst(localStorage.getItem(KEY) || '') } catch {}
    
    // mouse parallax + scroll split, eased in rAF
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    let mx = 0, my = 0, cx = 0, cy = 0, raf
    const onMove = (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5 }
    const tick = () => {
      cx += (mx - cx) * 0.08; cy += (my - cy) * 0.08
      const sp = Math.min(1, Math.max(0, scrollY / innerHeight))
      const el = stage.current
      if (el && scrollY < innerHeight * 1.2) { el.style.setProperty('--mx', cx.toFixed(4)); el.style.setProperty('--my', cy.toFixed(4)); el.style.setProperty('--sp', sp.toFixed(4)) }
      raf = requestAnimationFrame(tick)
    }
    if (!reduce) { addEventListener('pointermove', onMove); tick() }
    return () => { removeEventListener('pointermove', onMove); cancelAnimationFrame(raf) }
  }, [])

  useEffect(() => { if (ready) { const t = setTimeout(() => setLive(true), 120); return () => clearTimeout(t) } }, [ready])

  const commit = () => {
    const v = draft.trim().slice(0, 16)
    setFirst(v)
    try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY) } catch {}
    setEditing(false)
  }

  let k = 0
  return (
    <section ref={ref} className={`hero2 ${live ? 'is-live in' : ''}`} id="top">
      <div className="stage" ref={stage}>
        <div className="hero-fig">
          <img className="hero-photo" src={asset('/vanshika-hero2.png')} alt="Vanshika Munjal" />
          <Scribbles live={live} />
        </div>

        <h1 className="sr-only">Hello {first || 'there'}, meet {name === 'Vanshika' ? 'Vanshika Munjal' : name}</h1>
        <div className="hw hw--hello" style={{ '--i': 0 }} aria-hidden="true"><span className="hw__t">Hello</span></div>

        <div className={`hw hw--slot ${first ? 'is-merged' : ''}`} style={{ '--i': 1 }}>
          <span className="hw__t">
            {editing ? (
              <input
                autoFocus value={draft} maxLength={16} aria-label="Your first name"
                style={{ '--len': Math.max(draft.length, 1) }}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commit}
                onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setEditing(false) }}
              />
            ) : (
              <button onClick={() => { setDraft(first); setEditing(true) }} aria-label="Type your first name">
                {first ? first : <>{'{{ '}first name<i className="caret" />{' }}'}</>}
              </button>
            )}
          </span>
        </div>

        <div className="hw hw--meet" style={{ '--i': 2 }} aria-hidden="true"><span className="hw__t">Meet</span></div>
        <div className="hw hw--name" style={{ '--i': 3 }} aria-hidden="true">
          <span className="hw__t">{[...name].map((ch, j) => <span key={j} className="wl" style={{ '--j': j }}>{ch}</span>)}</span>
        </div>

        <p className="byline" aria-label={BYLINE}>
          {BYLINE.split(' ').map((w, wi, arr) => (
            <span key={wi} className="bw">
              {[...w + (wi < arr.length - 1 ? ' ' : '')].map((ch) => {
                const j = k++
                return <span key={j} className="c" data-last={j === BYLINE.length - 1 || undefined} style={{ '--t': `${j * 30}ms` }}>{ch}</span>
              })}
            </span>
          ))}
        </p>
      </div>
    </section>
  )
}
