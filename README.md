# JRYRENG — Junior Year Engineering

An interactive particle universe that works as a portfolio. It opens on a living origin sphere, expands into a spiral galaxy, and each project in progress sits in that galaxy as a symbol you can click. The black hole at the centre opens About / Contact.

Built with Vite, TypeScript and plain Three.js (WebGL2 with GPU particle physics). No framework, no backend required.

## Run it

```bash
npm install
```

```bash
npm run dev        # http://localhost:5173
```

```bash
npm run build      # type-check + production build into dist/
```

```bash
npm run preview    # serve dist/ on http://localhost:4173
```

```bash
npm test           # unit tests (layout, collision avoidance, contact validation)
```

```bash
npm run test:e2e   # after npm run build: runs Playwright against `vite preview`, writes screenshots
```

`npm run test:e2e` needs Playwright, which is not a project dependency. Install it once with `npm i -D playwright` and `npx playwright install chromium`.

## How to use the site

| Where | What to do |
| --- | --- |
| Origin | Move the mouse through the sphere and the particles part and spring back. Hover the bright core and the sphere tightens. Click it, or press Enter on it, to expand. |
| Expansion | 3–5 s. **Skip** (or Esc) jumps straight to the galaxy. |
| Galaxy | Drag to orbit, scroll or pinch to zoom, **Reset view** to return. Hover a symbol for its name; click it to open its panel. |
| Black hole | Hover shows "About / Contact"; click opens the About page. |
| Keyboard | Tab reaches every control. **Index** lists every project and About. Esc closes panels. `?` shows help. |
| URLs | `#/` origin, `#/galaxy`, `#/project/<slug>`, `#/about`. Direct links and back / forward work. |

## Adding a project

Edit `src/config/projects.ts` and add an entry to `projects`:

```ts
{
  id: "my-project",
  slug: "my-project",            // URL: #/project/my-project
  title: "My Project",
  category: "Tool",
  summary: "One line shown under the title.",
  description: "A paragraph or two.",
  status: "in-development",      // "in-development" | "prototype" | "available" | "archived"
  palette: { primary: "#88ccff", secondary: "#ffffff" },
  symbol: "generic",             // "ford" | "triviature" | "slime" | "generic"
  tags: ["webgl", "math"],
  featured: false,
  available: false,              // true enables the Launch button
  visible: true,                 // false removes it from the galaxy and Index
  // url: "https://…",           // Launch target, used when available is true
  // sourceUrl: "https://…",     // the Source button is hidden without it
  // Optional fixed orbit. Leave it out to let the site place the project:
  // orbit: { radius: 5.8, angle: 1.2, speed: 0.02, y: 0.6 },
}
```

- **Placement.** Projects without an `orbit` are placed automatically on rings spaced around the galaxy, at golden-angle steps, at least 2.2 units from every other symbol. Fixed orbits are kept as written. `tests/unit/layout.test.ts` checks the gap with 25 projects.
- **Speed.** Keep `speed: 0.02`. That is the galaxy's arm pattern speed, so symbols stay on their arm instead of drifting across it.
- **Symbol.** `generic` draws a hexagon with spokes in the project's colours. A custom symbol is a builder function in `src/scene/ProjectNodes.ts` plus a new `SymbolKind`.
- Do not set `available: true` or status `available` until it really is.

## Social links

Edit `src/config/socials.ts`. Each platform starts with `url: ""`. An empty link is shown as "· soon" and is not clickable, so no username is ever invented. Fill in the full URL to turn it on:

```ts
{ id: "github", label: "GitHub", url: "https://github.com/your-name" }
```

## Contact form and email delivery

The contact address is `cookingimcooking@gmail.com` (in `src/config/site.ts`).

**With no backend (the default)** the form validates the input, then the button reads "Open in email app". It opens a `mailto:` draft prefilled with the message. The page says plainly that nothing has been sent yet. The user sends the email themselves.

**With the included backend**, messages are sent from a server:

1. Deploy `api/contact.ts`. It is a standard `Request → Response` handler (`export default async function handler(req: Request)`). It runs as-is on Vercel Functions, Netlify Functions (v2), Cloudflare Workers or Deno Deploy.
2. Create a [Resend](https://resend.com) account and verify a sending domain.
3. Set these **server-side** environment variables on the function host (see `.env.example`):
   - `RESEND_API_KEY`: your Resend key
   - `CONTACT_TO`: where messages go, e.g. `cookingimcooking@gmail.com`
   - `CONTACT_FROM`: a verified sender, e.g. `JRYRENG <contact@your-domain>`
   - `ALLOWED_ORIGIN`: your site's origin, e.g. `https://jryreng.example`
4. Set `VITE_CONTACT_ENDPOINT` to the function's URL at **build** time, then rebuild the site.

Never give a secret a `VITE_` prefix: Vite copies those into the public JavaScript.

What the handler does:
- accepts only POST and OPTIONS, from `ALLOWED_ORIGIN`;
- rejects bodies over 12 KB;
- runs the same validation as the browser;
- drops honeypot submissions;
- rate-limits each IP to 5 messages per 10 minutes;
- returns 503 when it is not configured.

The form reports success only on a 2xx response. On any failure it offers the `mailto:` link instead. Nobody is added to a mailing list.

## Deploying

`npm run build` writes a fully static site to `dist/`. Upload that folder to any static host: GitHub Pages, Netlify, Vercel, Cloudflare Pages, S3, or a plain web server.

- `base: "./"` makes every asset path relative, so the site also works from a sub-folder.
- Routes are hash-based (`#/about`), so the host needs no rewrite rules.
- `dist/index.html` must be served over HTTP(S). Opening it as a `file://` path may fail because browsers restrict module scripts there.

## Architecture

```
src/
  main.ts                 router, UI wiring, panels, Index, quality menu
  config/                 projects, socials, site, quality presets  ← edit these
  simulation/layout.ts    deterministic particle data, spiral maths, project placement (pure, tested)
  simulation/particleSystem.ts   GPU simulation + render material
  shaders/                GLSL: common.glsl (shared motion), sim*.glsl (physics), particles.vert/frag
  scene/World.ts          renderer, camera, phases, tweens, picking, adaptive quality
  scene/BlackHole.ts      horizon, accretion disk, photon ring
  scene/ProjectNodes.ts   procedural project symbols + orbiting halos
  ui/contact*.ts          form validation and submission
api/contact.ts            optional serverless email endpoint
```

### Particle system

One particle set lives for the whole visit. The origin sphere, the expansion and the galaxy are the same particles. Nothing is swapped.

**Per-particle data** is created once by `generateParticles` with a seeded RNG, so every visitor sees the same universe. It is packed into float textures:

| Texture | Contents |
| --- | --- |
| `tSphere` | rest position on the sphere + orbit speed |
| `tAxis` | each particle's own orbit axis + random seed |
| `tGal` | galaxy coordinates (r, θ₀, height) + kind (disk, arm, core, halo, knot) |
| `tCol` | colour + brightness |

**Base motion** is analytic, computed in `basePos()` in `common.glsl`. Every shader shares this one function.

- *Sphere:* each particle orbits on its own axis (Rodrigues rotation). Curl-like turbulence is added, and the sphere contracts when the core is hovered.
- *Galaxy:* two logarithmic arms, θ = ln(r/a)/b. Arm stars move with the arm pattern speed (`PATTERN_SPEED`) and stream along the arm. The arms therefore keep their shape instead of winding up. Disk and bulge stars rotate differentially. A slow "swallow" term pulls particles in near the black hole.
- *Expansion:* `uMix` blends sphere → galaxy in cylindrical coordinates. Each particle starts at a slightly different time. A curl term (`2.2·e(1−e)`) makes the blend swirl, there is an outward burst, and the shape flattens into the disk.

**Physics on the GPU.** `GPUComputationRenderer` ping-pongs two textures, `tVel` and `tDisp`. Each particle has a displacement from its base position, held by a damped spring (k = 7, c = 3.2, two half-steps per frame, clamped).

The forces pushing it:
- repulsion from the mouse ray, with a Gaussian falloff that grows with mouse speed;
- a swirl around the ray;
- a pull toward the hovered object;
- a little noise.

The springs bring everything back to rest. Picking a point on the ray rather than the screen keeps the force correct in 3D at any camera angle.

Float render targets are used if available, then half-float. If neither works, the displacement is a static zero texture: the scene still renders, without interaction.

**Rendering.** Points use additive blending. Point size falls off with depth^0.55. Brightness is scaled by `sqrt(6000/count)`, so every quality level reads the same.

Arm stars get a brightness boost while the galaxy forms. A screen-space bend around the black hole fakes gravitational lensing.

The black hole has four layers:
- a dark horizon;
- an accretion disk with Keplerian streaks and Doppler brightening;
- a photon ring;
- a soft glow.

**Project symbols** are procedural line art made in `ProjectNodes.ts`. They always face the camera and are revealed by a draw-on ramp. Each has a small halo of orbiting particles.

- *Ford Math:* Ford circles with Stern–Brocot links.
- *Triviature:* a question mark of three parallel strokes over a ring of seven nodes.
- *This Slime Has No Brain:* a wobbly blob with a branching, cross-linked network, in the sketch's green and yellow.

Picking uses screen-space distance with generous radii (22 px, 34 px on touch), so symbols are easy to hit on phones.

### Quality, motion and fallbacks

**Quality presets:**

| Preset | Particles | Max pixel ratio |
| --- | --- | --- |
| Low | 2,500 | 1 |
| Medium | 6,000 | 1.5 |
| High | 12,000 | 2 |

- **Auto** picks a preset from the device: low on touch devices or ≤ 2 cores, high on ≥ 8 cores. It steps down if frames average slower than ~38 fps. A choice made in the menu is remembered.
- **Reduced motion** (`prefers-reduced-motion`): the expansion takes under a second, time runs slower, and mouse forces are softer.
- **No WebGL:** a message appears, and the Index, About and contact still work.
- **Hidden tab:** the simulation pauses.

## Tests

**Unit tests (`npm test`): 7 passing.**
- Particle data is deterministic.
- Over 50% of stars are on arms, and over 85% of those lie on the spiral.
- With 25 projects, fixed orbits are kept and no two symbols are closer than 2.2.
- Hidden projects are left out.
- Contact validation, the honeypot and `mailto:` encoding work.

**Browser tests (`npm run test:e2e`): 35 checks, all passing.** Playwright drives Chromium against the production build. The checks cover:
- **Origin:** the sphere is 3D, the mouse force moves particles, and hovering the core contracts the sphere.
- **Expansion:** it starts, completes and can be skipped.
- **Galaxy:** it keeps moving; drag, zoom (capped) and reset work.
- **Projects:** all three open and are labelled unfinished; Esc closes them.
- **Black hole:** the label appears and the About page opens.
- **Routes:** back / forward, and direct URLs for a project and for About.
- **Contact form:** errors show and the `mailto:` fallback works; unset social links are disabled.
- **Origin replay:** returning to the origin works.
- **Keyboard:** Tab reaches the core, and the Index leads to a project.
- **Reduced motion:** the expansion is short.
- **Quality:** switching rebuilds the particles.
- **Mobile:** tap and the bottom sheet work.
- **Fallback:** the no-WebGL page appears.
- **Console:** no errors.

Results are written to `docs/e2e-results.json`.

### Measured performance

Measured by the e2e run in headless Chromium using **SwiftShader (software rendering on the CPU)**, in a 4-core cloud container with no GPU:

| Preset | Particles | Avg frame time |
| --- | --- | --- |
| Low | 2,500 | 16.6 ms |
| Medium | 6,084 | 16.6 ms |
| High | 12,100 | 16.6 ms |

16.6 ms is the 60 fps frame cap, so every preset held 60 fps. These are the only measurements taken. No real-GPU, phone or Safari numbers exist yet. On a real GPU the site should run faster than this, but that has not been measured.

## Screenshots

In `docs/screenshots/` (taken by the e2e run):

| File | Shows |
| --- | --- |
| `01-origin.png` | origin sphere |
| `02-origin-hover.png` | core hovered, sphere contracting |
| `03-expansion.png` | mid-expansion |
| `04-galaxy.png` | galaxy with symbols |
| `05-project.png` | a project panel |
| `06-about.png` | About page |
| `07-contact.png` | contact status after validation |
| `08-galaxy-low.png` | galaxy on Low quality |
| `09-mobile-origin.png` | phone, origin |
| `10-mobile-project.png` | phone, project sheet |

## Limitations and next steps

- **No projects are finished.** Ford Math, Triviature and This Slime Has No Brain are placeholders marked *in development*, with Launch disabled and no source links.
- **Social links are empty** until you fill in `socials.ts`.
- **Email needs your setup.** Without a deployed backend, the form hands off to the visitor's email app.
- **The rate limit is per server instance and kept in memory.** It resets on cold start and is not shared between instances. Use a shared store (e.g. Upstash Redis) if spam becomes a problem.
- **Performance has only been measured with software rendering.** Real GPUs, phones and Safari are untested.
- **Bundle size.** The JS bundle is ~607 kB (155 kB gzipped), mostly Three.js. Splitting it is possible but not done.
- **No sound.**
- **Visual tuning was done in software rendering.** Brightness and point size may look slightly different on real hardware and HDR screens.
