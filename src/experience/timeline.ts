import * as THREE from 'three';

export type Vec3 = [number, number, number];

export interface Chapter {
  id: string;
  label: string;
  start: number;
  end: number;
  camera: {
    position: Vec3;
    target: Vec3;
    fov: number;
    /** Cumulative yaw, in radians, used to turn the spline into an orbit. */
    orbit: number;
  };
  bike: {
    position: Vec3;
    rotation: Vec3;
    scale: number;
    explode: number;
    color: string;
    accent: string;
  };
  environment: {
    fogColor: string;
    fogDensity: number;
    lightColor: string;
    bgGlow: number;
  };
  effects: {
    bloom: number;
    chromatic: number;
    dof: number;
  };
}

export const PALETTE = ['#7DD3FC', '#0284C7', '#1E293B', '#38BDF8', '#0F172A'] as const;

/**
 * Ride chapter tuning. `cruiseSpeed` is the idle world speed in m/s; scroll
 * velocity is damped, signed and added on top, so scrolling up can reverse the
 * whole corridor and every rotating part.
 */
export const RIDE_TUNING = {
  cruiseSpeed: 2.6,
  velocityScale: 6.4,
  maxForward: 15,
  maxReverse: -9,
  speedDamping: 4.2,
  fovMin: 45,
  fovMax: 72,
  camera: [0.62, 0.72, 2.55] as Vec3,
  cameraTarget: [0.18, 0.5, -6] as Vec3,
  lateralDrift: 0.22,
  lateralRate: 0.42,
  bikeYaw: Math.PI / 2,
  bob: 0.012,
  bank: 0.075,
  steer: 0.075,
  curveRate: 0.34,
  blendIn: [0.45, 0.53] as const,
  blendOut: [0.665, 0.7] as const,
} as const;

export function rideBlend(progress: number): number {
  const p = Math.max(0, Math.min(1, progress));
  return smoothstep((p - RIDE_TUNING.blendIn[0]) / (RIDE_TUNING.blendIn[1] - RIDE_TUNING.blendIn[0]))
    * (1 - smoothstep((p - RIDE_TUNING.blendOut[0]) / (RIDE_TUNING.blendOut[1] - RIDE_TUNING.blendOut[0])));
}

/**
 * The eight-choryography master config. Change ranges, framing, transforms,
 * colors and effect strengths here; every 3D system samples this object.
 */
export const chapters: Chapter[] = [
  {
    id: 'HERO',
    label: 'Ride the Future of the City',
    start: 0,
    end: 0.1,
    camera: { position: [3.25, 1.85, 5.4], target: [0, 0.58, 0], fov: 42, orbit: -0.32 },
    bike: { position: [0, 0, 0], rotation: [0, -0.28, 0], scale: 1, explode: 0, color: PALETTE[0], accent: PALETTE[0] },
    environment: { fogColor: '#07070e', fogDensity: 0.032, lightColor: '#7DD3FC', bgGlow: 0.42 },
    effects: { bloom: 0.62, chromatic: 0.0002, dof: 0 },
  },
  {
    id: 'EXPLODED',
    label: 'Engineered Piece by Piece',
    start: 0.1,
    end: 0.25,
    camera: { position: [3.4, 2.35, 4.6], target: [0, 0.62, 0], fov: 40, orbit: 1.76 },
    bike: { position: [0, 0.18, 0], rotation: [0, 0.28, 0], scale: 0.94, explode: 1, color: '#FFFFFF', accent: '#38BDF8' },
    environment: { fogColor: '#080b16', fogDensity: 0.026, lightColor: '#38BDF8', bgGlow: 0.58 },
    effects: { bloom: 0.75, chromatic: 0.0004, dof: 0.12 },
  },
  {
    id: 'WHEEL',
    label: 'Built to Glow',
    start: 0.25,
    end: 0.38,
    camera: { position: [0.92, 0.46, 1.24], target: [0.54, 0.37, 0], fov: 29, orbit: 1.1 },
    bike: { position: [0, 0, 0], rotation: [0, 0.52, 0], scale: 1.16, explode: 0, color: '#050505', accent: '#7DD3FC' },
    environment: { fogColor: '#04060d', fogDensity: 0.018, lightColor: '#7DD3FC', bgGlow: 0.72 },
    effects: { bloom: 1.35, chromatic: 0.0008, dof: 1 },
  },
  {
    id: 'COLOR',
    label: 'Your Color. Your Ride.',
    start: 0.38,
    end: 0.5,
    camera: { position: [3.05, 1.55, 4.45], target: [0, 0.55, 0], fov: 45, orbit: -0.18 },
    bike: { position: [0, 0, 0], rotation: [0, -0.34, 0], scale: 1, explode: 0, color: PALETTE[0], accent: PALETTE[0] },
    environment: { fogColor: '#0a0710', fogDensity: 0.03, lightColor: PALETTE[1], bgGlow: 0.86 },
    effects: { bloom: 1.05, chromatic: 0.0005, dof: 0.22 },
  },
  {
    id: 'RIDE',
    label: 'Feel the Speed',
    start: 0.5,
    end: 0.68,
    camera: { position: [0.62, 0.72, 2.55], target: [0.18, 0.5, -6], fov: 45, orbit: 0 },
    bike: { position: [0.12, 0, 0], rotation: [0, Math.PI / 2, 0], scale: 0.98, explode: 0, color: '#050505', accent: '#38BDF8' },
    environment: { fogColor: '#05020b', fogDensity: 0.045, lightColor: '#38BDF8', bgGlow: 1 },
    effects: { bloom: 1.25, chromatic: 0.0016, dof: 0 },
  },
  {
    id: 'SHOWROOM',
    label: 'Pick Your Machine',
    start: 0.68,
    end: 0.82,
    camera: { position: [0, 2.75, 7.15], target: [0, 0.62, 0], fov: 47, orbit: 0.42 },
    bike: { position: [0, -6, 0], rotation: [0, 0, 0], scale: 0.001, explode: 0, color: '#38BDF8', accent: '#7DD3FC' },
    environment: { fogColor: '#090a14', fogDensity: 0.021, lightColor: '#38BDF8', bgGlow: 0.64 },
    effects: { bloom: 0.82, chromatic: 0.0003, dof: 0 },
  },
  {
    id: 'HOW',
    label: 'Three Steps. Zero Friction.',
    start: 0.82,
    end: 0.92,
    camera: { position: [2.7, 1.72, 5.3], target: [0, 0.82, 0], fov: 43, orbit: -0.34 },
    bike: { position: [0, -6, 0], rotation: [0, 0, 0], scale: 0.001, explode: 0, color: '#7DD3FC', accent: '#7DD3FC' },
    environment: { fogColor: '#070810', fogDensity: 0.024, lightColor: '#7DD3FC', bgGlow: 0.55 },
    effects: { bloom: 0.72, chromatic: 0.0002, dof: 0 },
  },
  {
    id: 'CTA',
    label: 'Your City. Your Ride.',
    start: 0.92,
    end: 1,
    camera: { position: [0, 2.05, 8.2], target: [0, 0.7, -2.4], fov: 50, orbit: 0 },
    bike: { position: [0, -0.08, -1.35], rotation: [0, 0.08, 0], scale: 1.05, explode: 0, color: '#0F172A', accent: '#7DD3FC' },
    environment: { fogColor: '#0b0310', fogDensity: 0.034, lightColor: '#0F172A', bgGlow: 1 },
    effects: { bloom: 1.5, chromatic: 0.0006, dof: 0.1 },
  },
];

export const chapterAt = (progress: number): number => {
  const p = Math.max(0, Math.min(1, progress));
  for (let i = chapters.length - 1; i >= 0; i -= 1) {
    if (p >= chapters[i].start) return i;
  }
  return 0;
};

export const chapterCenter = (index: number): number => {
  const chapter = chapters[Math.max(0, Math.min(chapters.length - 1, index))];
  return (chapter.start + chapter.end) / 2;
};

export const chapterLocal = (progress: number, index = chapterAt(progress)): number => {
  const chapter = chapters[index];
  return Math.max(0, Math.min(1, (progress - chapter.start) / (chapter.end - chapter.start)));
};

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
export const smoothstep = (value: number) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpVec = (a: Vec3, b: Vec3, t: number): Vec3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
const colorA = new THREE.Color();
const colorB = new THREE.Color();
const lerpColor = (a: string, b: string, t: number) => {
  colorA.set(a);
  colorB.set(b);
  return `#${colorA.lerp(colorB, t).getHexString()}`;
};

interface Segment {
  a: Chapter;
  b: Chapter;
  t: number;
  index: number;
}

/** Blend between chapter centers so keyframes land inside their chapters. */
export function chapterSegment(progress: number): Segment {
  const p = clamp01(progress);
  const centers = chapters.map((_, index) => chapterCenter(index));
  if (p <= centers[0]) return { a: chapters[0], b: chapters[0], t: 0, index: 0 };
  if (p >= centers[centers.length - 1]) {
    const last = centers.length - 1;
    return { a: chapters[last], b: chapters[last], t: 0, index: last };
  }
  for (let i = 0; i < centers.length - 1; i += 1) {
    if (p <= centers[i + 1]) {
      return {
        a: chapters[i],
        b: chapters[i + 1],
        t: smoothstep((p - centers[i]) / (centers[i + 1] - centers[i])),
        index: i,
      };
    }
  }
  const last = chapters.length - 1;
  return { a: chapters[last], b: chapters[last], t: 0, index: last };
}

const cameraPoints = chapters.map((chapter) => new THREE.Vector3(...chapter.camera.position));
const targetPoints = chapters.map((chapter) => new THREE.Vector3(...chapter.camera.target));
export const cameraCurve = new THREE.CatmullRomCurve3(cameraPoints, false, 'catmullrom', 0.42);
export const targetCurve = new THREE.CatmullRomCurve3(targetPoints, false, 'catmullrom', 0.42);

function curveT(progress: number): number {
  const p = clamp01(progress);
  const centers = chapters.map((_, index) => chapterCenter(index));
  if (p <= centers[0]) return 0;
  if (p >= centers[centers.length - 1]) return 1;
  for (let i = 0; i < centers.length - 1; i += 1) {
    if (p <= centers[i + 1]) {
      return (i + (p - centers[i]) / (centers[i + 1] - centers[i])) / (centers.length - 1);
    }
  }
  return 1;
}

export interface CameraSample {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
  orbit: number;
}

export function sampleCamera(progress: number): CameraSample {
  const t = curveT(progress);
  const segment = chapterSegment(progress);
  return {
    position: cameraCurve.getPoint(t),
    target: targetCurve.getPoint(t),
    fov: lerp(segment.a.camera.fov, segment.b.camera.fov, segment.t),
    orbit: lerp(segment.a.camera.orbit, segment.b.camera.orbit, segment.t),
  };
}

export interface ExperienceSample {
  camera: CameraSample;
  chapterIndex: number;
  local: number;
  bike: {
    position: Vec3;
    rotation: Vec3;
    scale: number;
    explode: number;
    color: string;
    accent: string;
  };
  environment: {
    fogColor: string;
    fogDensity: number;
    lightColor: string;
    bgGlow: number;
  };
  effects: {
    bloom: number;
    chromatic: number;
    dof: number;
  };
}

/** Sample every animated channel from one progress value. */
export function sampleExperience(progress: number): ExperienceSample {
  const p = clamp01(progress);
  const segment = chapterSegment(p);
  const { a, b, t } = segment;
  const index = chapterAt(p);
  const local = chapterLocal(p, index);
  let color = lerpColor(a.bike.color, b.bike.color, t);

  if (index === 3) {
    const paletteT = local * (PALETTE.length - 1);
    const paletteIndex = Math.min(PALETTE.length - 2, Math.floor(paletteT));
    color = lerpColor(PALETTE[paletteIndex], PALETTE[paletteIndex + 1], smoothstep(paletteT - paletteIndex));
  }

  return {
    camera: sampleCamera(p),
    chapterIndex: index,
    local,
    bike: {
      position: lerpVec(a.bike.position, b.bike.position, t),
      rotation: lerpVec(a.bike.rotation, b.bike.rotation, t),
      scale: lerp(a.bike.scale, b.bike.scale, t),
      explode: lerp(a.bike.explode, b.bike.explode, t),
      color,
      accent: color === a.bike.color ? a.bike.accent : lerpColor(a.bike.accent, b.bike.accent, t),
    },
    environment: {
      fogColor: lerpColor(a.environment.fogColor, b.environment.fogColor, t),
      fogDensity: lerp(a.environment.fogDensity, b.environment.fogDensity, t),
      lightColor: lerpColor(a.environment.lightColor, b.environment.lightColor, t),
      bgGlow: lerp(a.environment.bgGlow, b.environment.bgGlow, t),
    },
    effects: {
      bloom: lerp(a.effects.bloom, b.effects.bloom, t),
      chromatic: lerp(a.effects.chromatic, b.effects.chromatic, t),
      dof: lerp(a.effects.dof, b.effects.dof, t),
    },
  };
}
