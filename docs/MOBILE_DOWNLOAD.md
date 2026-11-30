# VELORA mobile download (Phase 6)

The home page includes a **Get the VELORA app** section immediately before the final CTA chapter (in the 3D scroll score) and before the final CTA card (in the static/no-WebGL fallback). The section uses CSS 3D for its phone mockup, so it adds no WebGL work to the persistent canvas.

## Configuration

Both values are build-time Vite variables. They are read from `import.meta.env` with safe defaults in `src/config/mobile.ts`; no secrets are involved.

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_GITHUB_REPO` | `confiance22/velora-mobile` | Public GitHub repository used for release metadata |
| `VITE_APK_URL` | `https://github.com/confiance22/velora-mobile/releases/latest/download/velora.apk` | Stable APK URL used by the button and QR code |

Copy `.env.example` to `.env` to override them locally, or set them in the Vercel project for production builds. Do not commit a `.env` with real credentials.

## Runtime behavior

- **Download APK** always points at `VITE_APK_URL`. It stays functional even if GitHub metadata cannot be fetched.
- The QR code (`react-qr-code`) encodes the same URL. On Android the download button is primary; on iOS and desktop the QR card is emphasized with the prompt **Scan with your Android phone**. iOS shows a disabled “iOS coming soon” badge.
- Device detection runs in `useEffect` from `navigator.userAgent`; no server rendering is involved.
- The section is reachable from the navbar (**Get the App**, home-page scroll link), the footer, and a dismissible mobile-browser banner. Banner dismissal is stored in `localStorage` under `velora:get-app-banner-dismissed`. Deep links to `/#get-the-app` scroll to the section.
- Animation uses Framer Motion `useReducedMotion` plus the existing global `prefers-reduced-motion` CSS rule. The phone, button glow and QR reveal fall back to static states.

## Release metadata

`src/hooks/useLatestRelease.ts` fetches:

```
https://api.github.com/repos/<VITE_GITHUB_REPO>/releases/latest
```

- Requests use `AbortController` with an 8 second timeout and are cancelled on unmount.
- Successful responses are cached in `sessionStorage` for **5 minutes** under `velora:release:<repo>:v3`; stale entries are removed on read and revalidated when the tab regains focus or the TTL expires.
- Displayed fields: release tag, published date, and APK asset size (when published).
- SHA-256 is shown with a copy button when the APK asset exposes a `sha256:` digest or when a `velora.apk.sha256` asset is present. When neither exists, the UI says the checksum is unavailable and renders **no checksum link**.
- HTTP 404, 403 and 429, network failures and timeouts are treated as “release details unavailable”. A Retry control is offered; the download button remains active. No placeholder version or size is invented.

## Verification

```bash
npm install
npm run build
```

The build must pass with no TypeScript errors. The existing Three.js chunk-size warning is expected.
