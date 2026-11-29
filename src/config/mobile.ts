/**
 * Mobile download configuration.
 *
 * Every value can be overridden at build time; the defaults point at the
 * stable public release so a plain `npm run build` always ships a working
 * download button. See docs/MOBILE_DOWNLOAD.md.
 */
export const GITHUB_REPO =
  import.meta.env.VITE_GITHUB_REPO?.trim() || 'confiance22/velora-mobile';

export const APK_URL =
  import.meta.env.VITE_APK_URL?.trim() ||
  'https://github.com/confiance22/velora-mobile/releases/latest/download/velora.apk';

export const RELEASE_API_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;

/** The app chapter lives in the gap between "how it works" and the final CTA. */
export const APP_SECTION_START = 0.82;
export const APP_SECTION_END = 0.92;
export const APP_SECTION_PROGRESS = (APP_SECTION_START + APP_SECTION_END) / 2;

export const BANNER_DISMISSED_KEY = 'velora:get-app-banner-dismissed';
