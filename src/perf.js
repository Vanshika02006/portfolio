// Dev probe, only with ?perf in the URL: logs frame-time stats + long tasks to the console every 2 s.
export function perfProbe() {
  if (!/[?&]perf\b/.test(location.search)) return
  let last = performance.now(), d = [], longT = 0, longMs = 0
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => { longT++; longMs += e.duration })).observe({ type: 'longtask', buffered: true }) } catch {}
  const gl = document.createElement('canvas').getContext('webgl2'), ext = gl?.getExtension('WEBGL_debug_renderer_info')
  const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'n/a'
  const f = (t) => { d.push(t - last); last = t; requestAnimationFrame(f) }
  requestAnimationFrame(f)
  setInterval(() => {
    if (!d.length) return
    const s = [...d].sort((a, b) => a - b), avg = d.reduce((a, b) => a + b, 0) / d.length
    console.log('PERF ' + JSON.stringify({ y: Math.round(scrollY), frames: d.length, fps: +(1000 / avg).toFixed(1), p50: +s[s.length >> 1].toFixed(1), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), max: +s[s.length - 1].toFixed(1), janky: d.filter((x) => x > 25).length, longTasks: longT, longMs: Math.round(longMs), gpu }))
    d = []; longT = 0; longMs = 0
  }, 2000)
}
