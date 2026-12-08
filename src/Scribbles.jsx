import { useEffect, useRef } from 'react'


import { OUTLINE } from './outline.js'

/*
 * Smooth brush strokes that follow her body: each one rides the left or right edge of her
 * traced silhouette (outline.js) at a set distance, with a slow, gentle wobble. The edge is
 * heavily smoothed first, so the curves flow without kinks even where the outline jumps
 * (sleeve tip → legs). 3 strokes on the left, 4 on the right (some hug her, some wander),
 * starting around the shoulders, plus 3 flowers in her hair.
 * Rendered as a loaded brush: a solid, even body with softly textured edges and a light fade.
 * Every coordinate is in figure units (0..1 of the photo box), so the marks scale with it.
 */

const PAD = { l: 0.36, r: 0.36, t: 0.06, b: 0.12 }
const FIG = 292 / 560 // photo aspect (w / h)

const rawEdge = (v) => {
  const xs = []
  for (let i = 0; i < OUTLINE.length; i++) {
    const [ax, ay] = OUTLINE[i], [bx, by] = OUTLINE[(i + 1) % OUTLINE.length]
    if ((ay - v) * (by - v) <= 0 && ay !== by) xs.push(ax + (bx - ax) * (v - ay) / (by - ay))
  }
  return xs.length ? [Math.min(...xs), Math.max(...xs)] : null
}
// edge averaged over a wide window (±0.08 of the height) → long, flowing curves
const edgeAt = (side, v) => {
  let sum = 0, n = 0
  for (let d = -0.08; d <= 0.0801; d += 0.01) {
    const e = rawEdge(Math.min(0.995, Math.max(0.005, v + d)))
    if (e) { sum += side === 'L' ? e[0] : e[1]; n++ }
  }
  return sum / n
}
function hug({ side, v0, v1, off, amp = 0.012, cyc = 1.2, ph = 0 }) {
  const pts = []
  for (let k = 0; k <= 12; k++) {
    const t = k / 12, v = v0 + (v1 - v0) * t
    const wob = Math.sin((t * cyc + ph) * Math.PI * 2) * amp
    pts.push([edgeAt(side, v) + (side === 'L' ? -1 : 1) * (off + wob), v])
  }
  return pts
}

// Each side: one or two strokes ride her outline, the rest wander a little on their own.
// Strokes are spaced so they run alongside each other and never cross.
// Nothing runs head-to-toe: strokes start around the shoulders and several drift on past the photo.
const LEFT = [
  hug({ side: 'L', v0: 0.3, v1: 1.05, off: 0.035, amp: 0.01, cyc: 1.2 }),              // with the body, past the photo
  hug({ side: 'L', v0: 0.42, v1: 0.95, off: 0.105, amp: 0.016, cyc: 1.4, ph: 0.2 }),   // with the body
  [[-0.15, 0.37], [-0.21, 0.45], [-0.18, 0.54], [-0.23, 0.63]],                        // loose, between HELLO and MEET
]
const RIGHT = [
  hug({ side: 'R', v0: 0.3, v1: 0.8, off: 0.035, amp: 0.01, cyc: 1.4 }),               // shoulder → sleeve
  hug({ side: 'R', v0: 0.87, v1: 1.07, off: 0.05, amp: 0.008, cyc: 0.8 }),             // under the sleeve, past the photo
  hug({ side: 'R', v0: 0.4, v1: 0.72, off: 0.11, amp: 0.018, cyc: 1.2, ph: 0.3 }),     // a looser echo, never touching the first
  [[1.15, 0.37], [1.21, 0.48], [1.16, 0.6], [1.19, 0.7]],                           // loose, clear of the words
]
const STROKES = [...LEFT, ...RIGHT].map((pts) => ({ pts }))
const FLOWERS = [
  { u: 0.3, v: 0.07, r: 0.07, rot: 0.3 },
  { u: 0.17, v: 0.19, r: 0.066, rot: 1.5 },
  { u: 0.27, v: 0.31, r: 0.06, rot: 2.4 },
]

function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
// smooth 1D value noise in [0,1]
function noise1(table) {
  return (x) => { const i = Math.floor(x), f = x - i, a = table[i & 255], b = table[(i + 1) & 255], s = f * f * (3 - 2 * f); return a + (b - a) * s }
}

function catmull(pts, step) {
  const out = []
  const P = [pts[0], ...pts, pts[pts.length - 1]]
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]]
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step))
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t
      out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)))
    }
  }
  out.push(pts[pts.length - 1])
  return out
}

export default function Scribbles({ live, color = '#7d1d4a' }) {
  const cv = useRef(null)
  const api = useRef({})

  useEffect(() => {
    const canvas = cv.current, ctx = canvas.getContext('2d')
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf, marks = [], unit = 1, t0 = 0, done = false

    // figure units -> canvas px
    const toPx = ([u, v]) => [(u + PAD.l) * unit * FIG, (v + PAD.t) * unit]

    function build() {
      const r = rng(7)
      const W = unit * FIG * 0.019 // base stroke width ≈ 2% of the photo width
      marks = []
      STROKES.forEach((s, si) => {
        const px = catmull(s.pts.map(toPx), 1.4)
        const tbl = Array.from({ length: 256 }, r), nz = noise1(tbl)
        const n = px.length
        const samples = px.map((p, i) => {
          const a = px[Math.max(0, i - 2)], b = px[Math.min(n - 1, i + 2)]
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
          const t = i / (n - 1)
          const taper = Math.pow(Math.min(1, t / 0.03), 0.4) * Math.pow(Math.min(1, (1 - t) / 0.08), 0.8)
          const ink = 1 - Math.pow(Math.max(0, (t - 0.35) / 0.65), 1.3) * 0.85 // paint running out
          const w = W * (s.w || 1) * (0.35 + 0.65 * taper) * (0.9 + 0.1 * ink) * (0.95 + 0.1 * nz(i * 0.012 + si * 9))
          return { x: p[0], y: p[1], nx: -(b[1] - a[1]) / len, ny: (b[0] - a[0]) / len, w, t, ink, speck: r() < 0.002 ? [r() < 0.5 ? -1 : 1, 0.55 + r() * 0.5, 0.35 + r() * 0.5] : null }
        })
        const B = 8
        const bristles = Array.from({ length: B }, (_, b) => {
          const o = (b / (B - 1) - 0.5) * 2
          return { o, seed: r() * 200, edge: Math.abs(o) }
        })
        marks.push({ kind: 'stroke', samples, bristles, nz, drawn: 1, start: (si * 0.618034 % 1) * 700 + si * 90 + 150, dur: 560 + n * 0.55 })
      })
      FLOWERS.forEach((f, fi) => {
        const [cx, cy] = toPx([f.u, f.v]), R = f.r * unit * FIG
        const petals = Array.from({ length: 5 }, (_, k) => {
          const a = f.rot + (k / 5) * Math.PI * 2 + (r() - 0.5) * 0.35
          const len = R * (0.78 + r() * 0.36), half = R * (0.2 + r() * 0.1)
          const outline = []
          for (let j = 0; j <= 18; j++) { // teardrop: narrow at the centre, round at the tip
            const s = j / 18, th = s * Math.PI
            const along = Math.sin(th / 2) * len, side = Math.sin(th) * half * (0.6 + 0.4 * Math.sin(th / 2))
            const jit = 1 + (r() - 0.5) * 0.22
            outline.push([along * jit, side * jit])
          }
          for (let j = 18; j >= 0; j--) { const [al, sd] = outline[j]; outline.push([al * (1 + (r() - 0.5) * 0.15), -sd * (1 + (r() - 0.5) * 0.2)]) }
          const holes = Array.from({ length: 2 + Math.floor(r() * 3) }, () => [len * (0.3 + r() * 0.6), half * (r() - 0.5) * 0.9, R * (0.03 + r() * 0.05)])
          return { a, outline, holes }
        })
        const specks = Array.from({ length: 3 }, () => { const a = r() * 6.28, d = R * (0.95 + r() * 0.4); return [Math.cos(a) * d, Math.sin(a) * d, R * (0.02 + r() * 0.03)] })
        marks.push({ kind: 'flower', cx, cy, petals, specks, drawn: 0, start: 1350 + fi * 170, dur: 300 })
      })
    }

    function strokeRange(m, from, to) {
      ctx.lineCap = 'round'
      for (const b of m.bristles) {
        const thr = b.edge > 0.8 ? 0.18 : 0.01
        for (let i = Math.max(1, from); i < to; i++) {
          const p = m.samples[i], q = m.samples[i - 1]
          const spent = 1 - p.ink // as the brush empties, outer bristles quit first, then the rest streak out
          const dry = thr + spent * 0.7 * (0.4 + b.edge)
          if (m.nz(b.seed + i * (0.045 + spent * 0.05)) < dry) continue
          const off = b.o * p.w * 0.46, offq = b.o * q.w * 0.46
          ctx.globalAlpha = 0.18 + 0.82 * p.ink
          ctx.lineWidth = Math.max(0.6, (p.w / m.bristles.length) * 2.1)
          ctx.beginPath()
          ctx.moveTo(q.x + q.nx * offq, q.y + q.ny * offq)
          ctx.lineTo(p.x + p.nx * off, p.y + p.ny * off)
          ctx.stroke()
        }
      }
      for (let i = Math.max(1, from); i < to; i++) { // dry crumbs just off the edge
        const p = m.samples[i]
        if (!p.speck) continue
        const [side, d, rr] = p.speck
        ctx.globalAlpha = 0.3 + 0.7 * p.ink
        ctx.beginPath(); ctx.arc(p.x + p.nx * side * p.w * d, p.y + p.ny * side * p.w * d, Math.max(0.5, p.w * rr * 0.25), 0, 6.283); ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    function flowerUpTo(m, k) {
      const target = Math.min(5, Math.floor(k * 5.999))
      for (let pi = m.drawn; pi < target; pi++) {
        const pe = m.petals[pi]
        ctx.save(); ctx.translate(m.cx, m.cy); ctx.rotate(pe.a)
        ctx.beginPath(); pe.outline.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill()
        ctx.globalCompositeOperation = 'destination-out'
        pe.holes.forEach(([x, y, rr]) => { ctx.beginPath(); ctx.ellipse(x, y, rr * 1.8, rr, 0, 0, 6.283); ctx.fill() })
        ctx.globalCompositeOperation = 'source-over'
        ctx.restore()
        if (pi === 4) m.specks.forEach(([x, y, rr]) => { ctx.beginPath(); ctx.arc(m.cx + x, m.cy + y, rr, 0, 6.283); ctx.fill() })
      }
      m.drawn = Math.max(m.drawn, target)
    }

    function draw(at) {
      ctx.fillStyle = color; ctx.strokeStyle = color
      let busy = false
      for (const m of marks) {
        const k = Math.max(0, Math.min(1, (at - m.start) / m.dur))
        if (k < 1) busy = true
        if (m.kind === 'stroke') {
          const e = k < 1 ? 1 - Math.pow(1 - k, 2.4) : 1
          const to = Math.round(e * m.samples.length)
          if (to > m.drawn) { strokeRange(m, m.drawn, to); m.drawn = to }
        } else flowerUpTo(m, k)
      }
      return busy
    }

    function size() {
      const r = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1)
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr)
      unit = canvas.height / (1 + PAD.t + PAD.b)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      build()
    }

    const run = (now) => {
      if (!t0) t0 = now
      if (draw(now - t0)) raf = requestAnimationFrame(run); else done = true
    }
    api.current.start = () => {
      if (api.current.started) return
      api.current.started = true
      if (reduce) { draw(1e9); done = true } else raf = requestAnimationFrame(run)
    }

    size()
    if (api.current.pending) api.current.start()
    let lastW = canvas.width
    const ro = new ResizeObserver(() => {
      const r = canvas.getBoundingClientRect()
      if (Math.abs(Math.round(r.width * Math.min(2, devicePixelRatio || 1)) - lastW) < 2) return
      size(); lastW = canvas.width
      if (done) draw(1e9); else if (api.current.started) { t0 = 0 }
    })
    ro.observe(canvas)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); api.current.started = false }
  }, [color])

  useEffect(() => {
    if (!live) return
    if (api.current.start) api.current.start(); else api.current.pending = true
  }, [live])

  return (
    <canvas
      ref={cv}
      className="scribbles"
      aria-hidden="true"
      style={{ left: `${-PAD.l * 100}%`, top: `${-PAD.t * 100}%`, width: `${(1 + PAD.l + PAD.r) * 100}%`, height: `${(1 + PAD.t + PAD.b) * 100}%` }}
    />
  )
}
