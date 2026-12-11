# ASCII Koi Pond Redesign — Spec

Status: ready to build · Date: 2026-12-11
Source of visual inspiration: Pinterest board **myWebsite** (account nav8amrita, 6 pins), pulled via Zapier.

## 1. Summary

Replace the current gold-on-black, floral-SVG portfolio with a **cute, interactive ASCII koi pond** hero, drawn in a lotus-pond palette, followed by calm About and Projects sections. Day/night themes map to "day pond" / "night pond". Add a live **Spotify "now playing"** pill backed by a Cloudflare Worker. Transitions should feel exceptionally smooth (parallax "sinking" into the pond, Lenis smooth scroll, staggered reveals, ripple theme switch).

Nothing from the old look is kept (floral pattern, gold accent, Stalemate script all go).

## 2. Inspiration → decisions

| Pin | What we take |
|---|---|
| Lotus colour palette (#0A3323, #839958, #F7F4D5, #D3968C, #105666) | The whole colour system |
| "Koi Made of Letters" (ASCII koi on grid) | Hero technique: Canvas 2D glyph grid, faint graph-paper grid, koi make room around a central element |
| "Koi Pond Website Hero" (Shizuka) | Ripples, lotus + lily pads, soft serif headline voice |
| "website designer" (Visite parallax video) | Layered parallax motion and the smooth, cinematic feel of the transitions |
| Bruma lookbook | Projects "runway" with dot/thumbnail selector, giant ghost word behind a section |
| Skeuomorphic dream journal | Not used (considered, not picked) |

## 3. Theme & tokens

Expose as CSS custom properties on `:root[data-theme="night"|"day"]`.

| Token | Night pond | Day pond |
|---|---|---|
| `--bg` | `#0A3323` (dark green) | `#F7F4D5` (beige) |
| `--bg-deep` | `#105666` (midnight green) | `#EFEAC4` (slightly deeper beige) |
| `--text` | `#F7F4D5` | `#0A3323` |
| `--text-muted` | `#839958` | `#105666` @ ~75% |
| `--accent` | `#D3968C` (rosy brown) | `#D3968C` (darken to ~`#B4746A` for text use on beige to pass AA) |
| `--grid-line` | `#F7F4D5` @ 5% | `#0A3323` @ 6% |
| `--lotus` | `#D3968C` → pink highlights | same |
| `--pad` | `#839958` | `#839958` |

Koi colours are **classic, true colours** (not palette-tinted): Kohaku red `#D9381E`-ish, Ogon gold `#E2A72E`, Showa/Sanke black `#1B1B1B` + white `#F4F1EA`. They are deliberately the only saturated things on screen. Verify the black koi still reads on night pond (add a 1-cell light outline/“shimmer” glyph or raise grid-cell bg under them if needed).

**Default theme:** follow `prefers-color-scheme`. A manual toggle overrides it and persists in `localStorage` (`theme`). Set `data-theme` in an inline script in `index.html` before React mounts to avoid flash.

## 4. Typography

- Display/headings + name: soft serif — **Cormorant Garamond** (primary choice) or Fraunces as fallback; pick one at build time and use it for name, section headings, bio.
- Body/UI: same serif family at text weights, or a quiet pairing (e.g. Inter) only for tiny UI labels if the serif looks fussy small.
- Pond glyphs: a monospace with good glyph coverage (e.g. JetBrains Mono / IBM Plex Mono), rendered on canvas only.
- Load fonts via `<link rel="preconnect">` + `<link>` in `index.html` (remove the current `@import` inside JSX). `font-display: swap`; the canvas must wait for `document.fonts.ready` before first glyph render.

## 5. Page structure

No nav bar. Scroll only. Only fixed UI: theme toggle (top-right).

1. **Hero (100vh) — the pond**
   - Centre: "Navnita Krishnan" (serif, large), divider, social icons (GitHub, LinkedIn, email), **Spotify pill** beneath.
   - The centre block is an **exclusion zone**: koi steer around it and never pass over/under it.
   - Subtle "scroll" hint at bottom.
2. **About** — short and playful, 2–3 lines. Clean section, no pond animation. Staggered reveal.
3. **Projects** — Bruma-style runway with giant ghost word "projects" behind it.
4. **Footer** — © year, name.

## 6. Hero: ASCII koi pond (the centrepiece)

### Rendering
- Single `<canvas>` sized to the viewport, DPR-aware (cap DPR at 2).
- World is a **cell grid** (desktop ≈ 14–16px cells; mobile ≈ 20–22px). Faint graph-paper grid lines drawn once to an offscreen canvas and blitted.
- Every element (koi, lily pads, lotus, ripples, bubbles, reactions) is drawn as **glyphs in cells**. One visual language.
- `requestAnimationFrame` loop; pause when the tab is hidden (`visibilitychange`) and when the hero is off-screen (IntersectionObserver).

### Koi
- Desktop: 5 koi (Kohaku, Ogon, Taisho Sanke, Showa, Tancho). Mobile: 2–3, slightly bigger.
- Bodies are a spine of segments following a smoothed path; the body glyph pattern is sampled along it. The tail wiggles (sinusoidal lateral offset that increases toward the tail).
- Steering: wander + boundary avoidance + **exclusion-zone avoidance** (name block rect + padding) + mild separation from each other.
- **Personality in motion**:
  - Wiggle-swim with speed variation (occasional burst, occasional glide).
  - Occasional bubbles rising from the mouth: `°`, `o`, `O` glyphs that fade.
- **Cursor = curious**: if the pointer is still for ~600ms, the nearest 1–2 koi slowly approach and **nibble**: the mouth glyph flickers `o`/`O`/`·` beside the cursor. A fast pointer movement (velocity threshold) **startles** them and they dart away briefly, then calm down.
- **Tiny reactions**: clicking/tapping a koi pops a `♥` or `✦` glyph that floats up and fades. Click on open water creates a ripple.

### Lily pads & lotus
- 3–5 lily pads + 2–3 lotus flowers, all glyph-built (pads in `--pad` green, lotus in `--lotus` pink with a lighter centre).
- Positioned away from the exclusion zone. Koi avoid them gently or pass beneath (render order: water grid → koi → pads/lotus).
- Pads and lotus **bob** (small vertical offset plus slight glyph swap) when a ripple ring reaches them.

### Ripples
- Triggered by click/tap on water, and by koi startling (small one).
- Expanding ring that **warps/brightens the grid cells** it passes: shift the glyph offset a few px and raise the cell alpha. Two to three concentric rings, decaying.
- Keep the active ripple count bounded (e.g. max 8).

### Night vs day
- Night: dark-green water, a few twinkling firefly/star glyphs (`·`, `✦`) to echo the palette pin's sparkle.
- Day: beige water, no sparkles, slightly more visible grid.
- On theme change the pond re-colours inside the ripple transition (see §9).

### Mobile
- Fewer, bigger koi, coarser grid. Tap = ripple + nearby koi react. Hold-still "nibble" maps to a long-press position.
- The canvas must not capture vertical scroll (`touch-action: pan-y`; treat taps only).

### Reduced motion / low power
- `prefers-reduced-motion: reduce` → koi **drift very slowly**, **no ripples**, no bubbles, no startle; the bob is disabled. Clicks may still show the heart reaction (static fade, no motion).
- Low-power heuristic: if average frame time > ~24ms over 2s, drop to the mobile koi count and halve the update rate for decorative glyphs.

## 7. Spotify "Now playing"

### UI
- Small pill under the social icons in the hero.
- Playing: `♫ Song — Artist`, with a tiny animated 3-bar equaliser (CSS or glyph-based `▁▃▅`). Truncate long titles with an ellipsis. The whole pill links to the track on Spotify (new tab).
- Not playing: **last played** fallback, `last played · Song — Artist · 2h ago` (muted styling, no equaliser).
- Error / endpoint down: hide the pill silently.
- Poll every 30s while the tab is visible. Stop polling when hidden. Animate track changes with a short crossfade.

### Backend — Cloudflare Worker (free and fast)
- Separate tiny project (e.g. `spotify-now-playing/` folder in this repo or its own repo), deployed with `wrangler`.
- Secrets: `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REFRESH_TOKEN` (`wrangler secret put`). Never shipped to the client.
- One-time setup: create a Spotify developer app (development mode is fine; only the owner's account is used), scopes `user-read-currently-playing user-read-recently-played`, and get a refresh token via a one-off auth-code flow (document the steps in the worker README).
- Flow: refresh token → access token (cache it in memory/KV until expiry) → `GET /v1/me/player/currently-playing`; if 204 or not playing → `GET /v1/me/player/recently-played?limit=1`.
- Response contract (`GET /now-playing`):
  ```json
  { "isPlaying": true, "title": "…", "artist": "…", "album": "…", "albumArt": "https://…", "url": "https://open.spotify.com/track/…", "playedAt": null }
  ```
  When not playing: `isPlaying: false` and `playedAt` ISO timestamp from recently-played.
- `Cache-Control: public, max-age=15` (edge cache) so traffic spikes don't hit Spotify. CORS: allow only the site origin(s) (the Firebase hosting domain(s) + `localhost:5173`).
- Frontend reads the endpoint URL from `import.meta.env.VITE_NOW_PLAYING_URL`.

## 8. About

- Short and playful: 2–3 lines in the soft serif. Claude drafts it from the projects (ML, GenAI, financial-literacy tooling). Navnita edits.
- Layout: centred or left-aligned narrow column on `--bg`, generous whitespace.
- Lines reveal staggered (word or line level) on entering the viewport.

## 9. Motion & transitions

Libraries: **Motion** (`motion` / Framer Motion) + **Lenis**.

1. **Smooth scroll (Lenis)** across the page. Disabled under reduced motion (native scroll).
2. **Pond sinks on scroll** (hero → About): scroll-linked parallax. Lotus/pads layer moves fastest, koi middle, grid slowest. The pond progressively blurs (~0→6px) and darkens/tints toward `--bg-deep`, as if going underwater. The About section rises over it. Implement layer offsets inside the canvas (driven by scroll progress) plus a CSS filter/overlay on the canvas container. Respect reduced motion (no parallax, simple fade).
3. **Staggered text reveals** for headings, bio lines and project titles (rise ~12px + fade, ~40–60ms stagger, ease-out such as `[0.22, 1, 0.36, 1]`).
4. **Theme toggle as a ripple**: on toggle, a circular reveal expands from the toggle button across the viewport (View Transitions API with `clip-path` circle where supported; fallback is an overlay circle animated with Motion). The pond re-colours under it. Under reduced motion: instant swap.
5. Durations: micro-interactions 150–250ms; section reveals 500–700ms; theme ripple ~700ms. Nothing should feel sluggish. Interruptible.

## 10. Projects runway

- Data-driven list in `src/data/projects.js`. **No placeholders**: Navnita will add real projects over time. Drop the current "Project Three/Four" entries and the "No project yet" toast.
- Fix the typo "Fiscsal Insight" → "Fiscal Insight".
- Each project: `{ title, description, url, tags?, ascii }`, where `ascii` is a small glyph-art thumbnail (multi-line string or a generator key). Claude creates one per existing project (for example, a fact/check-mark motif for the classifier and a coin/graph motif for Fiscal Insight), in the same glyph style as the pond.
- Layout (Bruma "Both" option):
  - Active card centred, sharp and full size; neighbours to the left and right are smaller, blurred and dimmed (depth).
  - Giant faint ghost word **"projects"** behind the runway (huge serif, ~4–6% opacity, can be outlined).
  - Below: ← arrows and a row of **dot/thumbnail selectors** (tiny ASCII thumbs), the active one outlined.
  - On change: cards slide (Motion layout/spring), and the active card's ASCII art **glyph-scrambles/decodes** into the new project's art (~400ms) while the title slides.
- Input: arrows, dots, keyboard ←/→ when focused, swipe on touch. Clicking the active card opens the project in a new tab.
- Works with 1..N projects (with 1 project: no arrows or dots).

## 11. Code structure

Split the current single-file `App.jsx` (inline styles) into:

```
src/
  main.jsx
  App.jsx                 // composes sections, Lenis setup, theme provider
  styles/
    tokens.css            // CSS variables per theme
    global.css
  theme/
    useTheme.js           // system pref + localStorage override + ripple toggle
  components/
    ThemeToggle.jsx
    Hero.jsx
    NowPlaying.jsx
    About.jsx
    ProjectsRunway.jsx
    AsciiThumb.jsx        // renders + scrambles glyph art
    Reveal.jsx            // staggered reveal helper
  pond/
    Pond.jsx              // canvas host, resize, visibility, scroll progress
    engine.js             // loop, grid, layers
    koi.js                // body, steering, personalities, nibble/startle
    flora.js              // pads + lotus + bob
    ripples.js
    glyphs.js             // glyph sets, colours per koi variety
  data/
    projects.js
spotify-now-playing/      // Cloudflare Worker (own package.json, wrangler.toml, README)
```

- Pond engine is framework-agnostic plain JS. React only mounts it and passes theme, exclusion rect and scroll progress.
- The exclusion rect is measured from the real DOM name block (ResizeObserver) so koi avoid the actual text.

## 12. Accessibility

- Canvas is `aria-hidden="true"`. All meaningful content is real DOM text.
- Theme toggle: `aria-label` and `aria-pressed`; visible focus rings everywhere (in `--accent`).
- Runway: buttons with labels ("Project 2 of 3: Fiscal Insight"), `aria-live="polite"` for the active title.
- Contrast: body text ≥ 4.5:1 in both themes (check `--text-muted` moss on dark green, and the rosy accent on beige).
- Reduced motion handled as described in §6 and §9.

## 13. Performance budget

- Pond steady state ≤ ~4ms/frame on a mid laptop. Glyphs are pre-rendered to a glyph atlas (offscreen canvas per colour), then `drawImage`. Avoid per-frame `fillText` for hundreds of cells.
- Added JS: Motion + Lenis ≈ 40–50KB gz. Pond engine is small and hand-written, with no three.js.
- LCP is the name text (DOM), not the canvas. The canvas fades in after fonts are ready.

## 14. Out of scope

- Nav bar, résumé/experience section, blog/journal.
- Skeuomorphic button styling.
- Album art display (the contract includes `albumArt` for later use).

## 15. Open items / for Navnita to supply

- Spotify developer app + one-time refresh token (steps in the worker README).
- Cloudflare account (free) for the Worker. Set `VITE_NOW_PLAYING_URL` in the build env / GitHub Actions secrets for the Firebase deploy.
- Approve or edit the playful About copy draft.
- Future projects: add entries to `src/data/projects.js` (Claude can generate the ASCII thumbnail for each).

## 16. Acceptance checklist

- [ ] Night/day pond follow system preference; the toggle overrides it, persists, and has no flash on load.
- [ ] Koi never overlap the name/socials/Spotify block at any viewport size.
- [ ] Still cursor → koi approach and nibble. Fast move → they startle. Click koi → heart. Click water → ripple that warps the grid and bobs nearby lotus/pads.
- [ ] Mobile: 2–3 koi, tap ripples, page scrolls normally over the canvas.
- [ ] Reduced motion: slow drift, no ripples/parallax/Lenis, instant theme swap.
- [ ] Scroll hero→About: layered parallax + blur/darken "sink" is smooth at 60fps.
- [ ] Theme toggle ripple reveal works in Chrome/Edge/Safari (with fallback).
- [ ] Spotify pill shows the current track live, last-played with relative time when idle, and hides on error. No secrets in the client bundle.
- [ ] Projects runway: depth layout, glyph-scramble, dots, arrows, keyboard and swipe. Works with 1..N projects. "Fiscal Insight" spelled correctly.
- [ ] Lighthouse a11y ≥ 95; no layout shift from font loading on the name.
