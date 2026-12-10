import { useEffect, useRef, useState } from 'react'
import { OPEN, CA, CH, SHOW, TOTAL, C, seg, smooth, local, cardK } from './timeline.js'
import { profile, projects, certs, modes, journey, skills, spoken, postcards, numbers, values } from '../data.js'
import { sfx } from '../sound.js'
import './story.css'
import { asset } from '../asset.js'

/*
 * Everything below the hero, rebuilt on the structure of geodehabits.org (REA capture):
 * one pinned full-screen WebGL world + HTML chapters that fade and rise with the scroll position.
 * Opening: the hero page tears away, then press-and-hold (or scroll) cracks the stone.
 * Chapters: WORK → a 3D carousel of every project → the crystal grows → six modes →
 * the journey (stepping stones) → the toolbox (a constellation in the dusk) → the project showcase
 * (each build live in a browser / phone, with links) → certifications → next stops → hello.
 */

let goTo = () => {}
let goS = () => {} // scroll to a story position (in screens)
/** scroll to chapter i (or -1 for the opening) */
export const storyGo = (i) => goTo(i)

const NM = modes.length, NJ = journey.length
const MODE_FILE = ['Globe.jsx', 'server.js', 'mira.py', 'scene.js', 'Ledger.java', 'deploy.sh']
const NOTES = [
  ['SAP Learning', 'Certified: Generative AI Developer', 'now'],
  ['Oracle University', 'OCI AI Foundations Associate: passed', '2m'],
  ['Oracle', 'AI Agent Studio Foundations: complete', '1h'],
  ['HackerRank', 'You placed Top 10 in the ReactJS contest', 'Mon'],
  ['Google Play', 'HisabJi is live. 100+ downloads.', 'Sun'],
]
const pad = (i) => String(i + 1).padStart(2, '0')
const host = (u) => { try { return new URL(u).host.replace(/^www\./, '') } catch { return '' } }

function Ring({ ringRef }) {
  return (
    <svg className="st-ring" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="17" />
      <circle ref={ringRef} cx="20" cy="20" r="17" className="on" style={{ strokeDashoffset: 107 }} />
    </svg>
  )
}

// the hero's bottom edge, torn: two octaves of noise, sampled once per resize
const tearPts = (w) => {
  const n = Math.max(24, Math.round(w / 18)), pts = []
  const h = (i) => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x) }
  const sn = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return h(i) * (1 - u) + h(i + 1) * u }
  for (let i = 0; i <= n; i++) pts.push([(i / n) * w, (sn(i * 0.22) - 0.5) * 26 + (sn(i * 0.9 + 40) - 0.5) * 9 + (h(i + 99) - 0.5) * 4])
  return pts
}

// each chapter moves in its own way, so the scroll never repeats one motion.
// up / down: rise or drop; l / r: slide in from that side and leave the other way; zoom: settle in scale; fade: opacity only
const MOVE = { [C.cards]: 'l', [C.grow]: 'zoom', [C.modes]: 'fade', [C.journey]: 'up', [C.numbers]: 'down', [C.tools]: 'fade', [C.show]: 'r', [C.values]: 'up', [C.certs]: 'fade', [C.travel]: 'r', [C.cta]: 'zoomout' }
function moveFor(i, vin, vout) {
  const m = MOVE[i] || 'up', a = 1 - vin
  if (m === 'l' || m === 'r') { const d = m === 'l' ? -64 : 64; return `translate3d(${(a * d - vout * d).toFixed(1)}px, 0, 0)` }
  if (m === 'down') return `translate3d(0, ${(-a * 46 + vout * 46).toFixed(1)}px, 0)`
  if (m === 'zoom') return `scale(${(0.93 + 0.07 * vin + 0.05 * vout).toFixed(4)})`
  if (m === 'zoomout') return `scale(${(1 + 0.07 * a).toFixed(4)})`
  if (m === 'fade') return 'none'
  return `translate3d(0, ${(a * 46 - vout * 46).toFixed(1)}px, 0)`
}

function Heading({ a, b, accent = 'b' }) {
  return (
    <h2 className="st-h">
      <span className={accent === 'a' ? 'grad' : ''}>{a}</span>
      <br />
      <span className={accent === 'b' ? 'grad' : 'dim'}>{b}</span>
    </h2>
  )
}

// ---------- phone screens for the two builds that live on a phone / on-device
function ScreenHisab() {
  const rows = [['Sharma General Store', '₹2,300', 'due'], ['Gupta Dairy', '₹850', 'paid'], ['Raju Tailors', '₹1,120', 'due'], ['Verma Electricals', '₹4,000', 'due']]
  return (
    <div className="scr scr-hisab">
      <div className="scr-top"><b>HisabJi</b><span>Thursday</span></div>
      <div className="scr-cards"><div><span>You'll get</span><b>₹12,450</b></div><div><span>You'll give</span><b>₹3,200</b></div></div>
      <ul>{rows.map(([n, a, s]) => <li key={n}><span>{n}</span><em className={s === 'paid' ? 'ok' : 'due'}>{a}</em></li>)}</ul>
      <div className="scr-bars">{[5, 8, 4, 9, 6, 11, 7].map((h, i) => <i key={i} style={{ height: h * 4 }} />)}</div>
      <div className="scr-btn">+ Add entry</div>
      <div className="scr-foot">No data collected · no data shared</div>
    </div>
  )
}
function ScreenChat() {
  return (
    <div className="scr scr-chat">
      <div className="scr-top"><b>Mira</b><span>on-device · Ollama</span></div>
      <div className="bub you">rough day. the build broke again.</div>
      <div className="bub bot">that's the third time this week, huh. want to vent first or debug first?</div>
      <div className="bub you">debug. then vent.</div>
      <div className="bub bot">deal. paste the error, i'll stay calm for both of us.</div>
      <div className="sliders">
        {[['Empathy', 0.82], ['Dominance', 0.22], ['Playfulness', 0.6]].map(([n, v]) => <label key={n}><span>{n}</span><i style={{ '--v': v }} /></label>)}
      </div>
      <div className="scr-foot">0 API calls · memory on</div>
    </div>
  )
}

// ---------- the toolbox as a grimoire: a book that rises, opens and turns its own pages with the scroll
const EMBLEMS = [
  // languages & core: code brackets and a slash
  <g key="c"><path d="M34 32 14 55l20 23" /><path d="M66 32l20 23-20 23" /><path d="M58 24 42 86" /><path d="M30 99h40" /></g>,
  // web: a browser window with a globe inside
  <g key="w"><rect x="10" y="16" width="80" height="68" rx="7" /><path d="M10 29h80" /><circle cx="18" cy="22.5" r="2" /><circle cx="25" cy="22.5" r="2" /><circle cx="32" cy="22.5" r="2" /><circle cx="50" cy="56" r="19" /><path d="M31 56h38M50 37c-9 11-9 27 0 38M50 37c9 11 9 27 0 38M35 45h30M35 67h30" /></g>,
  // data & cloud: a cloud over a database
  <g key="d"><path d="M27 50a10 10 0 0 1 4-19a15 15 0 0 1 28-5a12 12 0 0 1 17 11a9 9 0 0 1 -1 13z" /><path d="M50 54v9" /><ellipse cx="50" cy="70" rx="20" ry="6" /><path d="M30 70v20c0 3.3 9 6 20 6s20-2.7 20-6V70" /><path d="M30 80c0 3.3 9 6 20 6s20-2.7 20-6" /></g>,
  // ai / ml: a small neural network, one neuron lit
  <g key="a"><path d={(() => { const L1 = [30, 55, 80], L2 = [22, 44, 66, 88], L3 = [40, 70]; let d = ''; L1.forEach((a) => L2.forEach((b) => (d += `M24 ${a}L46 ${b}`))); L2.forEach((a) => L3.forEach((b) => (d += `M54 ${a}L76 ${b}`))); return d })()} strokeOpacity=".55" />{[30, 55, 80].map((y) => <circle key={'a' + y} cx="20" cy={y} r="4.5" />)}{[22, 44, 66, 88].map((y) => <circle key={'b' + y} className={y === 44 ? 'lit' : ''} cx="50" cy={y} r="4.5" />)}{[40, 70].map((y) => <circle key={'c' + y} cx="80" cy={y} r="4.5" />)}</g>,
]
const DOMAINS = [
  ['01', 'Languages & Core', 'chapter one', skills['Languages & Core']],
  ['02', 'Web', 'chapter two', skills.Web.map((t) => t.replace('Zoho Creator / Deluge', 'Zoho / Deluge'))],
  ['03', 'Data & Cloud', 'chapter three', skills['Data & Cloud']],
  ['04', 'AI / ML', 'chapter four', skills['AI / ML']],
]
const TOOL_COUNT = DOMAINS.reduce((n, d) => n + d[3].length, 0)
/** the five page turns (cover + four leaves), as [start, end] in the chapter's local progress */
export const GM_TURNS = [[0.06, 0.13], [0.22, 0.29], [0.4, 0.47], [0.58, 0.65], [0.76, 0.83]]
const Corners = () => <span className="gm-corners" aria-hidden="true"><i /><i /><i /><i /></span>
function Plate({ d }) {
  const [num, name, sub, items] = DOMAINS[d]
  return (
    <div className="gm-page gm-plate">
      <span className="gm-num">{num}</span>
      <svg className="gm-art" viewBox="0 0 100 110" aria-hidden="true">{EMBLEMS[d]}</svg>
      <div className="gm-ptxt">
        <h3 className="gm-name">{name}</h3>
        <p className="gm-sub">{sub}</p>
        <svg className="gm-rule" viewBox="0 0 80 12" aria-hidden="true"><path d="M2 6c8-7 12 7 19 0s11-7 19 0 11 7 19 0 12-7 19 0" /></svg>
        <p className="gm-count"><b>{items.length}</b> tools, turn the page</p>
      </div>
      <span className="gm-folio">{d * 2 + 3}</span>
    </div>
  )
}
function Tools({ d }) {
  const [num, name, , items] = DOMAINS[d]
  return (
    <div className="gm-page gm-tools" style={{ '--n': items.length + 1 }}>
      <p className="gm-th" style={{ '--j': 0 }}><span>{num}</span>{name}</p>
      <ul>
        {items.map((t, j) => (
          <li key={t} style={{ '--j': j + 1 }}><b aria-hidden="true">{String(j + 1).padStart(2, '0')}</b><span>{t}</span></li>
        ))}
      </ul>
      <span className="gm-folio">{d * 2 + 4}</span>
    </div>
  )
}
// leaves: [front (right page), back (left page once turned)]. The cover is leaf 0; leaf 5 never turns.
const LEAVES = [
  [
    <div className="gm-cover" key="c">
      <Corners />
      <p className="gm-vol">a book of tools</p>
      <h3 className="gm-title"><span>What</span><span>I Know</span></h3>
      <span className="gm-medal"><img src={asset('/favicon.svg')} alt="" width="64" height="64" /></span>
      <p className="gm-by">Vanshika Munjal</p>
    </div>,
    <div className="gm-page gm-ex" key="x">
      <p className="gm-exl">This book belongs to</p>
      <span className="gm-medal gm-medal-sm"><img src={asset('/favicon.svg')} alt="" width="48" height="48" /></span>
      <p className="gm-exn">Vanshika Munjal</p>
      <p className="gm-exp">Every language, framework and tool I know: <b>{TOOL_COUNT}</b> of them, in four chapters. Turn the pages and they write themselves in.</p>
      <p className="gm-exs"><span>and the languages I speak</span>{spoken.join(' · ')}</p>
    </div>,
  ],
  [
    <div className="gm-page gm-toc" key="t">
      <p className="gm-th">Contents</p>
      <ol>
        {DOMAINS.map(([num, name, sub, items]) => (
          <li key={name}><span className="gm-tn">{num}</span><span className="gm-tt">{name}<small>{sub}</small></span><i className="gm-dots" /><span className="gm-tp">{items.length}</span></li>
        ))}
      </ol>
      <p className="gm-hint">scroll, or tap a page to turn it</p>
    </div>,
    <Plate d={0} key="p0" />,
  ],
  [<Tools d={0} key="t0" />, <Plate d={1} key="p1" />],
  [<Tools d={1} key="t1" />, <Plate d={2} key="p2" />],
  [<Tools d={2} key="t2" />, <Plate d={3} key="p3" />],
]
function Grimoire({ bookRef, leafRefs, onTurn }) {
  // the plates' line art "inks itself in": every stroke gets a unit path length for the dash trick
  useEffect(() => { bookRef.current?.querySelectorAll('.gm-art path, .gm-art circle, .gm-art ellipse, .gm-art rect').forEach((e) => e.setAttribute('pathLength', '1')) }, [bookRef])
  return (
    <div className="gm-stage">
      <div className="gm-aura" aria-hidden="true" />
      <div ref={bookRef} className="gm-book" onClick={onTurn} data-cursor="turn|→">
        <div className="gm-board" aria-hidden="true" />
        <div className="gm-leaf gm-last"><div className="gm-face gm-front" style={{ '--w': 'var(--w4)' }}><Tools d={3} /></div></div>
        {LEAVES.map(([front, back], k) => (
          <div key={k} ref={(e) => (leafRefs.current[k] = e)} className={`gm-leaf${k ? '' : ' gm-coverleaf'}`}>
            <div className="gm-face gm-front" style={{ '--w': `var(--w${k - 1})` }}>{front}</div>
            <div className="gm-face gm-back" style={{ '--w': `var(--w${k})` }}>{back}</div>
          </div>
        ))}
        <div className="gm-sparks" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</div>
      </div>
    </div>
  )
}

/** a build in its natural habitat: a browser window with the real screenshot, or a phone */
function Device({ p, on }) {
  if (p.device === 'phone') {
    const Screen = /Hisab/.test(p.name) ? ScreenHisab : ScreenChat
    return <div className="sh-phone"><div className="notch" /><Screen /></div>
  }
  const inner = (
    <>
      <div className="bw-bar"><i /><i /><i /><span>{host(p.live || p.code)}</span>{p.live && <em>Open ↗</em>}</div>
      <div className="bw-view"><img src={`${p.shot}.jpg`} alt={`${p.name}, live site`} loading={on ? 'eager' : 'lazy'} decoding="async" /></div>
    </>
  )
  return p.live
    ? <a className="sh-browser" href={p.live} target="_blank" rel="noreferrer" tabIndex={on ? 0 : -1} data-cursor="visit|↗">{inner}</a>
    : <div className="sh-browser">{inner}</div>
}

export default function Story() {
  const lantern = useRef(null), root = useRef(null), cv = useRef(null), chs = useRef([]), hint = useRef(null), ring = useRef(null), clip = useRef(null), tear = useRef(null), showBar = useRef(null)
  const [step, setStep] = useState(0) // showcase project
  const [mode, setMode] = useState(0)
  const [card, setCard] = useState(0) // carousel front card
  const [jstep, setJstep] = useState(0) // journey milestone
  const [vstep, setVstep] = useState(0) // rule in focus
  const bookRef = useRef(null), leafRefs = useRef([]) // the toolbox grimoire
  // tap the right page (bottom on phones) to turn forward, the left (top) to turn back: it scrolls to that spread
  const turnPage = (e) => {
    const r = bookRef.current.getBoundingClientRect(), vertical = r.height > r.width * 0.9
    const fwd = vertical ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2
    const n = leafRefs.current.filter((L) => L && parseFloat(L.style.getPropertyValue('--t') || 0) > 0.5).length
    const at = (k) => CA[C.tools] + CH[C.tools] * (k === 0 ? 0.045 : GM_TURNS[k - 1][1] + 0.025)
    if (fwd) n < GM_TURNS.length ? goS(at(n + 1)) : goTo(SHOW)
    else if (n > 0) goS(at(n - 1))
  }
  const numRefs = useRef([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = root.current, canvas = cv.current
    const mobile = innerWidth < 760 || matchMedia('(pointer: coarse)').matches
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    let world, raf, alive = true, sNow = -1, holding = false, holdP = 0, auto = false, last = performance.now(), mx = 0, my = 0, tmx = 0, tmy = 0
    let curStep = -1, curMode = -1, curCard = -1, curJ = -1, curV = -1, flips = 0, numShown = '', edge0 = 1e9, edgeAt = 0, curCh = -2, tone = '', prevS = -2, px = -999, py = -999, lanternShown = '', ringShown = -1, edgeShown = null, pts = tearPts(innerWidth)

    // s = 0 when the hero's bottom edge leaves the top of the screen; s ∈ [-1, 0] is the reveal
    const hero = () => document.querySelector('.hero2')
    const top = () => { const h = hero(); return h ? h.offsetTop + h.offsetHeight : el.getBoundingClientRect().top + scrollY + innerHeight }
    // where the tear sits on the hero page: just under her photo, never over the name
    const measureEdge = () => {
      const h = hero(), ph = h?.querySelector('.hero-photo'), nm = h?.querySelector('.hw--name .hw__t')
      if (!h || !ph || !ph.complete || !ph.naturalHeight) return 1e9
      const ht = h.getBoundingClientRect().top, pb = ph.getBoundingClientRect().bottom - ht, nb = nm ? nm.getBoundingClientRect().bottom - ht : 0
      const e = Math.max(pb - 6, nb + 14)
      return e > h.offsetHeight * 0.55 && e < h.offsetHeight ? e : 1e9
    }
    const scrollToS = (sv) => {
      const y = top() + sv * innerHeight
      if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.6 }); else scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' })
    }
    const LAST = CH.length - 1
    goTo = (i) => scrollToS(i < 0 ? 0 : i === LAST ? CA[LAST] + CH[LAST] * 0.5 : i === SHOW ? CA[SHOW] + CH[SHOW] / 14 : i === C.tools ? CA[i] + CH[i] * 0.045 : CA[i] + Math.min(0.9, CH[i] * 0.35))
    el.__go = scrollToS
    goS = scrollToS

    const drawTear = () => {
      const w = innerWidth, d = [`M0 ${pts[0][1] + 40}`]
      pts.forEach(([x, y]) => d.push(`L${x.toFixed(1)} ${(y + 40).toFixed(1)}`))
      for (let i = pts.length - 1; i >= 0; i--) { const [x, y] = pts[i]; d.push(`L${x.toFixed(1)} ${(y + 40 - 4 - ((i * 7919) % 5)).toFixed(1)}`) }
      tear.current.setAttribute('viewBox', `0 0 ${w} 80`)
      tear.current.querySelector('path').setAttribute('d', d.join(' ') + 'Z')
    }
    drawTear()
    const onResize = () => { pts = tearPts(innerWidth); drawTear(); edgeShown = null }
    addEventListener('resize', onResize)

    const down = (e) => { if (sNow < OPEN * 0.5 && sNow > -0.3 && e.button === 0 && !e.target.closest('a,button')) holding = true }
    const up = () => { holding = false }
    const move = (e) => { tmx = e.clientX / innerWidth - 0.5; tmy = e.clientY / innerHeight - 0.5; px = e.clientX; py = e.clientY }
    el.addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('pointermove', move, { passive: true })

    const tick = (now) => {
      if (!alive) return
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now
      const vh = innerHeight
      const sRaw = (scrollY - top()) / vh
      // Lenis already eases the page and this runs right after it: follow it exactly (no second lag)
      if (window.__lenis || calm) sNow = sRaw
      else { sNow += (sRaw - sNow) * (1 - Math.exp(-dt * 12)); if (Math.abs(sRaw - sNow) < 0.0004) sNow = sRaw }
      mx += (tmx - mx) * (1 - Math.exp(-dt * 3)); my += (tmy - my) * (1 - Math.exp(-dt * 3))

      // the page lifts: clip the world to everything below the hero's (torn) bottom edge
      // the hero's torn bottom edge sits right under her photo (so she stands on the tear), and lifts with the page
      if (now - edgeAt > 700 && scrollY < innerHeight * 0.5) { edgeAt = now; edge0 = measureEdge() }
      const h0 = hero(), heroTop = h0 ? h0.offsetTop - scrollY : 0
      const E = Math.round(Math.min(-sRaw * (vh + 70) - 35, heroTop + edge0)) // ±35px so the ragged edge fully clears both ends
      if (E !== edgeShown) {
        edgeShown = E
        const c = clip.current, tr = tear.current
        if (E >= vh + 30) { c.style.visibility = 'hidden'; tr.style.visibility = 'hidden' }
        else if (E <= -30) { c.style.visibility = 'visible'; c.style.clipPath = 'none'; tr.style.visibility = 'hidden' }
        else {
          c.style.visibility = 'visible'; tr.style.visibility = 'visible'
          c.style.clipPath = `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${(E + y).toFixed(1)}px`).join(',')},100% 100%,0 100%)`
          tr.style.transform = `translate3d(0, ${E - 40}px, 0)`
        }
      }

      // press and hold cracks the stone, then glides into the opening
      if (holding && !auto) holdP = Math.min(1, holdP + dt / 1.3); else if (!auto) holdP = Math.max(0, holdP - dt * 1.5)
      if (holdP >= 1 && !auto) { auto = true; holding = false; scrollToS(OPEN * 0.78); setTimeout(() => { auto = false; holdP = 0 }, 1800) }
      if (holdP > 0.2 && ringShown <= 0.2) sfx.crack()
      if (Math.abs(holdP - ringShown) > 0.004) { ringShown = holdP; ring.current.style.strokeDashoffset = (107 * (1 - holdP)).toFixed(1) }

      // the cursor reads the scene: light ink on the night opening, dark ink on the pastel world
      const tn = sNow < OPEN * 0.72 ? 'dark' : 'light'
      if (tn !== tone) { tone = tn; clip.current.dataset.cursorTone = tn }
      // a soft lantern follows the mouse over the pastel world
      if (lantern.current) {
        const ls = px > -999 && sNow > OPEN * 0.8 && E <= -30 ? `${px - 300}px,${py - 300}px` : 'off'
        if (ls !== lanternShown) { lanternShown = ls; lantern.current.style.opacity = ls === 'off' ? '0' : '1'; if (ls !== 'off') lantern.current.style.transform = `translate3d(${ls},0)` }
      }

      // sound: the page tearing, the stone cracking and opening, a bell for each chapter
      const crossed = (x) => prevS < x && sNow >= x
      if (crossed(OPEN * 0.07)) sfx.crack()
      if (crossed(OPEN * 0.33)) sfx.open()
      let chNow = -1
      for (let i = CH.length - 1; i >= 0; i--) if (sNow >= CA[i] - 0.15) { chNow = i; break }
      if (chNow !== curCh) {
        if (curCh !== -2 && chNow >= 0 && sNow > prevS) chNow === CH.length - 1 ? sfx.finale() : sfx.chapter(chNow)
        curCh = chNow; window.dispatchEvent(new CustomEvent('vm-chapter', { detail: chNow }))
      }
      // counters: scrub with the scroll inside the numbers chapter
      if (Math.abs(sNow - CA[C.numbers] - CH[C.numbers] / 2) < CH[C.numbers]) {
        const ln = local(sNow, C.numbers)
        const txt = numbers.map((x, i) => { const k = 1 - Math.pow(1 - Math.min(1, Math.max(0, ln * 2.3 - i * 0.09)), 3), v = (x.from || 0) + (x.n - (x.from || 0)) * k; return x.d ? v.toFixed(x.d) : String(Math.round(v)) })
        const key = txt.join('|')
        if (key !== numShown) { numShown = key; txt.forEach((t, i) => { const n = numRefs.current[i]; if (n && n.textContent !== t) n.textContent = t }) }
      }
      // grimoire: rise, five page turns, ink progress per spread; a soft chime as each page lands
      if (bookRef.current && Math.abs(sNow - CA[C.tools] - CH[C.tools] / 2) < CH[C.tools]) {
        const lt = local(sNow, C.tools), B = bookRef.current.parentElement.style
        const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
        let glow = 0, nf = 0
        B.setProperty('--rise', smooth(seg(lt, -0.04, 0.06)).toFixed(4))
        GM_TURNS.forEach(([ta, tb], k) => {
          const raw = seg(lt, ta, tb), t = ease(raw), L = leafRefs.current[k]
          if (t > 0.5) nf++
          glow = Math.max(glow, Math.sin(Math.PI * raw))
          B.setProperty(`--t${k}`, t.toFixed(4))
          B.setProperty(`--w${k}`, (1 - Math.pow(1 - seg(lt, tb - 0.03, tb + 0.05), 2)).toFixed(4))
          if (L) { L.style.setProperty('--t', t.toFixed(4)); L.style.setProperty('--z', t > 0.5 ? 1 + k : 7 - k); L.style.setProperty('--sh', Math.sin(Math.PI * t).toFixed(3)) }
        })
        B.setProperty('--glow', glow.toFixed(3))
        if (nf !== flips) { if (nf > flips && chNow === C.tools) sfx.step(nf + 2); flips = nf }
      }
      const vs = Math.min(2, Math.floor(local(sNow, C.values) * 3)); if (vs !== curV) { if (curV >= 0 && chNow === C.values) sfx.step(vs + 4); curV = vs; setVstep(vs) }
      prevS = sNow

      // DOM chapters: fade + rise, eased (opacity / transform only: compositor-cheap)
      if (hint.current) hint.current.style.opacity = (smooth(seg(sNow, -0.35, 0)) * (1 - seg(sNow, 0.05, 0.45))).toFixed(3)
      chs.current.forEach((c, i) => {
        if (!c) return
        const a = CA[i], b = CA[i] + CH[i]
        const vin = smooth(seg(sNow, a - 0.3, a + 0.25)), vout = i === CH.length - 1 ? 0 : smooth(seg(sNow, b - 0.45, b - 0.02))
        const v = Math.min(vin, 1 - vout)
        const vis = v > 0.002
        if (v > 0.55 && !c.classList.contains('is-in')) c.classList.add('is-in')
        else if (v < 0.02 && c.classList.contains('is-in')) c.classList.remove('is-in')
        if (vis || c.style.visibility !== 'hidden') {
          c.style.visibility = vis ? 'visible' : 'hidden'
          c.style.opacity = v.toFixed(3)
          c.style.transform = moveFor(i, vin, vout)
          c.style.setProperty('--l', local(sNow, i).toFixed(4))
        }
      })
      const N = projects.length
      const st = Math.min(N - 1, Math.floor(local(sNow, SHOW) * N)); if (st !== curStep) { if (curStep >= 0 && chNow === SHOW) sfx.step(st); curStep = st; setStep(st) }
      if (showBar.current) showBar.current.style.transform = `scaleY(${local(sNow, SHOW).toFixed(4)})`
      const md = Math.min(NM - 1, Math.floor(local(sNow, C.modes) * NM)); if (md !== curMode) { if (curMode >= 0 && chNow === C.modes) sfx.step(md + 2); curMode = md; setMode(md) }
      const jl = local(sNow, C.journey), js = Math.min(NJ - 1, Math.floor(Math.min(1, Math.max(0, jl * 1.08 - 0.02)) * (NJ - 1) + 0.5)); if (js !== curJ) { if (curJ >= 0 && chNow === C.journey) sfx.step(js); curJ = js; setJstep(js) }
      const cd = Math.round(cardK(sNow, N)); if (cd !== curCard) { if (curCard >= 0 && chNow === C.cards) sfx.step(cd + 1); curCard = cd; setCard(cd) }

      if (world && sNow > -1.02 && sNow < TOTAL + 0.3 && E < vh + 30) {
        world.update({ s: sNow, t: now / 1000, hold: holdP, mx, my })
        world.render()
      }
    }
    // run right after Lenis moves the page (App's loop calls __storyTick), so world and DOM agree each frame
    window.__storyTick = tick
    const own = (now) => { if (!window.__lenis) tick(now); raf = requestAnimationFrame(own) }

    const ro = new ResizeObserver(() => world?.resize(canvas.clientWidth, canvas.clientHeight))
    import('./world.js').then(async ({ createWorld }) => {
      try {
        world = await createWorld(canvas, { mobile, calm })
        if (!alive) return world.dispose()
        world.resize(canvas.clientWidth, canvas.clientHeight)
        ro.observe(canvas)
        await world.buildCards(projects)
        // compile all shaders once the intro is over (so the film never stutters)
        const t0 = performance.now()
        while (alive && document.documentElement.classList.contains('pl-lock') && performance.now() - t0 < 15000) await new Promise((r) => setTimeout(r, 250))
        if (alive) await world.warm()
      } catch (e) { console.warn('story: WebGL unavailable', e); setFailed(true) }
    })
    raf = requestAnimationFrame(own)
    return () => {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); world?.dispose(); removeEventListener('resize', onResize)
      if (window.__storyTick === tick) window.__storyTick = null
      el.removeEventListener('pointerdown', down); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('pointermove', move)
      goTo = () => {}
      goS = () => {}
    }
  }, [])

  const ch = (i) => (n) => (chs.current[i] = n)
  const pickMode = (i) => root.current.__go?.(CA[C.modes] + CH[C.modes] * ((i + 0.5) / NM))
  const pickV = (i) => root.current.__go?.(CA[C.values] + CH[C.values] * ((i + 0.5) / 3))
  const pickJ = (i) => root.current.__go?.(CA[C.journey] + CH[C.journey] * ((i / (NJ - 1) + 0.02) / 1.08))
  const pickStep = (i) => root.current.__go?.(CA[SHOW] + CH[SHOW] * ((i + 0.5) / projects.length))
  const pickCard = (i) => root.current.__go?.(CA[C.cards] + CH[C.cards] * (0.1 + 0.78 * (i / (projects.length - 1))))
  const md = modes[mode], jm = journey[jstep]

  return (
    <section ref={root} id="work" className={`story${failed ? ' is-flat' : ''}`} style={{ height: `${(TOTAL + 2) * 100}vh` }} aria-label="Projects, skills and contact">
      <div className="st-stage">
       <div ref={clip} className="st-clip">
        <canvas ref={cv} className="st-canvas" aria-hidden="true" />
        <div className="st-grain" aria-hidden="true" />
        <div ref={lantern} className="st-lantern" aria-hidden="true" />

        <div ref={hint} className="st-hint">
          <Ring ringRef={ring} />
          <b>Press and hold to crack it open</b>
          <span>or scroll</span>
        </div>

        {/* 0 · wordmark */}
        <div ref={ch(0)} className="ch ch-title">
          <p className="st-tag">Things I build, sized to real people.</p>
          <p className="st-scroll">Scroll</p>
        </div>

        {/* 1 · carousel of every build */}
        <div ref={ch(C.cards)} className="ch ch-left ch-lineup">
          <div className="st-copy">
            <p className="st-eye">{pad(card)} / {pad(projects.length - 1)} · the line-up</p>
            <Heading a="Seven builds." b="All shipped." />
            <p className="st-p">Scroll to slide through them, or jump straight to one.</p>
            <ol className="st-list">
              {projects.map((p, i) => (
                <li key={p.name} className={i === card ? 'on' : ''}>
                  <button onClick={() => pickCard(i)} aria-label={`Show ${p.name}`}><span>{pad(i)}</span>{p.name}</button>
                  {p.link && <a href={p.link} target="_blank" rel="noreferrer" data-cursor="open|↗" aria-label={`Open ${p.name}`}>↗</a>}
                </li>
              ))}
            </ol>
            <button className="st-btn st-ghost st-sm" onClick={() => goTo(SHOW)}>See each one up close ↓</button>
          </div>
        </div>

        {/* 2 · nothing's a toy */}
        <div ref={ch(C.grow)} className="ch ch-left ch-grow">
          <div className="st-copy">
            <h2 className="st-h">Here, <i className="st-gem" aria-hidden="true" /><br /><span className="grad">nothing's</span><br />a toy.</h2>
            <p className="st-p">Every build meets real people: a ledger live on Google Play, an investigator anyone can run in their browser, a climate academy for kids. The crystal keeps growing.</p>
          </div>
        </div>

        {/* modes: six of them, the crystal changes colour and the code writes itself */}
        <div ref={ch(C.modes)} className={`ch ch-left ch-modes m${mode}`}>
          <div className="st-copy">
            <p className="st-eye">Range · {pad(mode)} / {pad(NM - 1)}</p>
            <Heading a="One dev," b="six modes." />
            <div className="st-seg" role="tablist" aria-label="Modes">
              {modes.map((m, i) => <button key={m.name} role="tab" aria-selected={mode === i} className={mode === i ? 'on' : ''} onClick={() => pickMode(i)}>{m.name}</button>)}
            </div>
            <div className="md-body" key={mode}>
              <p className="st-p">{md.line}</p>
              <ul className="md-chips">{md.chips.map((c, i) => <li key={c} style={{ '--i': i }}>{c}</li>)}</ul>
              <div className="md-code" aria-label={`${md.name} code sample`}>
                <div className="md-bar"><i /><i /><i /><span>~/vanshika/{MODE_FILE[mode]}</span></div>
                <pre>{md.code.map((l, i) => {
                  const t = 350 + md.code.slice(0, i).reduce((a, x) => a + x.length * 24 + 160, 0)
                  return <code key={i} style={{ '--n': Math.max(1, l.length), '--t': `${t}ms` }}><span>{l}</span></code>
                })}</pre>
              </div>
            </div>
          </div>
          <div className="st-big" key={`b${mode}`} aria-hidden="true">{md.name}</div>
        </div>

        {/* journey: stepping stones, school to now. The whole path is visible; the current stone opens */}
        <div ref={ch(C.journey)} className="ch ch-left ch-journey">
          <div className="st-copy">
            <p className="st-eye">The path so far · {pad(jstep)} / {pad(NJ - 1)}</p>
            <Heading a="One stone" b="at a time." />
            <ol className="jr-list" aria-label="Milestones" style={{ '--j': jstep }}>
              {journey.map((j, i) => (
                <li key={j.title} className={i === jstep ? 'on' : i < jstep ? 'done' : ''}>
                  <button onClick={() => pickJ(i)} aria-current={i === jstep ? 'step' : undefined}>
                    <i className="jr-dot" aria-hidden="true" />
                    <span className="jr-when">{j.when}</span>
                    <b>{j.title}</b>
                  </button>
                  <div className="jr-body"><div><p>{j.body}</p>{i === NJ - 1 && <p className="jr-note">you are here ↗</p>}</div></div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* in numbers: the counters scrub with the scroll */}
        <div ref={ch(C.numbers)} className="ch ch-left ch-numbers">
          <div className="st-copy">
            <p className="st-eye">In numbers</p>
            <Heading a="Small numbers," b="real people." />
            <p className="st-p">Every figure here comes from shipped work. Scroll and they count up (one of them counts down).</p>
          </div>
          <div className="nm-grid">
            {numbers.map((x, i) => (
              <div key={x.label} className="nm" style={{ '--i': i }}>
                <b>{x.prefix}<span ref={(n) => (numRefs.current[i] = n)}>{x.d ? (x.from || 0).toFixed(x.d) : x.from || 0}</span>{x.suffix}</b>
                <span>{x.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* toolbox: a grimoire that rises, opens and turns its pages with the scroll */}
        <div ref={ch(C.tools)} className="ch ch-tools">
          <div className="gm-head">
            <p className="st-eye">The toolbox</p>
            <Heading a="Every tool I write with," b="bound in one book." />
          </div>
          <Grimoire bookRef={bookRef} leafRefs={leafRefs} onTurn={turnPage} />
        </div>

        {/* project showcase */}
        <div ref={ch(SHOW)} id="projects" className="ch ch-show">
          <div className="sh-copy">
            {projects.map((p, i) => (
              <article key={p.name} className={`sh-item${i === step ? ' on' : ''}`} aria-hidden={i !== step}>
                <p className="st-eye">Project {pad(i)} / {pad(projects.length - 1)} · {p.kind}</p>
                <Heading a={p.h[0]} b={p.h[1]} />
                <p className="st-p">{p.points[0]}</p>
                {p.points.slice(1).map((t) => <p key={t} className="st-p st-sub">{t}</p>)}
                <ul className="sh-chips">{p.stack.split(' · ').map((t) => <li key={t}>{t}</li>)}</ul>
                <div className="st-row">
                  {p.live && <a className="st-btn" href={p.live} target="_blank" rel="noreferrer" tabIndex={i === step ? 0 : -1}>{p.liveLabel || 'Live site'} ↗</a>}
                  {p.code && <a className="st-btn st-ghost" href={p.code} target="_blank" rel="noreferrer" tabIndex={i === step ? 0 : -1}>Code ↗</a>}
                  {!p.live && !p.code && <span className="st-stack">Runs locally on Ollama: no hosted demo</span>}
                </div>
              </article>
            ))}
          </div>
          <div className="sh-stage">
            {projects.map((p, i) => (
              <div key={p.name} className={`sh-dev${i === step ? ' on' : ''}${i < step ? ' past' : ''}`} aria-hidden={i !== step}><Device p={p} on={i === step} /></div>
            ))}
          </div>
          <nav className="sh-index" aria-label="Projects">
            <span className="sh-track"><i ref={showBar} /></span>
            {projects.map((p, i) => (
              <button key={p.name} className={i === step ? 'on' : ''} onClick={() => pickStep(i)}><span>{pad(i)}</span>{p.name}</button>
            ))}
          </nav>
        </div>

        {/* what I build by: three rules, each with proof */}
        <div ref={ch(C.values)} className="ch ch-left ch-values">
          <div className="st-copy">
            <p className="st-eye">How I build · {pad(vstep)} / 03</p>
            <Heading a="Three rules" b="I build by." />
            <p className="st-p">Not a manifesto. Each one is something the projects above already do.</p>
          </div>
          <ol className="vl-list">
            {values.map((v, i) => (
              <li key={v.title} className={i === vstep ? 'on' : i < vstep ? 'done' : ''} style={{ '--i': i }}>
                <button className="vl-n" onClick={() => pickV(i)} aria-label={`Rule ${i + 1}: ${v.title}`}>{['i', 'ii', 'iii'][i]}.</button>
                <h3>{v.title}</h3>
                <p className="vl-line">{v.line}</p>
                <ul>{v.proof.map((t) => { const [k, ...r] = t.split(': '); return <li key={t}><b>{k}</b> {r.join(': ')}</li> })}</ul>
              </li>
            ))}
          </ol>
        </div>

        {/* certified */}
        <div ref={ch(C.certs)} className="ch ch-left ch-lock">
          <div className="st-copy">
            <Heading a="Certified," b="and still curious." />
            <p className="st-p">{certs.slice(0, 3).join(', ')}. Plus OOP from IIT Roorkee and a top-10 finish in HackerRank's ReactJS contest.</p>
          </div>
          <div className="st-phone st-lockphone">
            <div className="notch" />
            <div className="lock">
              <p className="lock-d">Thursday, December 10</p>
              <p className="lock-t">9:41</p>
              <div className="lock-n">
                {NOTES.map(([app, msg, when], i) => (
                  <div key={app + i} className="note" style={{ '--k': i }}><b>{app}</b><span>{msg}</span><em>{when}</em></div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* next stops: the intro's promise, code to see the world */}
        <div ref={ch(C.travel)} className="ch ch-left ch-travel">
          <div className="st-copy">
            <p className="st-eye">Next stops</p>
            <Heading a="Code is" b="my passport." />
            <p className="st-p">The intro wasn't a joke. Building things is how I plan to see the world, and these are pinned to the wall.</p>
            <p className="tv-note">wish list, not a travel log ✈</p>
          </div>
          <div className="tv-wall" aria-label="Places on the wish list">
            {postcards.map((p, i) => (
              <figure key={p.place} className="tv-card" style={{ '--i': i }}>
                <div className="tv-photo"><img src={p.img} alt={`${p.place}, ${p.country}`} loading="lazy" decoding="async" /></div>
                <figcaption><b>{p.place}</b><span>{p.country}</span></figcaption>
                <i className="tv-stamp" aria-hidden="true">{{ USA: 'US', Japan: 'JP', Greece: 'GR', France: 'FR' }[p.country]}</i>
                <i className="tv-mark" aria-hidden="true">NEXT · STOP</i>
              </figure>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div ref={ch(C.cta)} id="hire" className="ch ch-center ch-cta">
          <h2 className="st-h st-c">Start with<br /><span className="grad">a hello.</span></h2>
          <p className="st-p st-c">Got an idea, a role or a problem worth building for? Write to me. The crystal grows either way.</p>
          <div className="st-row st-c">
            <a className="st-btn" href={`mailto:${profile.email}`}>Email me</a>
            <a className="st-btn st-ghost" href={profile.github} target="_blank" rel="noreferrer">See GitHub</a>
            <a className="st-btn st-ghost" href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          </div>
          <ul className="st-quick">
            {projects.filter((p) => p.link).map((p) => <li key={p.name}><a href={p.link} target="_blank" rel="noreferrer">{p.name} ↗</a></li>)}
          </ul>
          <p className="st-foot">Designed and built by {profile.fullName} · {profile.email}</p>
        </div>
       </div>
        <svg ref={tear} className="st-tear" preserveAspectRatio="none" aria-hidden="true"><path /></svg>
      </div>
    </section>
  )
}
