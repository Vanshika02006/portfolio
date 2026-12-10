import * as THREE from 'three'
import { mergeVertices, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import opentype from 'opentype.js'
import { OPEN, CA, CH, SHOW, C as K, seg, clamp01, smooth, easeOut, easeInOut, local, cardK } from './timeline.js'
import { asset } from '../asset.js'

/*
 * The 3D world behind the story, rebuilt from the structure of geodehabits.org (REA capture of its
 * Three.js module): a plain stone in a dusk landscape cracks open along a glowing seam into a
 * crystal geode, then the world fades to a pastel plain where a crystal cluster, a 3D wordmark,
 * project cards and a layered crystal carry the chapters. Everything is a pure function of the
 * scroll position `s` (in screens), so scrubbing back and forth is exact.
 * Palette: the portfolio's wine / violet / lilac on cream instead of the reference's.
 */

// ---------- noise
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s) }
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf)
  const l = (a, b, t) => a + (b - a) * t
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k)
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1
}
const fbm = (x, y, z, o = 4) => { let a = 0, f = 1, m = 0.5; for (let i = 0; i < o; i++) { a += vnoise(x * f, y * f, z * f) * m; f *= 2; m *= 0.5 } return a }
// the crack: a jagged surface x = jag(y, z), identical in JS and GLSL
const jag = (y, z) => 0.07 * Math.sin(y * 6.0 + 1.3) + 0.04 * Math.sin(y * 17.0 + z * 3.0) + 0.02 * Math.sin(y * 41.0 - z * 5.0)
const JAG_GLSL = 'float jag(float y, float z){ return 0.07 * sin(y * 6.0 + 1.3) + 0.04 * sin(y * 17.0 + z * 3.0) + 0.02 * sin(y * 41.0 - z * 5.0); }'

// GLSL: value noise, fbm and derivative bump mapping (Mikkelsen) for procedural rock surfaces
const NOISE_GLSL = `
float hsh(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hsh(i), hsh(i + vec3(1,0,0)), f.x), mix(hsh(i + vec3(0,1,0)), hsh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hsh(i + vec3(0,0,1)), hsh(i + vec3(1,0,1)), f.x), mix(hsh(i + vec3(0,1,1)), hsh(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm3(vec3 p){ float a = 0.0, m = 0.5; for (int i = 0; i < 5; i++){ a += vn(p) * m; p = p * 2.03 + 11.7; m *= 0.5; } return a; }
vec3 bumpN(vec3 pos, vec3 n, float h){ vec3 sx = dFdx(pos), sy = dFdy(pos); vec3 r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1);
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * n - g); }
`
/**
 * Turns a MeshStandardMaterial into weathered stone: crevices, ridges, pits, grain, rust stains,
 * quartz specks and a bump-mapped surface, all procedural in object space (no texture files).
 */
function rockify(mat, o) {
  const u = {
    rA: { value: new THREE.Color(o.dark) }, rB: { value: new THREE.Color(o.base) }, rC: { value: new THREE.Color(o.light) }, rS: { value: new THREE.Color(o.stain) },
    rK: { value: new THREE.Vector4(o.scale, o.bump, o.speck ?? 0.5, o.seed ?? 0) },
  }
  const prev = mat.onBeforeCompile
  mat.onBeforeCompile = (sh, r) => {
    Object.assign(sh.uniforms, u)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRk = position;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRk; uniform vec3 rA, rB, rC, rS; uniform vec4 rK; float rkH, rkCav, rkSp;\n${NOISE_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 rkP = vRk * rK.x + rK.w;
        float lo = fbm3(rkP * 0.6);
        float rid = 1.0 - abs(vn(rkP * 3.1) * 2.0 - 1.0);
        float pit = smoothstep(0.74, 0.92, vn(rkP * 7.3 + 3.1));
        float grain = vn(rkP * 27.0);
        rkH = lo * 0.7 + rid * rid * 0.28 - pit * 0.2 + grain * 0.1;
        rkCav = smoothstep(0.05, 0.62, rkH);
        vec3 rc = mix(rA, rB, rkCav);
        rc = mix(rc, rC, smoothstep(0.5, 0.95, rkH + (grain - 0.5) * 0.35) * 0.75);
        rc = mix(rc, rS, smoothstep(0.52, 0.74, fbm3(rkP * 0.33 + 7.0)) * 0.5);
        rkSp = step(0.94, vn(rkP * 61.0)) * rK.z;
        rc = mix(rc, vec3(0.97, 0.95, 0.92), rkSp);
        diffuseColor.rgb *= rc;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor - rkSp * 0.55 + (1.0 - rkCav) * 0.06, 0.05, 1.0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = bumpN(-vViewPosition, normal, rkH * rK.y);')
    if (prev) prev(sh, r)
  }
  mat.customProgramCacheKey = () => 'rock-' + (o.key || 'x')
  return mat
}
const pastelRock = (key, extra = {}) => rockify(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, ...extra }),
  { dark: '#c8b6c6', base: '#ece1ea', light: '#faf5f9', stain: '#efd2de', scale: 2.4, bump: 0.025, speck: 0.35, key })

const C = (h) => new THREE.Color(h)
const NIGHT_BG = C('#0e080d'), PASTEL_BG = C('#f5ecf0'), FOG_N = C('#1a0f17'), GROUND_N = C('#211520'), GROUND_P = C('#f2e8ef')
// crystal palettes: base → mid → tip (peach / rose / violet like the reference's amber / pink / lilac)
const CRYSTAL = [C('#f7c08f'), C('#ec8fb0'), C('#9a6ad8')]
export const MODES = [
  { name: 'Frontend', tint: C('#ffb08a'), bg: C('#f8eae4') },
  { name: 'Backend', tint: C('#b48cf0'), bg: C('#f1eaf7') },
  { name: 'AI / ML', tint: C('#7fb4f5'), bg: C('#e9f0f8') },
  { name: '3D & Motion', tint: C('#f59ac0'), bg: C('#f8e8f0') },
  { name: 'Mobile', tint: C('#8fd6b4'), bg: C('#e8f4ee') },
  { name: 'Cloud & DevOps', tint: C('#f2c96b'), bg: C('#f7f0e2') },
]

export async function createWorld(canvas, { mobile = false, calm = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap

  const scene = new THREE.Scene()
  scene.background = NIGHT_BG.clone()
  scene.fog = new THREE.Fog(C('#1a0f17'), 12, 55)
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.6

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200)
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3()

  // ---------- light
  const hemi = new THREE.HemisphereLight(C('#b9a0d8'), C('#2a1422'), 0.5)
  scene.add(hemi)
  const key = new THREE.DirectionalLight(C('#ffe2d0'), 1.6)
  key.position.set(4, 7, 5); key.castShadow = true
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048)
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 25 })
  key.shadow.bias = -0.0004; key.shadow.radius = 6
  scene.add(key)
  const rim = new THREE.DirectionalLight(C('#9d7cff'), 0.9)
  rim.position.set(-6, 3, -4); scene.add(rim)
  const lantern = new THREE.PointLight(C('#f1d6ff'), 0, 7, 1.4); scene.add(lantern) // follows the mouse: crystals glint as you pass
  const burst = new THREE.PointLight(C('#ffc3d6'), 0, 8, 1.6) // light pouring out of the crack
  burst.position.set(0, 1.1, 0.4); scene.add(burst)

  const env = { time: { value: 0 }, fade: { value: 0 } }

  // ---------- dusk sky (wine horizon, aurora, stars) that dissolves into pastel
  const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...env, past: { value: PASTEL_BG.clone() } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time, fade; uniform vec3 past; varying vec3 vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        float y = vD.y;
        vec3 zen = vec3(0.035, 0.02, 0.045), mid = vec3(0.1, 0.045, 0.1), hor = vec3(0.32, 0.11, 0.2), glow = vec3(0.95, 0.55, 0.55);
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, y));
        c = mix(c, zen, smoothstep(0.15, 0.7, y));
        c += glow * exp(-abs(y - 0.01) * 46.0) * 0.45;
        c = mix(vec3(0.09, 0.05, 0.08), c, smoothstep(-0.04, 0.0, y));
        float az = atan(vD.x, -vD.z);
        float band = n(vec2(az * 3.0 + time * 0.03, 1.7)) * 0.7 + n(vec2(az * 9.0 - time * 0.05, 4.1)) * 0.3;
        float curtain = smoothstep(0.16, 0.3, y) * smoothstep(0.62, 0.34, y + band * 0.18) * smoothstep(0.35, 0.8, band);
        c += mix(vec3(0.6, 0.35, 0.85), vec3(0.85, 0.45, 0.65), smoothstep(0.25, 0.5, y)) * curtain * 0.16;
        // pastel: a soft lilac-to-cream gradient
        vec3 p = mix(past, vec3(0.93, 0.88, 0.95), smoothstep(0.0, 0.6, y));
        // a faint daylight aurora: slow lilac / rose veils, no sparkle
        float vb = n(vec2(az * 2.2 - time * 0.02, 7.3)) * 0.65 + n(vec2(az * 6.0 + time * 0.035, 2.2)) * 0.35;
        float veil = smoothstep(0.08, 0.22, y) * smoothstep(0.62, 0.3, y + vb * 0.2) * smoothstep(0.3, 0.75, vb);
        p = mix(p, mix(vec3(0.8, 0.7, 0.95), vec3(0.96, 0.76, 0.86), smoothstep(0.2, 0.45, y)), veil * 0.38);
        // soft shafts of light falling from high up, slowly breathing
        float ra = atan(vD.x - 0.35, vD.y + 0.2);
        float rays = n(vec2(ra * 26.0, time * 0.05)) * n(vec2(ra * 11.0 + 3.0, time * 0.03 + 5.0));
        p += vec3(1.0, 0.96, 0.98) * smoothstep(0.25, 0.65, rays) * smoothstep(0.05, 0.5, y) * 0.16;
        gl_FragColor = vec4(mix(pow(c, vec3(1.0)), p, fade), 1.0);
        #include <colorspace_fragment>
      }`,
  }))
  scene.add(sky)

  const stars = (() => {
    const N = 900, pos = new Float32Array(N * 3), sz = new Float32Array(N), ph = new Float32Array(N), r = rng(23)
    for (let i = 0; i < N; i++) {
      const a = r() * Math.PI * 2, y = 0.06 + Math.pow(r(), 0.7) * 0.94, rr = Math.sqrt(1 - y * y)
      pos.set([Math.cos(a) * rr * 85, y * 85, Math.sin(a) * rr * 85], i * 3)
      sz[i] = r() < 0.06 ? 2.6 + r() * 1.6 : 0.8 + r() * 1.2; ph[i] = r() * 6.28
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('sz', new THREE.BufferAttribute(sz, 1)); g.setAttribute('ph', new THREE.BufferAttribute(ph, 1))
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { ...env, px: { value: 1 } },
      vertexShader: `attribute float sz, ph; uniform float time, px; varying float vA;
        void main(){ vA = 0.55 + 0.45 * sin(time * (0.8 + fract(ph) * 1.6) + ph * 7.0); vA *= smoothstep(0.0, 18.0, position.y);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = sz * px; }`,
      fragmentShader: 'uniform float fade; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.92, 0.95), smoothstep(0.5, 0.0, d) * vA * (1.0 - fade)); }',
    })
    const p = new THREE.Points(g, m); scene.add(p); return p
  })()

  // ridges: dusk mountains that become soft lilac hills
  function ridge(z, w, hBase, hAmp, seed, night, pastel) {
    const NX = 140, pos = [], idx = []
    for (let i = 0; i <= NX; i++) {
      const x = -w / 2 + w * i / NX, u = i / NX
      const top = hBase + hAmp * (0.55 * (fbm(u * 2.6 + seed, seed, 0.5, 5) + 0.5) + 0.45 * Math.pow(1 - Math.abs(vnoise(u * 8 + seed, seed * 0.7, 2.1)), 3))
      pos.push(x, -2.2, z, x, top, z)
    }
    for (let i = 0; i < NX; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
    const m = new THREE.ShaderMaterial({
      fog: false, uniforms: { ...env, a: { value: C(night[0]) }, b: { value: C(night[1]) }, pa: { value: C(pastel[0]) }, pb: { value: C(pastel[1]) } },
      vertexShader: 'varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 a, b, pa, pb; uniform float fade; varying vec3 vW;
        void main(){ float t = clamp((vW.y + 2.2) / 6.0, 0.0, 1.0); vec3 n = mix(b, a, t); vec3 p = mix(pb, pa, t);
          gl_FragColor = vec4(mix(n, p, fade), 1.0);
          #include <colorspace_fragment>
        }`,
    })
    const mesh = new THREE.Mesh(g, m); scene.add(mesh); return mesh
  }
  ridge(-34, 160, 1.2, 7, 3.1, ['#3a1a2c', '#130a10'], ['#e6d6ea', '#efe3ee'])
  ridge(-22, 120, 0.4, 3.6, 7.7, ['#24101c', '#0f080c'], ['#eadde9', '#f3e9f0'])

  // fireflies: slow motes drifting over the plain. Warm gold at dusk, violet ink by day (no additive glitter)
  const flyU = { o: { value: 0 }, px: { value: 1 } }
  const flies = (() => {
    const N = mobile ? 70 : 130, pos = new Float32Array(N * 3), ph = new Float32Array(N), r = rng(41)
    for (let i = 0; i < N; i++) { pos.set([(r() - 0.5) * 16, 0.2 + r() * 3.2, -6 + r() * 8.5], i * 3); ph[i] = r() * 100 }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('ph', new THREE.BufferAttribute(ph, 1))
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...env, ...flyU },
      vertexShader: `attribute float ph; uniform float time, px; varying float vA;
        void main(){ vec3 p = position; float t = time * 0.18 + ph;
          p += vec3(sin(t * 1.3) * 0.5 + sin(t * 0.7 + ph) * 0.3, sin(t * 0.9 + ph * 2.0) * 0.35, cos(t * 1.1) * 0.4);
          vA = smoothstep(0.15, 1.0, sin(time * (0.6 + fract(ph) * 0.9) + ph * 3.0) * 0.5 + 0.5);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = px * (3.0 + fract(ph * 7.0) * 4.0) * 11.0 / -mv.z; }`,
      fragmentShader: `uniform float fade, o; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5); float core = smoothstep(0.5, 0.0, d); core *= core;
          vec3 c = mix(vec3(1.0, 0.82, 0.5), vec3(0.55, 0.3, 0.75), fade);
          gl_FragColor = vec4(c, core * vA * o * mix(1.0, 0.7, fade));
          #include <colorspace_fragment>
        }`,
    })
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 3; scene.add(p); return p
  })()

  // mist: two low veils of moving noise that sit between the plain and the hills
  const mistMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...env, o: { value: 0 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time, fade, o; varying vec2 vU;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec2 q = vU * vec2(6.0, 1.6);
        float m = n(q + vec2(time * 0.04, 0.0)) * 0.6 + n(q * 2.3 - vec2(time * 0.07, 0.0)) * 0.4;
        float a = smoothstep(0.35, 0.8, m) * smoothstep(0.0, 0.35, vU.y) * smoothstep(1.0, 0.45, vU.y) * smoothstep(0.0, 0.15, vU.x) * smoothstep(1.0, 0.85, vU.x);
        vec3 c = mix(vec3(0.35, 0.2, 0.32), vec3(1.0, 0.97, 1.0), fade);
        gl_FragColor = vec4(c, a * o * 0.55);
        #include <colorspace_fragment>
      }`,
  })
  const mists = [[-9, 1.0, 34], [-15, 1.8, 48]].map(([z, y, w]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 4), mistMat); m.position.set(0, y, z); m.renderOrder = 2; scene.add(m); return m })

  // ground
  const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64), rockify(new THREE.MeshStandardMaterial({ color: C('#211520'), roughness: 0.9 }),
    { dark: '#cfc6cc', base: '#ffffff', light: '#ffffff', stain: '#f6eaf0', scale: 0.7, bump: 0.006, speck: 0.08, key: 'ground' }))
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.01; ground.receiveShadow = true
  scene.add(ground)

  // ---------- stones
  function stoneGeo(seed, detail, bump = 0.26) {
    const g = mergeVertices(new THREE.IcosahedronGeometry(1, detail)), p = g.attributes.position, v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      v.multiplyScalar(1 + bump * fbm(v.x * 1.4 + seed, v.y * 1.4, v.z * 1.4, 4) + 0.035 * vnoise(v.x * 9 + seed, v.y * 9, v.z * 9)); v.y *= 0.72
      p.setXYZ(i, v.x, v.y, v.z)
    }
    g.computeVertexNormals(); return g
  }
  const boulderMat = rockify(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }),
    { dark: '#2a2025', base: '#4b3d42', light: '#72636a', stain: '#5e3d36', scale: 1.5, bump: 0.06, speck: 0.25, key: 'boulder' })
  const boulders = [[-4.6, 0.4, -2.5, 1.5, 1], [-3.2, 0.1, 1.2, 0.8, 2], [4.4, 0.4, -1.5, 1.3, 3], [3.2, 0.05, 1.8, 0.45, 4], [-2.0, 0.05, 2.6, 0.35, 5]].map(([x, y, z, s, seed]) => {
    const m = new THREE.Mesh(stoneGeo(seed, mobile ? 3 : 4), boulderMat); m.position.set(x, y + s * 0.4, z); m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; scene.add(m); return m
  })

  // pastel pebbles scattered on the plain + floating rocks (instanced)
  const pebbleMat = pastelRock('pebble', { transparent: true, opacity: 0 })
  const pebbles = new THREE.InstancedMesh(stoneGeo(9, 2, 0.35), pebbleMat, 46)
  const pebbleData = []
  { const r = rng(5), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler()
    for (let i = 0; i < pebbles.count; i++) {
      const a = r() * Math.PI * 2, d = 3 + Math.pow(r(), 0.6) * 16, s = 0.06 + Math.pow(r(), 3) * 0.6
      const float = i < 9
      const p = new THREE.Vector3(Math.cos(a) * d, float ? 1.2 + r() * 3.2 : s * 0.3, Math.sin(a) * d * 0.7 - 3)
      if (float) { p.x = (r() < 0.5 ? -1 : 1) * (2.2 + r() * 3.5); p.z = -1.5 + r() * 2.5 }
      e.set(r() * 6, r() * 6, r() * 6); q.setFromEuler(e)
      pebbleData.push({ p, q: q.clone(), s, float, ph: r() * 6.28 })
      m4.compose(p, q, new THREE.Vector3(s, s, s)); pebbles.setMatrixAt(i, m4)
    }
  }
  pebbles.castShadow = true; pebbles.receiveShadow = true; pebbles.visible = false
  scene.add(pebbles)

  // ---------- the geode: a knobbly, pitted stone that splits along a jagged seam
  const geode = new THREE.Group(); geode.position.set(0, 1.15, 0); scene.add(geode)
  const crackU = { crack: { value: 0 } }
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, side: THREE.DoubleSide })
  stoneMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, crackU)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 orig; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = orig;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform float crack;\n${JAG_GLSL}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float d = abs(vO.x - jag(vO.y, vO.z));
        float seam = smoothstep(0.016 + 0.03 * crack, 0.0, d) * crack;
        float halo = smoothstep(0.24, 0.0, d) * crack * 0.3;
        totalEmissiveRadiance += vec3(1.0, 0.74, 0.86) * (seam * 3.4 + halo);`)
  }
  rockify(stoneMat, { dark: '#4a3c34', base: '#857466', light: '#c4b29f', stain: '#8e5d40', scale: 2.1, bump: 0.06, speck: 0.45, key: 'geode' })

  // outline: lumpy low-frequency shape + ~180 botryoidal nubs (no egg)
  const GR = 1.35, GS = [1.0, 0.86, 0.95]
  const nubs = []
  { const r = rng(91); for (let i = 0; i < 180; i++) { const z = r() * 2 - 1, a = r() * Math.PI * 2, q = Math.sqrt(1 - z * z); nubs.push([q * Math.cos(a), z, q * Math.sin(a), 0.1 + r() * 0.25, 0.012 + r() * 0.04]) } }
  const shapeR = (x, y, z) => {
    let b = 0
    for (const [nx, ny, nz, rad, amp] of nubs) { const d2 = (x - nx) ** 2 + (y - ny) ** 2 + (z - nz) ** 2, r2 = rad * rad; if (d2 < r2) { const k = 1 - d2 / r2; b += amp * k * k } }
    return 1 + 0.12 * fbm(x * 1.3 + 4.2, y * 1.3, z * 1.3, 3) + 0.06 * vnoise(x * 0.8 + 9, y * 0.8, z * 0.8) + b
  }
  {
    const base = mergeVertices(new THREE.IcosahedronGeometry(1, mobile ? 5 : 6)), p = base.attributes.position, n = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      n.fromBufferAttribute(p, i).normalize()
      const r = GR * shapeR(n.x, n.y, n.z)
      p.setXYZ(i, n.x * r * GS[0], n.y * r * GS[1], n.z * r * GS[2])
    }
    base.computeVertexNormals()
    const flat = base.toNonIndexed(), fp = flat.attributes.position, fn = flat.attributes.normal
    const halves = [[], []], norms = [[], []]
    for (let t = 0; t < fp.count; t += 3) {
      let cx = 0, cy = 0, cz = 0
      for (let k = 0; k < 3; k++) { cx += fp.getX(t + k); cy += fp.getY(t + k); cz += fp.getZ(t + k) }
      const side = cx / 3 > jag(cy / 3, cz / 3) ? 1 : 0
      for (let k = 0; k < 3; k++) { halves[side].push(fp.getX(t + k), fp.getY(t + k), fp.getZ(t + k)); norms[side].push(fn.getX(t + k), fn.getY(t + k), fn.getZ(t + k)) }
    }

    // the cut face follows the real outline; agate rind → banded chalcedony → quartz → amethyst
    const capMat = new THREE.MeshStandardMaterial({ roughness: 0.5, side: THREE.DoubleSide })
    capMat.onBeforeCompile = (sh) => {
      sh.uniforms.time = env.time
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float rn; varying float vRn; varying vec3 vCp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRn = rn; vCp = position;')
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float time; varying float vRn; varying vec3 vCp; float capZone, capSpark;\n${NOISE_GLSL}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 q = vec3(vCp.y, vCp.z, 0.37);
          float r = vRn + (fbm3(q * 2.2 + 3.0) - 0.5) * 0.16 + (vn(q * 11.0) - 0.5) * 0.03;
          float grain = vn(q * 70.0);
          vec3 rind = mix(vec3(0.3, 0.24, 0.21), vec3(0.6, 0.52, 0.45), grain);
          float bf = r * 66.0 + fbm3(q * 4.0) * 5.0;
          float b1 = 0.5 + 0.5 * sin(bf), b2 = 0.5 + 0.5 * sin(bf * 2.3 + 1.7);
          vec3 agate = mix(vec3(0.8, 0.79, 0.85), vec3(0.42, 0.42, 0.6), smoothstep(0.35, 0.95, b1));
          agate = mix(agate, vec3(0.72, 0.52, 0.84), smoothstep(0.6, 1.0, b2) * 0.6);
          agate = mix(agate, vec3(0.62, 0.5, 0.46), smoothstep(0.86, 0.93, r) * 0.6); // rust-stained outer bands
          vec3 quartz = vec3(0.82, 0.8, 0.88) * (0.8 + 0.32 * vn(q * 45.0));
          vec3 cav = mix(vec3(0.14, 0.04, 0.2), vec3(0.5, 0.25, 0.66), smoothstep(0.05, 0.55, r));
          vec3 c = rind;
          c = mix(c, agate, smoothstep(0.95, 0.9, r));
          c = mix(c, quartz, smoothstep(0.67, 0.64, r));
          c = mix(c, cav, smoothstep(0.6, 0.55, r));
          capZone = smoothstep(0.67, 0.6, r);
          float hs = fract(sin(dot(floor(q.xy * 90.0), vec2(12.9898, 78.233))) * 43758.5453);
          capSpark = step(0.972, hs) * capZone * (0.5 + 0.5 * sin(time * 2.5 + hs * 60.0));
          diffuseColor.rgb = c;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.6, 0.18, capZone);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.85, 0.98) * capSpark * 1.5 + diffuseColor.rgb * capZone * 0.1;')
    }
    const capGeo = (dir) => {
      const SEG = 180, pos = [0, 0, 0], rn = [0], nrm = [dir, 0, 0], idx = []
      for (let i = 0; i <= SEG; i++) {
        const a = (i / SEG) * Math.PI * 2, y = Math.cos(a), z = Math.sin(a), r = GR * shapeR(0, y, z) * 0.975
        pos.push(0, y * r * GS[1], z * r * GS[2]); rn.push(1); nrm.push(dir, 0, 0)
      }
      for (let i = 1; i <= SEG; i++) idx.push(0, i, i + 1)
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('rn', new THREE.Float32BufferAttribute(rn, 1))
      g.setIndex(idx); return g
    }
    // druse: hexagonal amethyst points
    const drGeo = (() => {
      const b = new THREE.CylinderGeometry(0.028, 0.034, 0.09, 6, 1); b.translate(0, 0.045, 0)
      const t = new THREE.ConeGeometry(0.028, 0.07, 6, 1); t.translate(0, 0.125, 0)
      const g = mergeGeometries([b.toNonIndexed(), t.toNonIndexed()]); g.computeVertexNormals(); return g
    })()
    const drMat = new THREE.MeshPhysicalMaterial({ roughness: 0.07, metalness: 0, flatShading: true, clearcoat: 0.7, clearcoatRoughness: 0.1, emissive: C('#22082d'), envMapIntensity: 1.7 })
    const pal = [C('#4e2178'), C('#6c34a3'), C('#8f5acb'), C('#b58ae6'), C('#dcc6fb'), C('#f6eaff')]

    geode.userData.halves = halves.map((arr, side) => {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3))
      g.setAttribute('orig', new THREE.Float32BufferAttribute(arr, 3))
      g.setAttribute('normal', new THREE.Float32BufferAttribute(norms[side], 3))
      const half = new THREE.Group(), shell = new THREE.Mesh(g, stoneMat)
      shell.castShadow = shell.receiveShadow = true
      half.add(shell)
      const dir = side ? -1 : 1 // normal of the cut face (left half faces +x)
      const cap = new THREE.Mesh(capGeo(dir), capMat); cap.position.x = dir * -0.004; cap.receiveShadow = true
      half.add(cap)
      const N = mobile ? 160 : 380
      const druse = new THREE.InstancedMesh(drGeo, drMat, N)
      const r = rng(31 + side), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), dv = new THREE.Vector3(), cc = new THREE.Color()
      for (let i = 0; i < N; i++) {
        const ang = r() * Math.PI * 2, f = Math.sqrt(r()) * 0.56, cy = Math.cos(ang), cz = Math.sin(ang)
        const rad = f * GR * shapeR(0, cy, cz)
        const y = cy * rad * GS[1], z = cz * rad * GS[2]
        dv.set(dir * (0.6 + r() * 0.6), (r() - 0.5) * 0.9 - y * 0.5, (r() - 0.5) * 0.9 - z * 0.45).normalize()
        q.setFromUnitVectors(up, dv)
        const s = (0.55 + r() * 1.25) * (1.25 - f * 0.6)
        m4.compose(new THREE.Vector3(dir * -0.03, y, z), q, new THREE.Vector3(s, s * (0.8 + r() * 0.9), s)); druse.setMatrixAt(i, m4)
        const k = clamp01(f / 0.56 + (r() - 0.5) * 0.5)
        druse.setColorAt(i, cc.copy(pal[Math.min(pal.length - 1, Math.floor((1 - k) * 3.2 + r() * 2.6))]))
      }
      half.add(druse)
      geode.add(half)
      return { group: half, dir }
    })
  }

  // ---------- crystals (cluster + single big one + stacked layers)
  function prism(r, h, tip) {
    const body = new THREE.CylinderGeometry(r, r * 1.04, h, 6, 1), cap = new THREE.ConeGeometry(r, tip, 6, 1)
    body.translate(0, h / 2, 0); cap.translate(0, h + tip / 2, 0)
    const g = mergeGeometries([body.toNonIndexed(), cap.toNonIndexed()]); g.computeVertexNormals()
    const p = g.attributes.position, col = [], tc = new THREE.Color(), top = h + tip
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / top
      tc.copy(CRYSTAL[0]).lerp(CRYSTAL[1], smooth(clamp01(t * 1.6))).lerp(CRYSTAL[2], smooth(clamp01((t - 0.55) * 2.2)))
      col.push(tc.r, tc.g, tc.b)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    return g
  }
  const crystalU = { tint: { value: C('#ffffff') }, glow: { value: 0.0 } }
  const crystalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.05, flatShading: true, transparent: true, opacity: 0.94 })
  crystalMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, crystalU)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 tint; uniform float glow;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= tint;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0);
        totalEmissiveRadiance += diffuseColor.rgb * (0.22 + glow) + vec3(1.0, 0.92, 1.0) * fr * 0.35;`)
  }
  const cluster = new THREE.Group(); scene.add(cluster)
  const clusterBase = new THREE.Mesh(stoneGeo(12, 4, 0.18), pastelRock('base'))
  clusterBase.scale.set(0.95, 0.38, 0.8); clusterBase.position.y = 0.05; clusterBase.castShadow = clusterBase.receiveShadow = true
  cluster.add(clusterBase)
  const shards = []
  { const r = rng(77)
    const spec = [[0, 0, 0.17, 1.25, 0.42, 0]]
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + r() * 0.4; spec.push([Math.cos(a) * (0.2 + r() * 0.22), Math.sin(a) * (0.16 + r() * 0.18), 0.06 + r() * 0.08, 0.35 + r() * 0.65, 0.16 + r() * 0.14, a]) }
    spec.forEach(([x, z, rad, h, tip, a], i) => {
      const m = new THREE.Mesh(prism(rad, h, tip), crystalMat)
      m.position.set(x, 0.12, z)
      const lean = i === 0 ? 0 : 0.35 + r() * 0.45
      m.rotation.set(Math.sin(a) * lean, r() * 6, -Math.cos(a) * lean)
      m.castShadow = true
      cluster.add(m); shards.push({ m, k: i === 0 ? 0 : 0.1 + r() * 0.6 })
    })
  }
  // glass orb behind the crystal (fresnel bubble)
  const orb = new THREE.Mesh(new THREE.SphereGeometry(1.55, 64, 32), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { o: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float o; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.0), 2.6); vec3 c = mix(vec3(0.95, 0.9, 1.0), vec3(0.75, 0.6, 0.95), f);
        gl_FragColor = vec4(c, (0.05 + f * 0.55) * o);
        #include <colorspace_fragment>
      }`,
  }))
  orb.position.y = 1.0; cluster.add(orb)

  // single big crystal for the modes chapter, on a stone pedestal
  const solo = new THREE.Group(); scene.add(solo)
  const soloMesh = new THREE.Mesh(prism(0.42, 1.5, 0.6), crystalMat.clone())
  soloMesh.material.onBeforeCompile = crystalMat.onBeforeCompile
  soloMesh.position.y = 0.32; soloMesh.castShadow = true; solo.add(soloMesh)
  const pedestal = new THREE.Mesh(stoneGeo(21, 4, 0.15), pastelRock('base'))
  pedestal.scale.set(1.05, 0.34, 1.0); pedestal.position.y = 0.12; pedestal.castShadow = pedestal.receiveShadow = true; solo.add(pedestal)
  // six small crystals orbit the big one, one per mode; the active one swings to the front and lights up
  const ring = new THREE.Group(); ring.position.y = 0.95; solo.add(ring)
  const sats = MODES.map((md, i) => {
    const mat = new THREE.MeshStandardMaterial({ color: md.tint, emissive: md.tint.clone().multiplyScalar(0.25), roughness: 0.2, metalness: 0.05, flatShading: true, transparent: true, opacity: 0.95 })
    const m = new THREE.Mesh(prism(0.09, 0.26, 0.12), mat)
    const a = (i / MODES.length) * Math.PI * 2
    const pv = new THREE.Group(); pv.position.set(Math.sin(a) * 1.05, 0, Math.cos(a) * 1.05); pv.add(m); m.position.y = -0.19; ring.add(pv)
    return { pv, m, mat }
  })

  // ---------- journey: stepping stones rising into the distance, one crystal per milestone, growing as the path climbs
  const JN = 8
  const stoneAt = (i, out = new THREE.Vector3()) => out.set(-2.6 + i * 1.05 + Math.sin(i * 1.3) * 0.35, 0.1 + i * 0.14, 1.2 - i * 1.35)
  const path = new THREE.Group(); scene.add(path); path.visible = false
  const stepMat = pastelRock('step')
  const steps = Array.from({ length: JN }, (_, i) => {
    const g = new THREE.Group(); stoneAt(i, g.position)
    const st = new THREE.Mesh(stoneGeo(31 + i, 3, 0.2), stepMat); st.scale.set(0.46, 0.24 + i * 0.035, 0.4); st.position.y = -0.05; st.castShadow = st.receiveShadow = true
    const cr = new THREE.Mesh(prism(0.12 + i * 0.014, 0.42 + i * 0.09, 0.2), crystalMat); cr.position.y = 0.1 + i * 0.015; cr.rotation.set(0.12 * Math.sin(i * 2.1), i, 0.1 * Math.cos(i)); cr.castShadow = true
    g.add(st, cr); path.add(g)
    return { g, st, cr }
  })
  // a trail of tiny glowing beads from stone to stone (drawn up to where you are)
  const BEADS = 18 * (JN - 1)
  const beadGeo = new THREE.BufferGeometry(), bp = new Float32Array(BEADS * 3), bt = new Float32Array(BEADS)
  { const a = new THREE.Vector3(), b = new THREE.Vector3()
    for (let k = 0; k < BEADS; k++) { const u = k / 18, i = Math.floor(u), f = u - i; stoneAt(i, a); stoneAt(i + 1, b); a.lerp(b, f); a.y += 0.18 + Math.sin(f * Math.PI) * 0.35; bp.set([a.x, a.y, a.z], k * 3); bt[k] = u } }
  beadGeo.setAttribute('position', new THREE.BufferAttribute(bp, 3)); beadGeo.setAttribute('u', new THREE.BufferAttribute(bt, 1))
  const beadU = { reach: { value: 0 }, px: { value: 1 } }
  const beads = new THREE.Points(beadGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...env, ...beadU },
    vertexShader: `attribute float u; uniform float reach, px, time; varying float vA;
      void main(){ vA = smoothstep(reach + 0.05, reach - 0.4, u) * (0.6 + 0.4 * sin(time * 2.0 - u * 3.0));
        vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = px * 22.0 / -mv.z; }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float c = smoothstep(0.5, 0.0, d);
      gl_FragColor = vec4(mix(vec3(0.66, 0.25, 0.56), vec3(1.0, 0.9, 0.97), c * c), c * vA);
      #include <colorspace_fragment>
    }`,
  }))
  beads.frustumCulled = false; path.add(beads)
  const jGlow = new THREE.PointLight(C('#ffd1ec'), 0, 3.2, 1.5); path.add(jGlow) // the current milestone shines

  // ---------- 3D wordmark "WORK" (Anton, extruded) with the crystal standing in the O
  const word = new THREE.Group(); scene.add(word)
  const letters = []
  const wordMat = new THREE.MeshPhysicalMaterial({ color: C('#1c0c16'), roughness: 0.22, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12 })
  try {
    const font = await opentype.load(asset('/fonts/Anton-Regular.ttf'))
    const size = 2.3, glyphs = font.stringToGlyphs('WORK')
    let x = 0, oCenter = 0
    const scale = size / font.unitsPerEm
    glyphs.forEach((gl, gi) => {
      const path = gl.getPath(0, 0, size), sp = new THREE.ShapePath()
      for (const c of path.commands) {
        if (c.type === 'M') sp.moveTo(c.x, -c.y)
        else if (c.type === 'L') sp.lineTo(c.x, -c.y)
        else if (c.type === 'Q') sp.quadraticCurveTo(c.x1, -c.y1, c.x, -c.y)
        else if (c.type === 'C') sp.bezierCurveTo(c.x1, -c.y1, c.x2, -c.y2, c.x, -c.y)
      }
      const geo = new THREE.ExtrudeGeometry(sp.toShapes(true), { depth: 0.42, curveSegments: 10, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.025, bevelSegments: 4 })
      geo.computeBoundingBox()
      const bb = geo.boundingBox, cx = (bb.min.x + bb.max.x) / 2
      geo.translate(-cx, 0, -0.21)
      const m = new THREE.Mesh(geo, wordMat); m.castShadow = true; m.receiveShadow = true
      const pivot = new THREE.Group(); pivot.add(m); pivot.position.x = x + cx
      word.add(pivot); letters.push(pivot)
      if (gi === 1) oCenter = x + cx
      x += gl.advanceWidth * scale + 0.06
    })
    word.children.forEach((p) => (p.position.x -= x / 2))
    word.userData.o = oCenter - x / 2
  } catch (e) { word.userData.o = 0 }

  // ---------- project cards: a fanned carousel, one card per build, faces carry a real screenshot
  const cardMeshes = []
  const loadImg = (src) => new Promise((res) => { if (!src) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src })
  async function buildCards(projects) {
    try { await Promise.race([Promise.all([document.fonts.load('400 80px Anton'), document.fonts.load('800 30px Figtree'), document.fonts.load('500 20px "Geist Mono"')]), new Promise((r) => setTimeout(r, 2500))]) } catch {}
    const imgs = await Promise.all(projects.map((p) => loadImg(p.shot ? p.shot + '.jpg' : null)))
    const CW = 560, CHh = 750, geo = new RoundedBoxGeometry(1.12, 1.5, 0.045, 4, 0.04)
    const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath() }
    projects.forEach((p, i) => {
      // drawn at 2× (the layout stays in 560×750 units) so the faces stay crisp up close and on retina
      const cv = document.createElement('canvas'); cv.width = CW * 2; cv.height = CHh * 2
      const x = cv.getContext('2d'); x.scale(2, 2); x.imageSmoothingQuality = 'high'
      const grd = x.createLinearGradient(0, 0, 0, CHh); grd.addColorStop(0, '#fffdfb'); grd.addColorStop(1, '#f4ebf2')
      x.fillStyle = grd; x.fillRect(0, 0, CW, CHh)
      // preview: real screenshot, or a branded panel for the mobile / on-device builds
      const PX = 26, PY = 26, PW = CW - 52, PH = 330
      x.save(); rr(x, PX, PY, PW, PH, 22); x.clip()
      const im = imgs[i]
      if (im) { const sc = Math.max(PW / im.width, PH / im.height); x.drawImage(im, PX, PY, im.width * sc, im.height * sc) }
      else {
        const g2 = x.createLinearGradient(PX, PY, PX + PW, PY + PH); g2.addColorStop(0, '#7d1d4a'); g2.addColorStop(1, '#6b3fa0')
        x.fillStyle = g2; x.fillRect(PX, PY, PW, PH)
        x.fillStyle = 'rgba(255,255,255,.12)'; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(PX + PW * (0.15 + k * 0.17), PY + PH * (0.3 + (k % 2) * 0.4), 40 + k * 8, 0, 7); x.fill() }
        x.fillStyle = '#fff'; x.font = '800 54px Figtree, sans-serif'; x.textAlign = 'center'
        x.fillText(p.device === 'phone' && /Hisab/.test(p.name) ? '₹  HisabJi' : '♡  on-device', PX + PW / 2, PY + PH / 2 + 18); x.textAlign = 'left'
      }
      x.restore()
      x.strokeStyle = 'rgba(77,16,48,.12)'; x.lineWidth = 2; rr(x, PX, PY, PW, PH, 22); x.stroke()
      // number, name, kind, link
      x.fillStyle = i % 2 ? '#6b3fa0' : '#7d1d4a'; x.font = '400 118px Anton, Impact, sans-serif'; x.fillText(String(i + 1).padStart(2, '0'), 24, 492)
      x.fillStyle = '#9b7f93'; x.font = '500 19px "Geist Mono", monospace'; x.fillText(`PROJECT ${String(i + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}`, 172, 410)
      x.fillStyle = '#240b1e'; x.font = '800 40px Figtree, sans-serif'
      const words = p.name.split(' '); let line = '', ly = 456
      for (const w of words) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > 360) { x.fillText(line, 172, ly); ly += 44; line = w } else line = t }
      x.fillText(line, 172, ly)
      x.fillStyle = '#8c7486'; x.font = '500 22px Figtree, sans-serif'
      const kind = p.kind.length > 34 ? p.kind.slice(0, 33) + '…' : p.kind; x.fillText(kind, 26, 580)
      x.fillStyle = '#5c4a57'; x.font = '500 18px "Geist Mono", monospace'; x.fillText(p.stack.toUpperCase().slice(0, 40), 26, 618)
      x.fillStyle = '#4d1030'; rr(x, 26, 662, p.live ? 200 : 170, 54, 27); x.fill()
      x.fillStyle = '#fbf3f8'; x.font = '700 22px Figtree, sans-serif'; x.fillText(p.live ? 'Live  ↗' : p.code ? 'Code  ↗' : 'Local build', 50, 696)
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy()
      const face = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false }) /* unlit: the face shows its exact pixels, never washed out by the pastel light or fog */, edge = new THREE.MeshStandardMaterial({ color: C('#efe4ec'), roughness: 0.5 })
      const m = new THREE.Mesh(geo, [edge, edge, edge, edge, face, edge])
      m.castShadow = true; m.receiveShadow = true
      const pivot = new THREE.Group(); m.position.y = 0.75; pivot.add(m); pivot.visible = false
      scene.add(pivot); cardMeshes.push(pivot)
    })
  }

  // compile every shader + upload every texture once, up front: no hitch when a chapter first appears
  async function warm() {
    const vis = []
    scene.traverse((o) => { vis.push([o, o.visible]); o.visible = true })
    try { await renderer.compileAsync(scene, camera) } catch {}
    renderer.render(scene, camera)
    vis.forEach(([o, v]) => { o.visible = v })
  }

  // ---------- state → scene
  let W = 1, H = 1, mode = 0, modeBlend = 0
  const v3 = new THREE.Vector3()
  const tmp = { bg: new THREE.Color(), fog: new THREE.Color(), tint: new THREE.Color() }
  let spin = 0, ringRot = 0
  const jv = new THREE.Vector3(), jv2 = new THREE.Vector3()

  function place(obj, x, y, z, s = 1) { obj.position.set(x, y, z); obj.scale.setScalar(Math.max(1e-4, s)) }
  const wide = () => W / H > 1.1
  // crystal anchor: right of the text on wide screens, centred lower on tall ones
  const side = (x) => (wide() ? x : 0)

  function update({ s: sIn, t, hold = 0, mx = 0, my = 0 }) {
    // sIn ∈ [-1, 0]: the hero page is lifting off; the camera tilts down from the stars to the stone
    const pre = easeInOut(clamp01(sIn + 1)), s = Math.max(0, sIn)
    env.time.value = t
    // ---- chapter weights
    const L = CH.map((_, i) => local(s, i))
    const last = CH.length - 1
    const inCh = (i, a = 0.12, b = 0.88) => (s >= CA[i] - 0.4 && (i === last || s <= CA[i] + CH[i] + 0.4) ? smooth(Math.min(seg(s, CA[i] - 0.35, CA[i] + CH[i] * a), i === last ? 1 : 1 - seg(s, CA[i] + CH[i] * b, CA[i] + CH[i] + 0.35))) : 0)
    // ---- opening
    const hp = Math.max(clamp01(s / OPEN), hold * 0.42)
    const crack = seg(hp, 0.05, 0.3), split = easeInOut(seg(hp, 0.3, 0.64)), fade = smooth(seg(hp, 0.66, 1.0))
    // the toolbox chapter looks up into the daylight sky (the star chart is drawn over it)
    const skyUp = inCh(K.tools, 0.18, 0.82), fe = fade
    env.fade.value = fe
    crackU.crack.value = crack * (1 - split * 0.6)
    const shake = crack * (1 - split) * 0.012
    geode.position.set(Math.sin(t * 50) * shake, 1.15 + Math.sin(t * 43) * shake * 0.6, 0)
    const away = smooth(seg(s, OPEN * 0.8, CA[1]))
    geode.userData.halves.forEach(({ group, dir }) => {
      group.position.set(-dir * (split * 1.35 + away * 3.2), split * 0.12 + away * 1.6, split * 0.25 - away * 1.5)
      group.rotation.set(0, -dir * split * 1.2 + -dir * away * 0.6, -dir * split * 0.12)
    })
    geode.scale.setScalar(1 - away * 0.45)
    geode.visible = s < CA[1] + 0.2
    burst.intensity = Math.sin(clamp01(seg(hp, 0.25, 0.7)) * Math.PI) * 14
    stars.visible = fe < 0.999
    boulders.forEach((b, i) => { b.visible = fade < 0.98; b.position.y = b.scale.x * 0.4 - fade * b.scale.x * 1.6 })
    tmp.bg.copy(NIGHT_BG).lerp(PASTEL_BG, fe)
    scene.fog.color.copy(FOG_N).lerp(PASTEL_BG, fe)
    scene.fog.near = 12 + fe * 2; scene.fog.far = 55 - fe * 25
    ground.material.color.copy(GROUND_N).lerp(GROUND_P, fe)
    hemi.intensity = 0.5 + fe * 0.9; key.intensity = 1.6 + fe * 0.6
    scene.environmentIntensity = 0.6 + fe * 0.4
    // motes + mist: everywhere after the opening, strongest at dusk
    flyU.o.value = smooth(seg(s, OPEN * 0.7, OPEN + 0.4)) * (0.75 + skyUp * 0.35); flies.visible = flyU.o.value > 0.01
    mistMat.uniforms.o.value = smooth(seg(s, OPEN * 0.6, OPEN + 0.6)); mists.forEach((m) => (m.visible = mistMat.uniforms.o.value > 0.01))
    pebbles.visible = fade > 0.01; pebbleMat.opacity = fade

    // floating pebbles bob
    if (pebbles.visible) {
      const m4 = new THREE.Matrix4()
      pebbleData.forEach((d, i) => {
        if (!d.float) return
        const fs = d.s * (1 - skyUp) // floating rocks step aside while the sky is the page
        v3.copy(d.p); v3.y += Math.sin(t * 0.6 + d.ph) * 0.12 + Math.min(6, s - CA[0]) * 0.05 * (i % 2 ? 1 : -1)
        m4.compose(v3, d.q, new THREE.Vector3(fs, fs, fs)); pebbles.setMatrixAt(i, m4)
      })
      pebbles.instanceMatrix.needsUpdate = true
    }


    // wordmark (ch 0): letters rise out of the plain, then sink away
    const wIn = inCh(0, 0.25, 0.8)
    word.visible = wIn > 0.001
    letters.forEach((l, i) => {
      const k = easeOut(clamp01(wIn * 1.4 - i * 0.1))
      l.position.y = (1 - k) * -2.4; l.rotation.x = (1 - k) * 0.5
    })
    word.position.set(0, 0.02, -0.6)
    word.scale.setScalar(wide() ? 1 : Math.max(0.42, (W / H) * 0.95))

    // the crystal cluster: in the O of the wordmark, then right of the text, growing in ch 2
    const g2 = easeOut(L[K.grow])
    let cx = 0, cz = 0, cs = 0, show = 0
    const wOX = (word.userData.o || 0)
    const slots = [
      [K.title, wOX, 0.15, 0.62],          // in the O
      [K.cards, side(2.1), -0.6, 0.0],     // hidden while the cards play
      [K.grow, side(1.75), 0, 0.55 + 0.5 * g2],
      [K.modes, side(1.9), 0, 0.0],        // the solo crystal takes over
      [K.journey, side(1.9), -1.2, 0.0],   // the stepping stones
      [K.numbers, side(2.5), -0.8, 0.0],   // the counters
      [K.tools, 0, -1.0, 0.0],             // the sky
      [K.show, side(1.9), -1.2, 0.0],      // the showcase devices take the stage
      [K.values, side(2.6), -1.2, 0.0],    // the three rule cards take the stage
      [K.certs, side(2.2), -0.4, 0.9],
      [K.travel, side(2.6), -1.2, 0.0],
      [K.cta, 0, -0.2, 0.75],
    ]
    let wsum = 0
    slots.forEach(([i, x, z, sc]) => { const w = inCh(i, 0.2, 0.8); if (w > 0) { cx += x * w; cz += z * w; cs += sc * w; wsum += w } })
    show = clamp01(wsum)
    if (wsum > 0) { cx /= wsum; cz /= wsum; cs /= wsum }
    // the crystal first rises from the opened geode
    const rise = smooth(seg(hp, 0.62, 1.0)) * (1 - seg(s, CA[0], CA[0] + 0.5))
    if (rise > show) { cx = 0; cz = 0.2; cs = 0.7 * rise; show = rise }
    place(cluster, cx, 0, cz, cs * show)
    cluster.visible = cs * show > 0.01
    cluster.rotation.y = t * 0.15 + mx * 0.3
    shards.forEach(({ m, k }) => { const gk = L[K.grow] > 0 && L[K.grow] < 1 ? clamp01((g2 - k * 0.6) * 2) : 1; m.scale.set(1, Math.max(0.05, gk), 1) })
    orb.material.uniforms.o.value = clamp01(inCh(K.grow) + inCh(K.certs) + inCh(K.cta))
    crystalU.glow.value = 0.05

    // project cards (ch 1): a fanned carousel; scrolling slides each build to the front
    const cIn = inCh(K.cards, 0.06, 0.92)
    const n = cardMeshes.length, k = cardK(s, n), baseX = side(1.55)
    const C1 = K.cards, enter = seg(s, CA[C1] - 0.35, CA[C1] + 0.55), exit = seg(s, CA[C1] + CH[C1] - 0.55, CA[C1] + CH[C1] + 0.2)
    cardMeshes.forEach((c, i) => {
      const d = i - k, ad = Math.abs(d)
      c.visible = cIn > 0.001 && d > -2.6 && d < 4.2
      if (!c.visible) return
      const up = easeOut(clamp01(enter * 2.4 - ad * 0.22)), fall = easeInOut(clamp01(exit * 2.2 - ad * 0.15))
      const front = 1 - smooth(clamp01(ad)), past = smooth(clamp01(-d - 0.3)) // shown cards tip over backwards, domino-style
      const x = d >= 0 ? Math.pow(d, 0.85) * 1.3 : -Math.pow(-d, 0.8) * 0.5
      const z = d >= 0 ? -(d * d * 0.16 + d * 0.25) : d * 0.75
      c.position.set(baseX + x, front * 0.08, z + front * 0.35)
      c.rotation.set(-Math.PI / 2 * (1 - up) - fall * 1.45 - past * 1.38, (d >= 0 ? -d * 0.32 : -d * 0.12) + Math.sin(t * 0.6 + i) * 0.015, 0)
      c.scale.setScalar(Math.max(1e-4, (0.9 + front * 0.16) * (wide() ? 1 : 0.8)))
    })

    // single crystal + mode tint + six orbiting satellites (modes chapter)
    const NM = MODES.length, LM = L[K.modes]
    const mIn = inCh(K.modes, 0.08, 0.92)
    const mk = Math.min(NM - 1, Math.floor(LM * NM + 1e-6))
    if (mk !== mode && LM > 0 && LM < 1) { spin += 2.4; mode = mk }
    modeBlend += (mode - modeBlend) * 0.08
    const ia = Math.max(0, Math.min(NM - 1, Math.floor(modeBlend))), ib = Math.min(NM - 1, ia + 1), f = clamp01(modeBlend - ia)
    tmp.tint.copy(MODES[ia].tint).lerp(MODES[ib].tint, f)
    soloMesh.material.color.copy(tmp.tint)
    place(solo, side(0.35), 0, 0.4, mIn * 1.05)
    solo.visible = mIn > 0.01
    spin *= 0.94
    soloMesh.rotation.y = t * 0.35 + ringRot * 0.5 + spin * 0.4
    soloMesh.position.y = 0.32 + Math.sin(t * 1.2) * 0.05 + Math.sin(Math.min(1, spin / 2.4) * Math.PI) * 0.12
    ringRot += (-modeBlend * (Math.PI * 2) / NM - ringRot) * 0.12
    ring.rotation.y = ringRot
    ring.position.y = 0.95 + Math.sin(t * 0.8) * 0.04
    sats.forEach(({ pv, m, mat }, i) => {
      const on = Math.max(0, 1 - Math.abs(i - modeBlend))
      const k = easeOut(clamp01(mIn * 1.6 - i * 0.09))
      pv.scale.setScalar(Math.max(1e-4, k * (0.8 + on * 0.75)))
      pv.position.y = Math.sin(t * 1.1 + i * 1.7) * 0.08 + on * 0.1
      m.rotation.y = t * 0.8 + i
      mat.emissiveIntensity = 1 + on * 2.2
    })
    tmp.fog.copy(MODES[ia].bg).lerp(MODES[ib].bg, f)
    tmp.bg.lerp(tmp.fog, mIn)

    // journey: stones surface one by one; each milestone's crystal grows when you reach it
    const jIn = inCh(K.journey, 0.06, 0.94), jf = smooth(clamp01(L[K.journey] * 1.08 - 0.02)) * (JN - 1)
    path.visible = jIn > 0.005
    if (path.visible) steps.forEach(({ g, cr }, i) => {
      const up = easeOut(clamp01(jIn * 2.2 - i * 0.12))
      const gone = smooth(clamp01(jf - i - 0.7)) // stones behind you sink back into the plain
      g.position.y = stoneAt(i, jv).y - (1 - up) * 1.2 - gone * 1.4
      const reached = smooth(clamp01(jf - i + 1))
      cr.scale.set(1, Math.max(0.05, 0.18 + reached * 0.82), 1)
      cr.rotation.y = i + t * 0.25 * reached
    })
    if (path.visible) {
      beadU.reach.value = jf
      const j0 = Math.round(jf); stoneAt(j0, jv); jGlow.position.set(jv.x, jv.y + 0.75, jv.z + 0.3)
      jGlow.intensity = jIn * (2.5 + Math.sin(t * 2.2) * 0.6)
    }

    // ---- camera
    const night = 1 - fade
    const open = split
    camPos.set(0, 1.25 + 0.15 * night, 5.4 + open * 1.4)
    camLook.set(0, 1.05, 0)
    // pastel chapters: a gentle orbit, a closer look at the cards
    const past = fade
    const c1 = inCh(K.cards)
    camPos.lerp(v3.set(baseX * 0.45, 1.55, 6.3), past * c1)
    camLook.lerp(v3.set(baseX * 0.7, 0.92, 0), past * c1)
    // journey: walk the path, the current stone sits right of the copy
    if (jIn > 0) {
      const j0 = Math.floor(jf), j1 = Math.min(JN - 1, j0 + 1)
      stoneAt(j0, jv).lerp(stoneAt(j1, jv2), smooth(jf - j0))
      const ox = wide() ? -1.15 : 0
      camPos.lerp(v3.set(jv.x + ox + 0.9, jv.y + 1.9, jv.z + 5.8), jIn)
      camLook.lerp(v3.set(jv.x + ox, jv.y + 0.55, jv.z - 0.9), jIn)
    }
    // toolbox: look up into the sky
    const cT = inCh(K.tools)
    camPos.lerp(v3.set(0, 1.1, 6.6), cT)
    camLook.lerp(v3.set(0, 5.2, -10), cT)
    // showcase: a slow drift across the plain behind the devices
    const c4 = inCh(SHOW)
    camPos.lerp(v3.set(Math.sin(L[SHOW] * Math.PI * 2) * 1.2, 1.6, 6.8), past * c4)
    camLook.lerp(v3.set(Math.sin(L[SHOW] * Math.PI * 2 + 0.6) * 0.8, 1.1, 0), past * c4)
    // next stops: drift toward the hills
    const c8 = inCh(K.travel)
    camPos.lerp(v3.set(-0.8, 2.0, 7.4), c8)
    camLook.lerp(v3.set(0.6, 1.9, -6), c8)
    // tall screens: copy sits on top, so push the 3D into the lower half
    if (!wide()) camLook.y += 0.95 * past * (1 - cT) * (1 - jIn * 0.6)
    camLook.y += (1 - pre) * 4.6; camPos.y += (1 - pre) * 0.9; camPos.z += (1 - pre) * 1.6
    camPos.x += mx * 0.25; camPos.y += -my * 0.15
    camera.position.copy(camPos); camera.lookAt(camLook)
    lantern.position.set(camLook.x + mx * 4.2, camLook.y - my * 2.6 + 0.5, camLook.z + 1.6)
    lantern.intensity = fade * 5

    scene.background.copy(tmp.bg)
    if (!fade) scene.background.copy(NIGHT_BG)
  }

  function resize(w, h) {
    W = w; H = h
    const pr = calm ? 1 : mobile ? Math.min(devicePixelRatio, 2) : Math.min(devicePixelRatio, 2, Math.max(1, Math.sqrt(3.2e6 / (w * h))))
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false)
    stars.material.uniforms.px.value = pr; flyU.px.value = pr * (h / 900); beadU.px.value = pr * (h / 900)
    camera.aspect = w / h
    camera.fov = w / h < 0.8 ? 52 : 38
    camera.updateProjectionMatrix()
  }

  return {
    buildCards,
    warm,
    update,
    render: () => renderer.render(scene, camera),
    resize,
    setMode: (i) => { mode = i },
    dispose: () => { renderer.dispose(); pmrem.dispose(); scene.traverse((o) => { o.geometry?.dispose?.(); const m = o.material; (Array.isArray(m) ? m : [m]).forEach((x) => { x?.map?.dispose?.(); x?.dispose?.() }) }) },
  }
}
