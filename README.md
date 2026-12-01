# Expert Corporate Solutions — website

Clean white/black/grey/orange website with a scroll-scrubbed opening film and a glowing orange cursor. React + Vite + TypeScript, Three.js / React Three Fiber, GSAP ScrollTrigger, Lenis, Framer Motion, Tailwind CSS.

## Run locally

```bash
npm install
npm run dev          # http://localhost:5173
```

## Production build

```bash
npm run build        # type-checks, then outputs static files to dist/
npm run preview      # serve dist/ locally to check it
```

## Deploy

The build is a fully static site (`dist/`) with relative paths, so any static host works:

- **GitHub Pages** — `.github/workflows/deploy-pages.yml` builds and publishes on every push (Settings → Pages → Source: GitHub Actions).
- **Netlify / Vercel / Cloudflare Pages** also work — build command `npm run build`, output folder `dist`.
- **Admin panel** (leads + website editing): see `admin-panel/ADMIN-PANEL-SETUP.md`.
- **cPanel / Hostinger / any shared hosting** — run `npm run build` locally, then upload the *contents* of `dist/` to `public_html/` (or a subfolder).

After deploying, point `www.expertcorporatesolutions.com` at the host and check the enquiry form end-to-end.

## Where to change things

| What | File |
|---|---|
| Company details, phone, email, website, feature toggles | `src/config/site.ts` |
| **Every image path** (logo, products, industries, portfolio, client logos, OG image) | `src/config/assets.ts` |
| Text content: products, solutions, methods, industries, portfolio items, values, form options | `src/content/data.ts` |
| Enquiry form endpoint | `.env` → `VITE_ENQUIRY_ENDPOINT` (see `apps-script/README.md`) |
| Colours, fonts, type scale | `src/index.css` (`@theme`) |

### Adding real assets
- **Logo:** put the official file in `public/assets/logo/` and set `assets.logo` (and `logoOnDark` if you have a white version). Replace `public/favicon.svg` and `public/apple-touch-icon.png` with icons made from the real logo.
- **Client logos:** add files to `public/assets/clients/`, then list them in `assets.clients` — the wall switches from placeholders to an animated marquee automatically.
- **Product / industry photography:** drop files (WebP/AVIF, ~1200px) into the matching folder and update paths. Cloudinary URLs also work (`cld()` helper in `assets.ts`).
- **Opening film:** the MP4 is extracted to WebP frames in `public/assets/sequence/` (desktop 1280px, mobile 854px, 12 fps) and scrubbed by scroll on a canvas. To swap the film: `npm run frames -- path/to/new-video.mp4`, then update `sequence.frames` in `src/config/assets.ts` and the caption timings (in seconds) at the top of `src/sections/Opening.tsx`.
- **Preview build:** `npm run build:preview` makes a single self-contained page in `dist-preview/` (works when opened directly or in sandboxed viewers). Deploy `dist/`, not `dist-preview/`.

### Temporary imagery
The bundled product, industry, customisation and portfolio images are studio renders of the site's own procedural 3D models (`src/three/products.ts`), marked "YOUR BRAND". They are stand-ins until real photography is supplied. Regenerate them with `npm run render:assets` (needs Chrome + Python Pillow).

## Project structure

```
src/
  config/        site.ts, assets.ts — the two files you edit most
  content/       data.ts — all copy & lists
  lib/           motion.tsx — Lenis + GSAP ScrollTrigger, reduced-motion & breakpoint hooks
  components/
    ui/          Button, Wordmark, SmartImage (lazy + fallback), RevealHeadline, FadeUp
    layout/      Navbar, Footer, Cursor, Detail (solution detail panel)
  sections/      Hero, Philosophy, Showcase, Solutions, Customization, Industries, Work, Clients, WhyExpert, Contact
  three/         products.ts (3D merchandise models), studio.ts (lighting), HeroScene, ShowcaseScene
public/assets/   logo, products, industries, portfolio, clients, customization, backgrounds, icons, 3d-models
apps-script/     Code.gs + setup guide for Google Sheets
tools/           asset renderer
```

## Performance & accessibility notes
- 3D code is lazy-loaded; the showcase scene mounts only as it approaches. Phones get fewer particles, lower pixel ratio and no glass transmission.
- `prefers-reduced-motion`: no smooth scrolling, no scroll scrubbing; the 3D showcase becomes a static product grid.
- Keyboard: skip link, visible focus, Esc closes menu/panels, arrow keys on the branding tabs, range input for the before/after slider.
