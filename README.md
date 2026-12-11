# Vanshika Munjal · Portfolio

**Live:** https://vanshika02006.github.io/portfolio/

My personal portfolio. I'm a full-stack, AI/ML and computer-vision developer. The site opens with a short film intro, then a paper-and-ink first page with my photo and hand-drawn brush strokes. After that, the rest of the site is one scrolling story about my work.

## What's on the site

- **Intro film:** a short title sequence that plays once per visit. It is skipped when the browser asks for reduced motion.
- **First page:** HELLO / MEET / VANSHIKA around my photo, brush strokes that draw themselves around my silhouette on textured paper, parallax words and a custom cursor.
- **Scroll story:** chapters about me, my experience and my projects, pinned over a Three.js scene. Project cards float in 3D.
- **Book of Tools:** a book that turns its pages as you scroll, one chapter for each area of my skills. The emblems and lines ink themselves in as each page lands.
- **Values, certificates and travel:** short chapters with three rules, certificates and postcards of my next stops.
- **Floating nav:** a pill menu that follows the story, with a marker that slides to the chapter you're reading and a progress line underneath.
- **Hire me:** contact details, socials and a résumé download.
- **Sound:** soft sounds on interactions. It is off until you tap to turn it on.
- **Works on phones:** separate layouts for small screens.

## Built with

- [React 19](https://react.dev) and [Vite 7](https://vite.dev)
- [Three.js](https://threejs.org) for the 3D scene, the project cards and the paper background
- [opentype.js](https://opentype.js.org) to turn the Anton font into 3D lettering
- [Lenis](https://lenis.darkroom.engineering) for smooth scrolling
- Plain CSS, with no UI framework

## Run it locally

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev        # opens http://localhost:5173
```

Other commands:

```bash
npm run build      # production build into dist/
npm run preview    # serve the production build locally
```

Add `?preloader` to the URL to force the intro film to play, or `?perf` to log frame times to the console.

## Where things are

| Path | What it is |
| --- | --- |
| `src/data.js` | All the content: projects, experience, skills, certificates and links. Edit this to change text. |
| `src/App.jsx` | Wires everything together: intro film, first page, story, smooth scrolling and sound |
| `src/Hero.jsx`, `src/Scribbles.jsx`, `src/outline.js` | The first page, its brush strokes and the silhouette they follow |
| `src/InkField.jsx` | The WebGL paper background |
| `src/Preloader.jsx` | The intro film |
| `src/story/` | The scroll story: chapters (`Story.jsx`), timing (`timeline.js`), 3D scene (`world.js`) and styles (`story.css`) |
| `src/sound.js` | Sound effects |
| `src/perf.js` | Frame-time probe, only active with `?perf` |
| `src/asset.js` | Resolves files in `public/` against the deploy base path |
| `public/` | Photos, project screenshots, paper textures, fonts and the résumé PDF |

## Deploying

Every push to `main` builds the site and publishes it to GitHub Pages, using the workflow in `.github/workflows/deploy.yml`. In the repository settings, **Pages → Source** must be set to **GitHub Actions**.

The site is served from `/portfolio/`, and `vite.config.js` sets that base path for builds. To host it somewhere else at the root of a domain, change `base` in `vite.config.js` to `'/'`.
