# Saul Ye — Portfolio

An interactive, scroll-driven 3D portfolio built with React, Three.js, React Three Fiber, and custom GLSL shaders.

**Live site:** [saulyez.github.io/Portfolio](https://saulyez.github.io/Portfolio/)

## Highlights

- **7-stop 3D scroll journey** ([`src/journey.ts`](src/journey.ts)) — Each section pairs editorial copy with a bespoke procedural 3D place built in code using [`Sketch`](src/places/sketch.ts):
  1. **Home** — Morphing 3D neural network ([`src/network/`](src/network/))
  2. **About** — Procedural volcano ([`src/places/volcano.ts`](src/places/volcano.ts))
  3. **Education** — University of Birmingham clock tower ([`src/places/clockTower.ts`](src/places/clockTower.ts)) dissolving into a scroll-scrubbed aerial campus film ([`src/ui/Campus.tsx`](src/ui/Campus.tsx), [`src/ui/campusFilm.ts`](src/ui/campusFilm.ts))
  4. **Experience** — Traced Lloyds Banking Group horse with a scroll-scrubbed morph to Big Ben ([`src/places/ExperiencePlace.tsx`](src/places/ExperiencePlace.tsx), [`src/places/lloydsHorse.ts`](src/places/lloydsHorse.ts))
  5. **Projects** — Interactive, draggable 3D star constellation where each star morphs into a custom wireframe emblem ([`src/places/ProjectStars.tsx`](src/places/ProjectStars.tsx), [`src/places/projectShapes.ts`](src/places/projectShapes.ts))
  6. **Skills** — Skill-to-Proof spotlight paired with a 35-logo interactive 3D orbital ring across `AI`, `Languages`, `ML`, `Data`, `Cloud`, and `Tools`, with clickable chips linking directly to matching Projects and Experience ([`src/ui/Skills.tsx`](src/ui/Skills.tsx), [`src/places/SkillRing.tsx`](src/places/SkillRing.tsx), [`src/places/orbit.ts`](src/places/orbit.ts))
  7. **Contact** — Procedural ocean sunset ([`src/places/ocean.ts`](src/places/ocean.ts)) with LinkedIn and GitHub links
- **Adaptive performance & fallbacks** — Automatic frame-rate tiering (`FrameWatch` in [`src/world/World.tsx`](src/world/World.tsx)), `prefers-reduced-motion` demand rendering, and static WebP fallbacks when WebGL2 is unavailable ([`src/world/Backdrop.tsx`](src/world/Backdrop.tsx)).
- **Responsive & keyboard accessible** — Tailored camera layouts for desktop, upright mobile, and landscape phones ([`src/world/path.ts`](src/world/path.ts)), full keyboard navigation, and screen-reader announcements.

## Tech Stack

- **Framework:** React 19, TypeScript, Vite 8
- **3D & Shaders:** Three.js, React Three Fiber, `@react-three/postprocessing`, custom GLSL
- **Styling:** Tailwind CSS 4, Geist Variable font
- **Deployment:** GitHub Actions → GitHub Pages

## Project Structure

```text
.
├── .github/workflows/deploy.yml  # Automated GitHub Pages build & deploy
├── public/                       # Static assets (favicon, campus media, WebGL fallback stills)
└── src/
    ├── content.ts                # All portfolio copy, projects, skills, and links
    ├── journey.ts                # Stop definitions, timeline math, and camera anchors
    ├── index.css                 # Tailwind theme, typography utilities, and responsive rules
    ├── main.tsx                  # App entrypoint
    ├── logos/                    # 35 dark-mode-tuned tech SVG logos
    ├── network/                  # Opening morphing neural network & shaders
    ├── places/                   # Procedural 3D places, project stars, and skills ring
    ├── ui/                       # Section components, route navbar, and campus film player
    └── world/                    # WebGL canvas, scroll smoothing, camera path, and fallback
```

## Getting Started

Requires **Node.js 22+**.

```bash
npm install
npm run dev
```

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server (supports `?tier=0..3` to test quality tiers) |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the repository |
| `npm run build` | Type-check and build production bundle to `dist/` |
| `npm run preview` | Preview the production build locally |

## Editing Content

Most site text, links, experience, projects, and skills live in [`src/content.ts`](src/content.ts). Adding a new skill logo only requires placing an SVG in `src/logos/` and registering it in [`src/places/logos.ts`](src/places/logos.ts).

## Deployment

Pushing to `main` triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which builds the site with `base: '/Portfolio/'` ([`vite.config.ts`](vite.config.ts)) and publishes `dist/` to GitHub Pages.

## Credits

- Tech logos sourced from [Devicon](https://devicon.dev/) (MIT), [Skill Icons](https://github.com/tandpfun/skill-icons) (MIT), [LobeHub Icons](https://github.com/lobehub/lobe-icons) (MIT), and [`ggml-org/llama-brand`](https://github.com/ggml-org/llama-brand). All trademarks belong to their respective owners.
