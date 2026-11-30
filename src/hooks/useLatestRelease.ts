import { useCallback, useEffect, useState } from 'react';
import { GITHUB_REPO, RELEASE_API_URL } from '../config/mobile';

export interface ReleaseInfo {
  tag: string;
  publishedAt: string | null;
  apkSize: number | null;
  sha256: string | null;
  htmlUrl: string | null;
}

export type ReleaseFailure = 'rate-limit' | 'not-found' | 'network';
export type ReleaseStatus = 'loading' | 'ready' | 'unavailable';

interface ReleaseState {
  status: ReleaseStatus;
  info: ReleaseInfo | null;
  failure: ReleaseFailure | null;
}

interface CachedRelease {
  fetchedAt: number;
  info: ReleaseInfo;
}

interface GitHubAsset {
  name: string;
  size?: number;
  digest?: string;
  browser_download_url?: string;
}

interface GitHubRelease {
  tag_name?: string;
  published_at?: string;
  html_url?: string;
  assets?: GitHubAsset[];
}

const CACHE_TTL_MS = 5 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 8000;
const APK_ASSET_NAME = 'velora.apk';
const CHECKSUM_ASSET_NAME = 'velora.apk.sha256';
const cacheKey = `velora:release:${GITHUB_REPO}:v3`;

function readCache(): CachedRelease | null {
  try {
    const raw = window.sessionStorage.getItem(cacheKey);
    if (!raw) return null;
    const cached = JSON.parse(raw) as CachedRelease;
    if (!cached || typeof cached.fetchedAt !== 'number' || !cached.info) return null;
    if (Date.now() - cached.fetchedAt > CACHE_TTL_MS) {
      window.sessionStorage.removeItem(cacheKey);
      return null;
    }
    return cached;
  } catch {
    return null;
  }
}

function writeCache(info: ReleaseInfo): CachedRelease {
  const cached: CachedRelease = { fetchedAt: Date.now(), info };
  try {
    window.sessionStorage.setItem(cacheKey, JSON.stringify(cached));
  } catch {
    // Storage can be blocked (private mode, quota); metadata is optional.
  }
  return cached;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function checksumFromText(text: string): string | null {
  const match = text.match(/\b[a-f0-9]{64}\b/i);
  return match ? match[0].toLowerCase() : null;
}

async function getJson(url: string, signal: AbortSignal): Promise<GitHubRelease> {
  const response = await fetch(url, {
    headers: { Accept: 'application/vnd.github+json' },
    signal,
  });
  if (!response.ok) {
    const error = new Error(`GitHub responded with ${response.status}`) as Error & { status?: number };
    error.status = response.status;
    throw error;
  }
  const payload: unknown = await response.json();
  if (!isRecord(payload)) throw new Error('Unexpected release payload');
  return payload as GitHubRelease;
}

async function getText(url: string, signal: AbortSignal): Promise<string | null> {
  const response = await fetch(url, { signal });
  if (!response.ok) return null;
  return response.text();
}

/** Latest public release metadata, cached in sessionStorage and revalidated when stale. */
export function useLatestRelease() {
  const [state, setState] = useState<ReleaseState>({ status: 'loading', info: null, failure: null });
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timers = new Set<number>();
    let refreshTimer: number | undefined;

    const scheduleRefresh = (delayMs: number) => {
      if (refreshTimer !== undefined) window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => setAttempt((value) => value + 1), delayMs);
    };
    const revalidateIfStale = () => {
      if (document.visibilityState !== 'visible' || readCache()) return;
      setAttempt((value) => value + 1);
    };
    window.addEventListener('focus', revalidateIfStale);
    document.addEventListener('visibilitychange', revalidateIfStale);

    const cached = readCache();
    if (cached && attempt === 0) {
      setState({ status: 'ready', info: cached.info, failure: null });
      scheduleRefresh(Math.max(0, CACHE_TTL_MS - (Date.now() - cached.fetchedAt)) + 50);
    } else {
      const withTimeout = <T,>(work: Promise<T>) => {
        const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
        timers.add(timer);
        return work.finally(() => {
          window.clearTimeout(timer);
          timers.delete(timer);
        });
      };

      setState({ status: 'loading', info: null, failure: null });

      (async () => {
        try {
          const release = await withTimeout(getJson(RELEASE_API_URL, controller.signal));
          if (cancelled) return;

          const assets = Array.isArray(release.assets) ? release.assets : [];
          const namedAsset = (name: string) =>
            assets.find((asset) => typeof asset?.name === 'string' && asset.name.toLowerCase() === name);
          const apk =
            namedAsset(APK_ASSET_NAME) ??
            assets.find((asset) => typeof asset?.name === 'string' && asset.name.toLowerCase().endsWith('.apk'));
          const checksum = namedAsset(CHECKSUM_ASSET_NAME);
          const digest =
            apk?.name.toLowerCase() === APK_ASSET_NAME
              ? (apk.digest?.match(/^sha256:([a-f0-9]{64})$/i)?.[1]?.toLowerCase() ?? null)
              : null;

          let sha256 = digest;
          if (!sha256 && checksum?.browser_download_url) {
            try {
              const text = await withTimeout(getText(checksum.browser_download_url, controller.signal));
              if (!cancelled) sha256 = text ? checksumFromText(text) : null;
            } catch {
              sha256 = null;
            }
          }
          if (cancelled) return;

          const info: ReleaseInfo = {
            tag: typeof release.tag_name === 'string' && release.tag_name ? release.tag_name : 'latest',
            publishedAt: typeof release.published_at === 'string' ? release.published_at : null,
            apkSize: typeof apk?.size === 'number' && apk.size > 0 ? apk.size : null,
            sha256,
            htmlUrl: typeof release.html_url === 'string' ? release.html_url : null,
          };
          writeCache(info);
          if (!cancelled) {
            setState({ status: 'ready', info, failure: null });
            scheduleRefresh(CACHE_TTL_MS + 50);
          }
        } catch (error) {
          if (cancelled) return;
          const status = (error as Error & { status?: number }).status;
          const failure: ReleaseFailure = status === 404 ? 'not-found' : status === 403 || status === 429 ? 'rate-limit' : 'network';
          setState({ status: 'unavailable', info: null, failure });
        }
      })();
    }

    return () => {
      cancelled = true;
      controller.abort();
      timers.forEach((timer) => window.clearTimeout(timer));
      if (refreshTimer !== undefined) window.clearTimeout(refreshTimer);
      window.removeEventListener('focus', revalidateIfStale);
      document.removeEventListener('visibilitychange', revalidateIfStale);
    };
  }, [attempt]);

  return { ...state, retry };
}
