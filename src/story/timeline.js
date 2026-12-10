// Scroll timeline shared by the 3D world and the DOM chapters (reference: geodehabits.org,
// "lengths in screens of scroll"). Positions are in screens (1 = one viewport height).
export const OPEN = 2.6 // the geode opening: a plain stone in the dusk cracks into a crystal cave

// chapters after the opening
export const CH = [
  1.6, // 0  title: 3D "WORK" wordmark with the crystal in the O
  2.8, // 1  project carousel: one 3D card per build, sliding past
  1.5, // 2  "here, nothing's a toy": the crystal grows
  5.4, // 3  six modes of work: crystal changes colour, satellites orbit, code types itself
  5.6, // 4  journey: stepping stones from school to now
  2.0, // 5  in numbers: counters scrub with the scroll
  7.4, // 6  toolbox: a grimoire. The book rises, the cover opens, four spreads turn with the scroll
  7.0, // 7  project showcase: seven builds, one screen each, in a browser / phone
  2.6, // 8  what I build by: three rules, each with its evidence
  1.6, // 9  certified, and still curious (lock-screen notifications)
  2.2, // 10 next stops: travel postcards (code to see the world)
  1.6, // 11 CTA: start with a hello
]
/** chapter indices by name */
export const C = { title: 0, cards: 1, grow: 2, modes: 3, journey: 4, numbers: 5, tools: 6, show: 7, values: 8, certs: 9, travel: 10, cta: 11 }
export const SHOW = C.show
export const CA = []
{ let a = OPEN; for (const l of CH) { CA.push(a); a += l } }
export const TOTAL = CA[CA.length - 1] + CH[CH.length - 1]

export const clamp01 = (x) => Math.max(0, Math.min(1, x))
export const seg = (x, a, b) => clamp01((x - a) / (b - a))
export const smooth = (x) => x * x * (3 - 2 * x)
export const easeOut = (x) => 1 - Math.pow(1 - x, 3)
export const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
/** local progress (0..1) inside chapter i */
export const local = (s, i) => clamp01((s - CA[i]) / CH[i])
/** carousel position (0..n-1) of the project cards in chapter 1, shared by the 3D cards and the DOM list */
export const cardK = (s, n) => smooth(clamp01((local(s, 1) - 0.1) / 0.78)) * (n - 1)
