import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { asset } from './asset.js'

/*
 * Three.js paper: a scanned cold-press watercolour sheet (ambientCG Paper001, CC0) —
 * colour + normal + height maps — lit by a low raking light that follows the cursor,
 * so the paper's tooth casts real micro-shadows. The sheet scrolls with the page.
 * Re-renders only when the light or scroll changes.
 */
export default function PaperField() {
  const host = useRef(null)

  useEffect(() => {
    const el = host.current
    let renderer
    try { renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' }) } catch { return }
    const dpr = Math.min(devicePixelRatio, 2)
    renderer.setPixelRatio(dpr)
    el.appendChild(renderer.domElement)

    const load = (src) => {
      const t = new THREE.TextureLoader().load(src, () => request())
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.anisotropy = 4
      return t
    }
    const uniforms = {
      uColor: { value: load(asset('/paper/Color.jpg')) },
      uNormal: { value: load(asset('/paper/NormalGL.jpg')) },
      uHeight: { value: load(asset('/paper/Displacement.jpg')) },
      uRes: { value: new THREE.Vector2(1, 1) },
      uTile: { value: 620 * dpr },              // one texture tile in device px
      uMouse: { value: new THREE.Vector2(0.75, 0.25) },
      uScroll: { value: 0 },
    }
    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform sampler2D uColor, uNormal, uHeight;
        uniform vec2 uRes, uMouse; uniform float uTile, uScroll;
        void main(){
          vec2 frag = gl_FragCoord.xy;
          vec2 uv = vec2(frag.x, frag.y - uScroll) / uTile;           // paper moves with the page
          vec3 alb = texture2D(uColor, uv).rgb;
          float h = texture2D(uHeight, uv).r;
          vec3 n = texture2D(uNormal, uv).xyz * 2.0 - 1.0;
          n.xy *= 2.2; n = normalize(n);                               // exaggerate the tooth

          vec2 p = frag / uRes;
          vec2 toM = (uMouse - p) * vec2(uRes.x / uRes.y, 1.0);
          // two lights: a fixed low key light from the top-left, and a raking light around the cursor
          vec3 Lk = normalize(vec3(-0.55, 0.6, 0.42));
          vec3 Lm = normalize(vec3(toM, 0.32));
          float fall = exp(-dot(toM, toM) * 2.2);
          float diff = dot(n, Lk) * 0.55 + dot(n, Lm) * 0.45 * (0.35 + fall);

          vec3 tint = vec3(0.985, 0.972, 0.935);                        // reference "spring" cream
          vec3 col = tint * mix(vec3(1.0), alb, 0.4);
          col *= 0.86 + diff * 0.22;                                    // relief shading
          col *= 0.94 + h * 0.08;                                       // valleys hold a little shadow
          col += fall * 0.025;                                          // soft glow under the light
          // faint lilac wash top-right, gentle vignette
          col = mix(col, vec3(0.93, 0.89, 0.96), smoothstep(0.85, 0.0, distance(p, vec2(0.9, 1.0))) * 0.0);
          col *= 1.0 - smoothstep(0.6, 1.25, distance(p, vec2(0.5))) * 0.06;
          gl_FragColor = vec4(col, 1.0);
        }`,
    })
    const scene = new THREE.Scene()
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat))
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

    let raf = 0
    // the paper is hidden once the 3D story covers the screen: skip those frames
    function request() { if (!raf && scrollY < innerHeight * 1.15) raf = requestAnimationFrame(() => { raf = 0; renderer.render(scene, camera) }) }
    const size = () => {
      renderer.setSize(innerWidth, innerHeight, false)
      uniforms.uRes.value.set(innerWidth * dpr, innerHeight * dpr)
      request()
    }
    let tx = 0.75, ty = 0.75, lx = tx, ly = ty, anim = 0
    const ease = () => {
      lx += (tx - lx) * 0.07; ly += (ty - ly) * 0.07
      uniforms.uMouse.value.set(lx, ly); request()
      anim = Math.abs(tx - lx) + Math.abs(ty - ly) > 0.0008 ? requestAnimationFrame(ease) : 0
    }
    const move = (e) => { tx = e.clientX / innerWidth; ty = 1 - e.clientY / innerHeight; if (!anim) anim = requestAnimationFrame(ease) }
    const scroll = () => { uniforms.uScroll.value = scrollY * dpr; request() }
    size(); scroll()
    addEventListener('resize', size); addEventListener('pointermove', move); addEventListener('scroll', scroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf); cancelAnimationFrame(anim)
      removeEventListener('resize', size); removeEventListener('pointermove', move); removeEventListener('scroll', scroll)
      Object.values(uniforms).forEach((u) => u.value?.dispose?.())
      mat.dispose(); renderer.dispose(); renderer.domElement.remove()
    }
  }, [])

  return <div ref={host} className="ink-field" aria-hidden="true" />
}
