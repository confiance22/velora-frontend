/**
 * Mutable per-frame scroll state.
 *
 * Scroll never sets React state. The master ScrollTrigger writes into this
 * object and every 3D system reads it inside useFrame, so scroll-driven motion
 * stays outside the React render cycle.
 */
import { APP_SECTION_PROGRESS } from '../config/mobile';

export type RouteMode = 'home' | 'fleet' | 'detail' | 'passive';
export type Quality = 'high' | 'medium' | 'low';

interface ExperienceState {
  progress: number;
  velocity: number;
  /** Damped signed scroll velocity and the resulting world speed in m/s. */
  dampedVelocity: number;
  worldSpeed: number;
  /** Signed distance travelled by the recycled world, used for exact wheel rotation. */
  worldDistance: number;
  activeChapter: number;
  routeMode: RouteMode;
  pointerX: number;
  pointerY: number;
  color: string;
  accent: string;
  colorOverride: string | null;
  accentOverride: string | null;
  warp: number;
  reducedMotion: boolean;
  lowPower: boolean;
  quality: Quality;
  detailVariant: 'city' | 'mountain' | 'electric';
  detailColor: string;
  scrollHeight: number;
}

export const experienceState: ExperienceState = {
  progress: 0,
  velocity: 0,
  dampedVelocity: 0,
  worldSpeed: 2.6,
  worldDistance: 0,
  activeChapter: 0,
  routeMode: 'home',
  pointerX: 0,
  pointerY: 0,
  color: '#7DD3FC',
  accent: '#7DD3FC',
  colorOverride: null,
  accentOverride: null,
  warp: 0,
  reducedMotion: false,
  lowPower: false,
  quality: 'high',
  detailVariant: 'city',
  detailColor: '#38BDF8',
  scrollHeight: 1,
};

interface LenisLike {
  scrollTo: (target: number | string, options?: Record<string, unknown>) => void;
}

let lenisInstance: LenisLike | null = null;

export function setLenisInstance(instance: LenisLike | null) {
  lenisInstance = instance;
}

export function getLenisInstance(): LenisLike | null {
  return lenisInstance;
}

const EXPERIENCE_ROOT_SELECTOR = '[data-experience-root]';

function applyScroll(destination: number) {
  if (lenisInstance) {
    lenisInstance.scrollTo(destination, { duration: 1.35, easing: (t: number) => 1 - Math.pow(1 - t, 3) });
  } else {
    window.scrollTo({ top: destination, behavior: 'smooth' });
  }
}

function scrollDocumentProgress(target: number) {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  applyScroll(target * maxScroll);
}

function scrollToAbsolute(destination: number, smooth: boolean) {
  window.scrollTo({ top: destination, behavior: smooth ? 'smooth' : 'auto' });
}

function scrollExperienceProgress(target: number) {
  const root = document.querySelector<HTMLElement>(EXPERIENCE_ROOT_SELECTOR);
  if (!root) return false;
  const rootTop = root.getBoundingClientRect().top + window.scrollY;
  const scrollable = Math.max(1, root.offsetHeight - window.innerHeight);
  applyScroll(rootTop + target * scrollable);
  return true;
}

/**
 * Scroll to a point inside the pinned experience. When the lazy home route has
 * not mounted yet, retry for a short window before falling back to the page.
 */
export function scrollToProgress(progress: number) {
  const target = Math.max(0, Math.min(1, progress));
  if (scrollExperienceProgress(target)) return;

  let attempts = 0;
  const retry = () => {
    attempts += 1;
    if (scrollExperienceProgress(target) || attempts >= 180) {
      scrollDocumentProgress(target);
      return;
    }
    window.requestAnimationFrame(retry);
  };
  window.requestAnimationFrame(retry);
}

function appSectionTarget(): number | null {
  const root = document.querySelector<HTMLElement>(EXPERIENCE_ROOT_SELECTOR);
  if (root) {
    const rootTop = root.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(1, root.offsetHeight - window.innerHeight);
    return rootTop + APP_SECTION_PROGRESS * scrollable;
  }
  const anchor = document.getElementById('get-the-app');
  return anchor ? anchor.getBoundingClientRect().top + window.scrollY : null;
}

/**
 * Move to the app chapter using the experience root, or its static anchor.
 * A late page mount or ScrollTrigger refresh can reset the first scroll, so a
 * hash navigation gets one guarded correction after the smooth scroll settles.
 */
export function scrollToAppSection() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let attempts = 0;
  const attempt = () => {
    const target = appSectionTarget();
    if (target !== null) {
      scrollToAbsolute(target, !reduced);
      window.setTimeout(() => {
        const latest = appSectionTarget();
        if (
          latest !== null &&
          Math.abs(window.scrollY - latest) > Math.max(80, window.innerHeight * 0.2)
        ) {
          scrollToAbsolute(latest, false);
        }
        // Framer Motion mounts its scroll listener after the lazy home route;
        // replay the settled position so the app overlay activates on deep links.
        window.dispatchEvent(new Event('scroll'));
      }, 1100);
      return;
    }
    attempts += 1;
    if (attempts < 180) window.requestAnimationFrame(attempt);
  };
  attempt();
}

export function setRouteMode(mode: RouteMode) {
  experienceState.routeMode = mode;
}

export function setPointer(x: number, y: number) {
  experienceState.pointerX = x;
  experienceState.pointerY = y;
}
