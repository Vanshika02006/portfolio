/*
 * Tiny synthesized sound kit (Web Audio, no files): soft glass bells for moments,
 * paper and air for transitions. No background drone. Sound is ON by default, but browsers only allow audio after the
 * visitor's first tap / click / key, so it wakes up on that first gesture ("tap for sound").
 */
const KEY = 'vm-sound'
const listeners = new Set()
let ctx = null, master = null, wet = null, enabled = true, unlocked = false
try { enabled = localStorage.getItem(KEY) !== 'off' } catch {}
if (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches && localStorage.getItem(KEY) == null) enabled = false

const emit = () => listeners.forEach((f) => f(state()))
export const state = () => ({ enabled, unlocked, playing: enabled && unlocked })
export const onSound = (f) => { listeners.add(f); f(state()); return () => listeners.delete(f) }

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)()
  master = ctx.createGain(); master.gain.value = enabled ? 1 : 0
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3
  master.connect(comp).connect(ctx.destination)
  // a soft hall: generated impulse (decaying, filtered noise)
  const len = ctx.sampleRate * 2.8, ir = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.35; d[i] = lp * Math.pow(1 - i / len, 2.6) } }
  const conv = ctx.createConvolver(); conv.buffer = ir
  wet = ctx.createGain(); wet.gain.value = 0.55; wet.connect(conv).connect(master)
}

/** call from any user gesture */
export function unlock() {
  try {
    if (!ctx) build()
    if (ctx.state !== 'running') ctx.resume()
    if (!unlocked) { unlocked = true; emit() }
  } catch {}
}
export function setEnabled(on) {
  enabled = on
  try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch {}
  if (on) unlock()
  if (ctx) master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.08)
  emit()
}
export const toggle = () => setEnabled(!(enabled && unlocked))

if (typeof window !== 'undefined') {
  const first = (e) => { if (enabled && !e.target?.closest?.('[data-sound-toggle]')) unlock() }
  ;['pointerdown', 'keydown', 'touchstart'].forEach((e) => addEventListener(e, first, { passive: true, capture: true }))
  document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : unlocked && ctx.resume() })
}

const live = () => ctx && unlocked && enabled && ctx.state === 'running'
const gate = {}
const ok = (name, ms) => { const n = performance.now(); if (gate[name] && n - gate[name] < ms) return false; gate[name] = n; return true }

// pentatonic in D (wine-dark, warm): bells walk up this ladder
const SCALE = [587.33, 659.25, 739.99, 880, 987.77, 1174.66, 1318.51, 1479.98, 1760]

function bell(f, { t = 0, vol = 0.09, dur = 2.2, wetAmt = 0.7, bright = 1 } = {}) {
  const now = ctx.currentTime + t, out = ctx.createGain()
  out.gain.setValueAtTime(0, now); out.gain.linearRampToValueAtTime(vol, now + 0.006); out.gain.exponentialRampToValueAtTime(0.0001, now + dur)
  const dry = ctx.createGain(); dry.gain.value = 1 - wetAmt * 0.5
  out.connect(dry).connect(master); const w = ctx.createGain(); w.gain.value = wetAmt; out.connect(w).connect(wet)
  ;[[1, 1], [2.76, 0.32 * bright], [5.4, 0.12 * bright], [0.5, 0.18]].forEach(([r, a]) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * r
    g.gain.setValueAtTime(a, now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur / (r > 1 ? r * 0.7 : 1))
    o.connect(g).connect(out); o.start(now); o.stop(now + dur + 0.05)
  })
}
function noise(dur) {
  const b = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * dur), ctx.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const s = ctx.createBufferSource(); s.buffer = b; return s
}

export const sfx = {
  /** a chapter arrives: one soft bell, higher as the story goes on */
  chapter(i) { if (!live() || !ok('ch', 350)) return; bell(SCALE[i % SCALE.length] * 0.5, { vol: 0.07, dur: 3.2 }); bell(SCALE[(i + 2) % SCALE.length], { t: 0.09, vol: 0.035, dur: 2.4 }) },
  /** a small step inside a chapter (mode, milestone, project) */
  step(i) { if (!live() || !ok('st', 110)) return; bell(SCALE[i % SCALE.length], { vol: 0.045, dur: 1.4, wetAmt: 0.55 }) },
  /** hover: a barely-there glass tick */
  tick() {
    if (!live() || !ok('tk', 70)) return
    const now = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain()
    o.type = 'sine'; o.frequency.setValueAtTime(2400, now); o.frequency.exponentialRampToValueAtTime(1700, now + 0.05)
    g.gain.setValueAtTime(0.018, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07)
    o.connect(g).connect(master); o.start(now); o.stop(now + 0.08)
  },
  /** click: soft wooden pop */
  pop() {
    if (!live() || !ok('pp', 60)) return
    const now = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain()
    o.type = 'triangle'; o.frequency.setValueAtTime(520, now); o.frequency.exponentialRampToValueAtTime(240, now + 0.09)
    g.gain.setValueAtTime(0.07, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12)
    o.connect(g).connect(master); o.start(now); o.stop(now + 0.14)
  },
  /** air moving: menu, big transitions */
  whoosh(up = true) {
    if (!live() || !ok('wh', 300)) return
    const now = ctx.currentTime, s = noise(0.9), f = ctx.createBiquadFilter(), g = ctx.createGain()
    f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(up ? 300 : 1800, now); f.frequency.exponentialRampToValueAtTime(up ? 1800 : 300, now + 0.7)
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.06, now + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85)
    s.connect(f).connect(g); g.connect(master); g.connect(wet); s.start(now)
  },
  /** paper: the hero page tearing away, postcards */
  paper(vol = 0.05) {
    if (!live() || !ok('pa', 500)) return
    const now = ctx.currentTime, s = noise(0.6), f = ctx.createBiquadFilter(), g = ctx.createGain()
    f.type = 'highpass'; f.frequency.value = 2200
    g.gain.setValueAtTime(0, now)
    for (let k = 0; k < 9; k++) g.gain.linearRampToValueAtTime(vol * (0.3 + Math.random() * 0.7), now + 0.02 + k * 0.055)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.58)
    s.connect(f).connect(g).connect(master); s.start(now)
  },
  /** the stone cracks: a few dry glassy pings, no noise */
  crack() {
    if (!live() || !ok('cr', 900)) return
    for (let k = 0; k < 4; k++) bell(SCALE[5 + (k % 4)] * 1.5, { t: k * 0.08, vol: 0.022, dur: 1.1, wetAmt: 0.8, bright: 0.5 })
  },
  /** the end: a small cadence that comes home (A → C♯ → E, then a sustained D major chord) */
  finale() {
    if (!live() || !ok('fin', 6000)) return
    ;[[880, 0], [1108.73, 0.14], [1318.51, 0.28]].forEach(([f, t]) => bell(f, { t, vol: 0.04, dur: 1.6, wetAmt: 0.6 }))
    ;[293.66, 440, 587.33, 739.99, 1174.66].forEach((f, k) => bell(f, { t: 0.62 + k * 0.035, vol: k ? 0.04 : 0.06, dur: 5.5, wetAmt: 0.85, bright: 0.7 }))
  },
  /** the geode opens: a slow rising arpeggio */
  open() { if (!live() || !ok('op', 4000)) return; [0, 2, 4, 5, 7].forEach((n, k) => bell(SCALE[n], { t: k * 0.11, vol: 0.05, dur: 3.4 })) },
  shutter() {
    if (!live()) return
    const now = ctx.currentTime, s = noise(0.05), f = ctx.createBiquadFilter(), g = ctx.createGain()
    f.type = 'highpass'; f.frequency.value = 1600
    g.gain.setValueAtTime(0.12, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.05)
    s.connect(f).connect(g).connect(master); s.start(now)
  },
}
