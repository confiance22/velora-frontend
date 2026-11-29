/**
 * Mutable per-frame scroll state.
 *
 * Scroll never sets React state. The master ScrollTrigger writes into this
 * object and every 3D system reads it inside useFrame, so scroll-driven motion
 * stays outside the React render cycle.
 */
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

export function scrollToProgress(progress: number) {
  const target = Math.max(0, Math.min(1, progress));
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const destination = target * maxScroll;
  if (lenisInstance) {
    lenisInstance.scrollTo(destination, { duration: 1.35, easing: (t: number) => 1 - Math.pow(1 - t, 3) });
  } else {
    window.scrollTo({ top: destination, behavior: 'smooth' });
  }
}

export function setRouteMode(mode: RouteMode) {
  experienceState.routeMode = mode;
}

export function setPointer(x: number, y: number) {
  experienceState.pointerX = x;
  experienceState.pointerY = y;
}
