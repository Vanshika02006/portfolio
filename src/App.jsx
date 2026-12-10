import { useCallback, useEffect, useRef, useState } from 'react'
import Hero from './Hero.jsx'
import Story, { storyGo } from './story/Story.jsx'
import PaperField from './InkField.jsx'
import Preloader, { shouldPlay } from './Preloader.jsx'
import Lenis from 'lenis'
import { profile, projects } from './data.js'
import { C } from './story/timeline.js'
import { onSound, toggle as toggleSound, sfx } from './sound.js'
import { asset } from './asset.js'

/*
 * Landing: film intro → painted hero.
 * Everything after: one pinned 3D world that cracks open on scroll (geodehabits-style), see story/.
 */

// [number, label, story chapter]
const NAV = [
  ['01', 'Work', C.cards, 'the line-up'],
  ['02', 'Projects', C.show, 'each build up close'],
  ['03', 'Journey', C.journey, 'school to now'],
  ['04', 'Toolbox', C.tools, 'everything I know'],
  ['05', 'Skills', C.modes, 'six modes'],
  ['06', 'Say hello', C.cta, 'hire me'],
]

/** the full-screen menu behind the three lines: paper sheet, big wine links, project previews */
function Menu({ open, close }) {
  useEffect(() => {
    if (!open) return
    window.__lenis?.stop()
    const key = (e) => e.key === 'Escape' && close()
    addEventListener('keydown', key)
    return () => { removeEventListener('keydown', key); window.__lenis?.start() }
  }, [open, close])
  const go = (c) => (e) => { e.preventDefault(); e.stopPropagation(); close(); setTimeout(() => storyGo(c), 380) }
  const featured = projects.filter((p) => p.shot).slice(0, 4)
  return (
    <div className={`menu2${open ? ' show' : ''}`} aria-hidden={!open} role="dialog" aria-label="Menu" data-lenis-prevent>
      <div className="m2-wash" aria-hidden="true" />
      <nav className="m2-nav">
        {NAV.map(([n, l, c, sub], i) => (
          <a key={n} href="#work" style={{ '--i': i }} tabIndex={open ? 0 : -1} onClick={go(c)} data-cursor="go|→">
            <sup>{n}</sup><span className="m2-l">{l}</span><em>{sub}</em>
          </a>
        ))}
      </nav>
      <aside className="m2-side">
        <p className="m2-eye">Selected work</p>
        <div className="m2-grid">
          {featured.map((p, i) => (
            <a key={p.name} className="m2-card" href={p.live || p.code} target="_blank" rel="noreferrer" style={{ '--i': i }} tabIndex={open ? 0 : -1} data-cursor="open|↗">
              <img src={`${p.shot}-sm.jpg`} alt="" loading="lazy" decoding="async" />
              <span><b>{p.name}</b><i>↗</i></span>
            </a>
          ))}
        </div>
        <a className="m2-all" href="#work" onClick={go(C.show)} tabIndex={open ? 0 : -1}>All {projects.length} projects →</a>
      </aside>
      <footer className="m2-foot">
        <a href={`mailto:${profile.email}`} tabIndex={open ? 0 : -1}>{profile.email}</a>
        <a href={profile.github} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1}>GitHub</a>
        <a href={profile.linkedin} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1}>LinkedIn</a>
        <a href={profile.resume} download="Vanshika_Munjal_Resume.pdf" tabIndex={open ? 0 : -1}>Résumé ↓</a>
      </footer>
    </div>
  )
}

// pill sections: label, chapter to jump to, chapters that light it up
const PILL = [
  ['Work', C.cards, [C.title, C.cards, C.grow]],
  ['Skills', C.modes, [C.modes]],
  ['Journey', C.journey, [C.journey, C.numbers]],
  ['Toolbox', C.tools, [C.tools]],
  ['Projects', C.show, [C.show, C.values, C.certs, C.travel]],
]
const HIRE_CH = [C.cta]

/** floating glass pill: follows the story. The section you're in is marked (a sliding ink pill), with a progress line */
function Pill({ onMenu }) {
  const [on, setOn] = useState(false)
  const [ch, setCh] = useState(-1)
  const ind = useRef(null), btns = useRef([]), hire = useRef(null)
  useEffect(() => {
    const check = () => {
      const v = scrollY > innerHeight * 0.88
      setOn(v); document.documentElement.classList.toggle('pill-on', v)
    }
    const onCh = (e) => setCh(e.detail)
    check(); addEventListener('scroll', check, { passive: true }); addEventListener('resize', check); addEventListener('vm-chapter', onCh)
    return () => { removeEventListener('scroll', check); removeEventListener('resize', check); removeEventListener('vm-chapter', onCh); document.documentElement.classList.remove('pill-on') }
  }, [])
  const act = PILL.findIndex(([, , chs]) => chs.includes(ch)), isHire = HIRE_CH.includes(ch)
  // reaching the last page: a soft pop as the marker meets HIRE ME and the button fills with colour
  useEffect(() => { if (!isHire || !on) return; const t = setTimeout(() => sfx.pop(), 620); return () => clearTimeout(t) }, [isHire, on])
  // slide the ink marker under the active item
  useEffect(() => {
    const place = () => {
      const b = act >= 0 ? btns.current[act] : isHire ? hire.current : null, el = ind.current
      if (!el) return
      if (!b || !b.offsetWidth) { el.style.opacity = '0'; return }
      el.style.opacity = '1'; el.style.width = `${b.offsetWidth}px`; el.style.transform = `translateX(${b.offsetLeft}px)`
    }
    place(); const t = setTimeout(place, 420)
    addEventListener('resize', place); return () => { clearTimeout(t); removeEventListener('resize', place) }
  }, [act, isHire, on])
  return (
    <nav className={`pill${on ? ' show' : ''}${isHire ? ' at-hire' : ''}`} aria-label="Sections" aria-hidden={!on}>
      <span ref={ind} className="pill-ink" aria-hidden="true" />
      <a href="#top" className="logo" tabIndex={on ? 0 : -1}><img className="logo-px" src={asset('/favicon.svg')} alt="" width="24" height="24" />{profile.name}<span>♥</span></a>
      {PILL.map(([l, c], i) => (
        <button key={l} ref={(n) => (btns.current[i] = n)} className={`pill-i${i === act ? ' on' : ''}`} tabIndex={on ? 0 : -1} onClick={() => storyGo(c)} aria-current={i === act ? 'location' : undefined}>
          <span>{l}</span>
        </button>
      ))}
      <button ref={hire} className="hire" tabIndex={on ? 0 : -1} onClick={() => storyGo(C.cta)}>Hire me</button>
      <button className="pill-menu" tabIndex={on ? 0 : -1} onClick={onMenu} aria-label="Open menu"><i /><i /><i /></button>
    </nav>
  )
}

const ICONS = {
  github: <path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 2.9.8.1-.6.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2Z" />,
  linkedin: <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.5h4V21H3V9.5Zm6.5 0h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.1c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4V9.5Z" />,
  mail: <path d="M3 5.5h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1Zm1.3 2 7.7 5.6 7.7-5.6H4.3ZM20 9.3l-8 5.8-8-5.8v7.2h16V9.3Z" />,
  doc: <path d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm7 1.5V8h4.5L13 3.5ZM12 10v5.6l2.3-2.3 1.4 1.4L12 18.4l-3.7-3.7 1.4-1.4 2.3 2.3V10h0Z" />,
}
const Icon = ({ n }) => <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[n]}</svg>

/** socials + résumé + sound, always within reach (left edge on desktop, a small row on phones) */
function Dock() {
  const [snd, setSnd] = useState({ enabled: true, unlocked: false, playing: false })
  useEffect(() => onSound(setSnd), [])
  const dock = useRef(null)
  // macOS-style magnification: icons near the pointer swell and lean out
  useEffect(() => {
    const el = dock.current
    if (!el || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const items = [...el.querySelectorAll('.dock-i')]
    let raf = 0, py = null
    const apply = () => {
      raf = 0
      items.forEach((it) => {
        const r = it.getBoundingClientRect(), d = py == null ? 999 : Math.abs(py - (r.top + r.height / 2))
        const k = Math.max(0, 1 - d / 110), sc = 1 + 0.3 * k * k
        // grow from the centre and push neighbours apart, so nothing pokes out of the bar
        it.style.transform = py == null ? '' : `scale(${sc.toFixed(3)})`
        it.style.margin = py == null ? '' : `${((sc - 1) * 18).toFixed(1)}px 0`
      })
    }
    const move = (e) => { py = e.clientY; if (!raf) raf = requestAnimationFrame(apply) }
    const leave = () => { py = null; if (!raf) raf = requestAnimationFrame(apply) }
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave)
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); cancelAnimationFrame(raf) }
  }, [])
  const links = [
    ['github', 'GitHub', profile.github],
    ['linkedin', 'LinkedIn', profile.linkedin],
    ['mail', 'Email', `mailto:${profile.email}`],
  ]
  return (
    <aside ref={dock} className="dock" aria-label="Elsewhere">
      {links.map(([k, l, href], i) => (
        <a key={k} style={{ '--k': i }} className="dock-i" href={href} target={k === 'mail' ? undefined : '_blank'} rel="noreferrer" aria-label={l} data-tip={l}><Icon n={k} /></a>
      ))}
      <a style={{ '--k': 3 }} className="dock-i dock-cv" href={profile.resume} download="Vanshika_Munjal_Resume.pdf" aria-label="Download résumé (PDF)" data-tip="Résumé · PDF"><Icon n="doc" /></a>
      <span className="dock-sep" />
      <button style={{ '--k': 4 }} data-sound-toggle className={`dock-i dock-snd${snd.playing ? ' on' : ''}${snd.enabled && !snd.unlocked ? ' tap' : ''}`} onClick={toggleSound}
        aria-label={snd.playing ? 'Turn sound off' : 'Turn sound on'} data-tip={snd.playing ? 'Sound on' : snd.enabled ? 'Tap for sound' : 'Sound off'}>
        <span className="eq"><i /><i /><i /><i /></span>
      </button>
    </aside>
  )
}

// Cursor ported from the reference (.tc): a ball that squashes along its velocity,
// a 6-dot comet trail chasing it, and a word ("open ↗") over elements with data-cursor.
function Cursor() {
  const root = useRef(null)
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const el = root.current, ball = el.querySelector('.tc-ball__dot'), verb = el.querySelector('.tc-verb'), w = el.querySelector('.tc-verb__w')
    const dots = [...el.querySelectorAll('.tc-trail__dot')].map((d) => ({ el: d, x: -200, y: -200 }))
    const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))
    const g = { x: -200, y: -200, seen: false }, v = { x: null, y: null, vx: 0, vy: 0 }, wp = { x: -200, y: -200 }
    let mode = '', raf, prev = performance.now(), squash = 0
    document.documentElement.classList.add('has-tc')
    const tone = (t) => {
      for (let n = t; n && n.nodeType === 1; n = n.parentElement) {
        if (n.dataset.cursorTone) return n.dataset.cursorTone
        const m = getComputedStyle(n).backgroundColor.match(/[\d.]+/g)
        if (!m || (m.length > 3 && +m[3] < 0.5)) continue
        const [r, gg, bb] = m.map(Number)
        return (0.2126 * r + 0.7152 * gg + 0.0722 * bb) / 255 < 0.4 ? 'dark' : 'light'
      }
      return 'light'
    }
    const read = (t) => {
      const hit = t?.closest?.('[data-cursor]')
      const word = hit ? hit.dataset.cursor : ''
      el.dataset.tone = tone(t)
      if (word === mode) return
      mode = word; el.dataset.mode = word ? 'word' : 'idle'
      if (word) { const [txt, arrow] = word.split('|'); w.replaceChildren(...[...txt].map((c, i) => { const s = document.createElement('span'); s.className = 'tc-ch'; s.style.setProperty('--i', i); s.textContent = c; return s })); if (arrow) { const a = document.createElement('span'); a.className = 'tc-verb__arrow'; a.textContent = arrow; w.append(a) } }
    }
    const move = (e) => {
      g.x = e.clientX; g.y = e.clientY
      if (!g.seen) { g.seen = true; wp.x = g.x; wp.y = g.y; for (const d of dots) { d.x = g.x; d.y = g.y } }
      el.dataset.on = 'true'; read(e.target)
    }
    const down = () => { el.classList.add('is-down'); squash = 0.0001 }
    const up = () => el.classList.remove('is-down')
    const leave = () => { el.dataset.on = 'false' }
    const frame = (t) => {
      const dt = Math.min(0.05, (t - prev) / 1000); prev = t
      if (v.x !== null && dt > 0) { v.vx = ease(v.vx, (g.x - v.x) / dt, 18, dt); v.vy = ease(v.vy, (g.y - v.y) / dt, 18, dt) }
      v.x = g.x; v.y = g.y
      wp.x = ease(wp.x, g.x, 20, dt); wp.y = ease(wp.y, g.y, 20, dt)
      verb.style.transform = `translate3d(${wp.x}px, ${wp.y}px, 0) translate(-50%, -50%)`
      let y = g.y, tf = ''
      if (squash) {                       // click: a little bounce
        squash += dt; const k = Math.min(1, squash / 0.44), b = Math.sin(k * Math.PI)
        y -= b * 10; tf = `scale(${1 + b * 0.25}, ${1 - b * 0.2})`
        if (k >= 1) squash = 0
      } else {
        const sp = Math.hypot(v.vx, v.vy)
        if (sp > 30) { const s = Math.min(0.55, sp / 2600); tf = `rotate(${Math.atan2(v.vy, v.vx)}rad) scale(${1 + s}, ${1 / (1 + s)})` }
      }
      el.querySelector('.tc-ball').style.transform = `translate3d(${g.x}px, ${y}px, 0)`
      let px = g.x, py = y
      for (const d of dots) { d.x = ease(d.x, px, 30, dt); d.y = ease(d.y, py, 30, dt); d.el.style.transform = `translate3d(${d.x}px, ${d.y}px, 0)`; px = d.x; py = d.y }
      ball.style.transform = tf
      raf = requestAnimationFrame(frame)
    }
    const reread = () => g.seen && read(document.elementFromPoint(g.x, g.y))
    // the page can scroll under a still mouse: re-check what's under it (once per frame at most)
    let rq = 0
    const onScroll = () => { if (!g.seen || rq) return; rq = requestAnimationFrame(() => { rq = 0; read(document.elementFromPoint(g.x, g.y)) }) }
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', down); addEventListener('pointerup', up)
    addEventListener('scroll', reread, { passive: true }); document.documentElement.addEventListener('pointerleave', leave)
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf); document.documentElement.classList.remove('has-tc')
      removeEventListener('scroll', onScroll); cancelAnimationFrame(rq); removeEventListener('pointermove', move); removeEventListener('pointerdown', down); removeEventListener('pointerup', up)
      removeEventListener('scroll', reread); document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [])
  return (
    <div ref={root} className="tc" data-on="false" data-mode="idle" data-tone="light" aria-hidden="true">
      <span className="tc-verb"><span className="tc-verb__in"><span className="tc-verb__w" /></span></span>
      <span className="tc-trail">{Array.from({ length: 6 }, (_, i) => <span key={i} className="tc-trail__dot" />)}</span>
      <span className="tc-ball"><span className="tc-ball__in"><span className="tc-ball__dot" /></span></span>
    </div>
  )
}

export default function App() {
  const [menu, setMenu] = useState(false)
  const closeMenu = useCallback(() => setMenu(false), [])
  const [intro] = useState(() => shouldPlay())
  const [ready, setReady] = useState(!intro)

  // buttery smooth scrolling (the reference uses GSAP ScrollSmoother)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 })
    window.__lenis = lenis
    lenis.scrollTo(0, { immediate: true, force: true })
    let raf
    const loop = (t) => { lenis.raf(t); window.__storyTick?.(t); raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop)
    const anchors = (e) => {
      const a = e.target.closest('a[href^="#"]')
      if (!a) return
      const el = document.querySelector(a.getAttribute('href'))
      if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: 0, duration: 1.4 }) }
    }
    document.addEventListener('click', anchors)
    return () => { cancelAnimationFrame(raf); document.removeEventListener('click', anchors); lenis.destroy(); window.__lenis = null }
  }, [])

  useEffect(() => {
    document.body.style.overflow = menu ? 'hidden' : ''
  }, [menu])
  const first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } sfx.whoosh(menu) }, [menu])

  // quiet feedback: a glass tick on hover, a soft pop on press (only once sound is on)
  useEffect(() => {
    let last = null
    const over = (e) => { const t = e.target.closest?.('a, button, [role=tab], input'); if (t && t !== last) { last = t; sfx.tick() } else if (!t) last = null }
    const press = (e) => { if (e.target.closest?.('a, button, [role=tab]') && !e.target.closest('[data-sound-toggle]')) sfx.pop() }
    addEventListener('pointerover', over, { passive: true }); addEventListener('pointerdown', press, { passive: true })
    return () => { removeEventListener('pointerover', over); removeEventListener('pointerdown', press) }
  }, [])

  return (
    <>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <filter id="rough"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="2.2" /></filter>
        <filter id="paste" x="-15%" y="-10%" width="130%" height="125%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="5" result="fat" />
          <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="11" result="tear" />
          <feDisplacementMap in="fat" in2="tear" scale="9" result="torn" />
          <feFlood floodColor="#fbf8f4" /><feComposite in2="torn" operator="in" result="rim" />
          <feGaussianBlur in="torn" stdDeviation="6" result="sh" />
          <feOffset in="sh" dx="3" dy="9" result="sho" />
          <feFlood floodColor="#3a1230" floodOpacity=".28" /><feComposite in2="sho" operator="in" result="shadow" />
          <feMerge><feMergeNode in="shadow" /><feMergeNode in="rim" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="brush" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="7" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="5" result="wobbly" />
          <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="1" seed="3" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.75" result="holes" />
          <feComposite in="wobbly" in2="holes" operator="in" />
        </filter>
      </svg>

      <header className="nav">
        <a href="#top" className="logo"><img className="logo-px" src={asset('/favicon.svg')} alt="" width="30" height="30" />{profile.name}<span>♥</span></a>
        <a className="cv-btn" href={profile.resume} download="Vanshika_Munjal_Resume.pdf" data-cursor="save|↓">Résumé <span aria-hidden="true">↓</span></a>
        <button className={`burger ${menu ? 'x' : ''}`} onClick={() => setMenu(!menu)} aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu}>
          <i /><i /><i />
        </button>
      </header>

      <Menu open={menu} close={closeMenu} />
      <a className="envelope" href={`mailto:${profile.email}`} aria-label="Email Vanshika"><span>♥</span></a>

      {intro && <Preloader onDone={() => setReady(true)} />}
      <PaperField />
      <Cursor />

      <main>
        <Hero name={profile.name} ready={ready} />
        <Story />
      </main>
      <Pill onMenu={() => setMenu(true)} />
      <Dock />
    </>
  )
}
