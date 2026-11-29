# VELORA Web

Public site, rider portal, and admin portal for the VELORA 3D bicycle rental platform.

## Stack

React 18, Vite, TypeScript, Tailwind CSS, React Router, Axios, TanStack Query, Zustand, Three.js / React Three Fiber / drei, Framer Motion, GSAP ScrollTrigger, Lenis, react-hook-form + zod.

## Run locally

Requires Node 20+ and the [VELORA API](https://github.com/confiance22/velora-backend) running at `http://localhost:8080/api`.

```bash
cp .env.example .env   # optional; defaults are already set
npm install
npm run dev -- --host 0.0.0.0
```

The app opens at `http://localhost:5173`.

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8080/api` in development, `/api` in production | Backend base URL |

## Vercel deployment

This repository is configured for Vercel through [`vercel.json`](./vercel.json). Connect `confiance22/velora-frontend` to the existing Vercel project using the GitHub integration so every push to `main` deploys automatically. Production builds read [`.env.production`](./.env.production) and default to the same-origin `/api` path. Vercel proxies `/api/*` to `https://velora-backend.fly.dev/api/*`, so browsers never need to resolve the Fly hostname directly. Set `VITE_API_URL` in the Vercel project only if you need a different backend.

The backend must allow the deployed Vercel origin in `VELORA_CORS_ORIGINS`.

## Routes

- Public: `/`, `/bikes`, `/bikes/:id`, `/book/:id`, `/about`, `/contact`
- Rider portal: `/account`, `/account/bookings`, `/account/profile`
- Admin portal: `/admin`, `/admin/bookings`, `/admin/fleet`, `/admin/reports`, `/admin/enquiries`, `/admin/profile`

If the API is unavailable, the catalog falls back to a local dataset and bookings are stored in `localStorage` as offline demo tickets.

## Demo accounts

These accounts are seeded by the backend.

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@velora.com` | `Admin@123` |
| Rider | `demo@velora.com` | `Rider@123` |

## 3D implementation

The Blender MCP server was unavailable during the build, so the documented fallback is active: procedural React Three Fiber bikes with the specified part names, pivots, materials, and hotspots. See [`docs/3D_FALLBACK.md`](./docs/3D_FALLBACK.md).

The original product build specification is retained at [`docs/BUILD_SPEC.md`](./docs/BUILD_SPEC.md).

## Quality checks

```bash
npm run lint
npm run build
```

The build currently emits a non-blocking chunk-size warning for the Three.js bundle.
