# AIMAP

An interactive 3D globe webapp for exploring world geography and history with AI. Click anywhere on the Earth — a glassmorphism dialog opens at that location and streams a contextual story (history, culture, geography) about that exact spot. Pins persist on the globe and follow your rotation; a slide-in sidebar keeps your past conversations one tap away.

Built for tactile, Apple-flavored exploration: minimal chrome, frosted-glass surfaces, soft motion.

---

## Stack

| Layer | Choice |
| --- | --- |
| Frontend | Vite · React 18 · TypeScript |
| 3D globe | `react-globe.gl` (Three.js wrapper) |
| Styling | TailwindCSS · custom glass CSS |
| Motion | Framer Motion |
| State | Zustand (+ debounced `localStorage` persistence) |
| Markdown | `react-markdown` + `remark-gfm` |
| Backend | Express · TypeScript (`tsx watch`) |
| LLM | DeepSeek (`deepseek-v4-pro`), OpenAI-compatible REST, streaming via SSE |
| Reverse geocoding | OpenStreetMap Nominatim (cached, 24 h TTL) |

The frontend never talks to DeepSeek directly — it goes through the backend so the API key stays server-side, geocoding is cached, and the SSE format is normalized.

## Directory layout

```
.
├── frontend/              # Vite app (port 5173)
│   ├── src/components/
│   │   ├── Globe/         # react-globe.gl integration + HTML pin markers
│   │   ├── Dialog/        # glass conversation panel + smart positioner + streaming render
│   │   ├── Sidebar/       # right-side history drawer
│   │   └── ui/            # GlassPanel, IconButton
│   ├── src/lib/           # api client, SSE consumer, localStorage helpers
│   ├── src/store/         # Zustand store
│   └── src/styles/globals.css
└── backend/               # Express service (port 3001)
    ├── src/routes/{ask,geocode}.ts
    ├── src/lib/{deepseek,nominatim,prompt,cache}.ts
    └── src/middleware/cors.ts
```

## Quick start

```bash
# 1. Install
pnpm install:all          # or:  pnpm -C backend install && pnpm -C frontend install
pnpm install              # root, just for `concurrently`

# 2. Configure the backend
cp backend/.env.example backend/.env
# edit backend/.env and set DEEPSEEK_API_KEY=sk-...

# 3. Run
pnpm dev                  # boots backend (3001) + frontend (5173) together
```

Open <http://127.0.0.1:5173>. Drag to rotate, scroll to zoom, click anywhere on land or sea to start a conversation.

## Environment

`backend/.env`:

```
DEEPSEEK_API_KEY=sk-...                       # required
DEEPSEEK_BASE_URL=https://api.deepseek.com/v1
DEEPSEEK_MODEL=deepseek-v4-pro
PORT=3001
ALLOWED_ORIGIN=http://localhost:5173
```

## How interaction works

1. **Click on globe** → `onGlobeClick({lat, lng}, event)` fires.
2. The frontend creates a `Pin`, opens a dialog anchored at the click's screen coordinates (smart-positioned: above or below the click depending on viewport quadrant, clamped to viewport edges), and immediately fires `GET /api/geocode?lat&lng` to enrich the pin with place / region / country names.
3. The dialog auto-sends an initial "Tell me about this place." prompt to `POST /api/ask`. The backend prepends a system prompt and a structured location header (`Location: 48.8566° N, 2.3522° E\nPlace: Paris, Île-de-France, France`) and streams the answer back as SSE (`event: delta` chunks, then `event: done`).
4. While the dialog is open, the globe's OrbitControls are disabled — no rotation or zoom. Clicking outside the dialog closes it; the pin stays.
5. Pin markers are rendered via `htmlElementsData`, so they reproject onto the screen each frame and stick to their lat/lng as the globe rotates and scales.
6. The right-edge button toggles a sidebar listing every conversation. Clicking an entry flies the globe back to that pin and reopens its dialog with full prior chat history.
7. Pins + conversations persist in `localStorage` (debounced 500 ms).

## Files worth knowing

- `frontend/src/components/Dialog/DialogPositioner.ts` — pure positioning logic (anchor → placement).
- `frontend/src/lib/streaming.ts` — SSE parser → store updates.
- `frontend/src/store/useAppStore.ts` — single source of truth with persistence subscription.
- `backend/src/routes/ask.ts` — request shape, streaming proxy to DeepSeek.
- `backend/src/lib/prompt.ts` — system prompt + location-header formatter.
- `backend/src/lib/nominatim.ts` — reverse geocoding with TTL cache.

## Notes

- **Reasoning model:** `deepseek-v4-pro` runs internal reasoning before producing the answer. The backend forwards only `delta.content` chunks (skipping `reasoning_content`) so the user never sees scratch thinking — you'll see a brief "thinking…" indicator, then the answer streams in.
- **Nominatim:** the public service is rate-limited to ~1 req/s; the in-memory cache (24 h TTL, key `lat.toFixed(2),lng.toFixed(2)`) absorbs repeated clicks near the same spot. If reverse geocoding fails, lat/lng alone is still sent to the LLM — the response degrades gracefully.
- **CORS:** the Vite dev server proxies `/api/*` to the backend, so no CORS in dev. The backend still sends explicit `Access-Control-Allow-Origin` for direct cross-origin testing.
- **Earth textures:** loaded from `unpkg.com/three-globe/example/img/...` (NASA Blue Marble). For offline use, drop them into `frontend/public/earth/` and update `globeConfig.ts`.

## Build

```bash
pnpm build
# backend → backend/dist
# frontend → frontend/dist  (static; serve behind any CDN)
```

For production, point a single host at the static frontend bundle and reverse-proxy `/api/*` to the running backend (e.g., `node backend/dist/server.js`).
