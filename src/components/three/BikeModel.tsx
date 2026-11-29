/**
 * VELORA LIGHT-LINE bike, built from Three.js primitives.
 *
 * Blender MCP was unavailable in this environment, so this is the documented
 * R3F fallback. It keeps the exact part names, pivots, materials and hotspot
 * names from the build spec, so the app behaves the same way it would with
 * the exported .glb files.
 */
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import gsap from 'gsap';
import * as THREE from 'three';
import { VARIANTS, type VariantKey } from '../../data/catalog';

export type HotspotId = 'frame' | 'wheel' | 'saddle' | 'drivetrain' | 'handlebar' | 'battery';

/** Signed, physically coherent drivetrain state written by BikeRig. */
export interface RideMotion {
  /** Only the ride chapter owns the wheels; other chapters keep their spin channel. */
  active: boolean;
  speed: number;
  distance: number;
  steer: number;
  bob: number;
  bank: number;
}

interface BikeMaterials {
  frame: THREE.MeshPhysicalMaterial;
  accent: THREE.MeshStandardMaterial;
  carbon: THREE.MeshStandardMaterial;
  tire: THREE.MeshStandardMaterial;
  rim: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  lightLine: THREE.MeshStandardMaterial;
  halo: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  gold: THREE.MeshStandardMaterial;
}

interface BikeModelProps {
  variant: VariantKey;
  frameColor?: string;
  accentColor?: string;
  spin?: boolean;
  speed?: number;
  autoRotate?: boolean;
  showHotspots?: boolean;
  onHotspotClick?: (id: HotspotId) => void;
  lowPower?: boolean;
  /** Imperative cinematic channels are read inside useFrame, never via React. */
  frameColorRef?: MutableRefObject<string>;
  accentColorRef?: MutableRefObject<string>;
  explodeRef?: MutableRefObject<number>;
  spinRef?: MutableRefObject<number>;
  /** Physical ride channel; overrides spinRef when present. */
  motionRef?: MutableRefObject<RideMotion>;
  cinematic?: boolean;
}

const HOTSPOT_LABELS: Record<HotspotId, string> = {
  frame: 'Sculpted Light-Line frame',
  wheel: 'Halo rim · glowing ring',
  saddle: 'Floating perforated saddle',
  drivetrain: 'Turbine chainring · 44T',
  handlebar: 'Ergonomic cockpit',
  battery: 'Integrated 5-segment battery',
};

type Vec3Tuple = [number, number, number];

const EXPLODE_OFFSETS: Record<string, Vec3Tuple> = {
  Frame: [0, 0, 0],
  Fork: [0.13, 0.17, 0.06],
  WheelFront: [0.62, 0.02, 0.34],
  WheelRear: [-0.62, 0.02, 0.34],
  Crankset: [0.15, -0.04, 0.42],
  Stem: [-0.18, 0.16, 0.05],
  Handlebar: [-0.35, 0.22, 0],
  Seatpost: [-0.2, 0.14, 0],
  Saddle: [-0.38, 0.3, 0],
  Battery: [0.06, 0, 0.42],
};

const EXPLODE_PARTS = Object.keys(EXPLODE_OFFSETS);
const SPINNING_PARTS = new Set(['WheelFront', 'WheelRear', 'Crankset']);

/** Eased with a tiny mechanical overshoot; returns to exact zero for reassembly. */
function explodeEase(value: number) {
  const t = Math.max(0, Math.min(1, value));
  if (t <= 0.0001) return 0;
  if (t >= 0.9999) return 1;
  return 1 - Math.pow(1 - t, 3) + Math.sin(t * Math.PI) * 0.075 * (1 - t);
}

function useBikeMaterials(
  frameColor: string,
  accentColor: string,
  cinematic: boolean,
  frameColorRef?: MutableRefObject<string>,
  accentColorRef?: MutableRefObject<string>,
): BikeMaterials {
  const materials = useMemo<BikeMaterials>(() => {
    const frame = new THREE.MeshPhysicalMaterial({
      color: frameColor,
      metalness: 0.85,
      roughness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      iridescence: 0.4,
      envMapIntensity: 1.5,
    });
    frame.name = 'MAT_Frame_Paint';
    const accent = new THREE.MeshStandardMaterial({ color: accentColor, metalness: 1, roughness: 0.25 });
    accent.name = 'MAT_Accent';
    const carbon = new THREE.MeshStandardMaterial({ color: '#050505', metalness: 0.6, roughness: 0.3 });
    carbon.name = 'MAT_Carbon';
    const tire = new THREE.MeshStandardMaterial({ color: '#0D0D13', roughness: 0.9 });
    tire.name = 'MAT_Tire';
    const rim = new THREE.MeshStandardMaterial({ color: '#B9C2D4', metalness: 1, roughness: 0.35 });
    rim.name = 'MAT_RimBrushed';
    const leather = new THREE.MeshStandardMaterial({ color: '#1B1B24', roughness: 0.55 });
    leather.name = 'MAT_Leather';
    const lightLine = new THREE.MeshStandardMaterial({
      color: '#000000',
      emissive: accentColor,
      emissiveIntensity: 4,
      toneMapped: false,
    });
    lightLine.name = 'MAT_LightLine';
    const halo = new THREE.MeshStandardMaterial({
      color: '#000000',
      emissive: accentColor,
      emissiveIntensity: 3,
      toneMapped: false,
    });
    halo.name = 'MAT_HaloRim';
    const glass = new THREE.MeshPhysicalMaterial({
      color: '#9FE9FF',
      transparent: true,
      opacity: 0.5,
      roughness: 0.1,
      metalness: 0.2,
    });
    glass.name = 'MAT_Glass';
    const gold = new THREE.MeshStandardMaterial({ color: '#E5B93C', metalness: 1, roughness: 0.2 });
    gold.name = 'MAT_Accent_Gold';
    return { frame, accent, carbon, tire, rim, leather, lightLine, halo, glass, gold };
    // Materials are stable objects: colors are animated imperatively below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (cinematic) return;
    gsap.to(materials.frame.color, {
      r: new THREE.Color(frameColor).r,
      g: new THREE.Color(frameColor).g,
      b: new THREE.Color(frameColor).b,
      duration: 0.8,
      ease: 'power2.out',
    });
  }, [frameColor, materials, cinematic]);

  useEffect(() => {
    if (cinematic) return;
    const accentThree = new THREE.Color(accentColor);
    gsap.to(materials.accent.color, { r: accentThree.r, g: accentThree.g, b: accentThree.b, duration: 0.8 });
    gsap.to(materials.lightLine.emissive, { r: accentThree.r, g: accentThree.g, b: accentThree.b, duration: 0.8 });
    gsap.to(materials.halo.emissive, { r: accentThree.r, g: accentThree.g, b: accentThree.b, duration: 0.8 });
  }, [accentColor, materials, cinematic]);

  const targetFrame = useMemo(() => new THREE.Color(), []);
  const targetAccent = useMemo(() => new THREE.Color(), []);

  useFrame((_, delta) => {
    if (!cinematic) return;
    const alpha = 1 - Math.exp(-Math.min(delta, 0.05) * 7);
    if (frameColorRef?.current) materials.frame.color.lerp(targetFrame.set(frameColorRef.current), alpha);
    if (accentColorRef?.current) {
      targetAccent.set(accentColorRef.current);
      materials.accent.color.lerp(targetAccent, alpha);
      materials.lightLine.emissive.lerp(targetAccent, alpha);
      materials.halo.emissive.lerp(targetAccent, alpha);
    }
  });

  useEffect(() => {
    return () => Object.values(materials).forEach((material) => material.dispose());
  }, [materials]);

  return materials;
}

interface TubeProps {
  points: [number, number, number][];
  radius: number;
  material: THREE.Material;
  name: string;
  segments?: number;
  radialSegments?: number;
}

function Tube({ points, radius, material, name, segments = 24, radialSegments = 10 }: TubeProps) {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return new THREE.TubeGeometry(curve, segments, radius, radialSegments, false);
  }, [points, radius, segments, radialSegments]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh name={name} geometry={geometry} material={material} castShadow />;
}

interface StrutProps {
  from: [number, number, number];
  to: [number, number, number];
  r1: number;
  r2?: number;
  material: THREE.Material;
  name: string;
  sides?: number;
  flatten?: number;
}

/** Tapered, optionally flattened tube between two points (oval aero profile). */
function Strut({ from, to, r1, r2, material, name, sides = 12, flatten = 1 }: StrutProps) {
  const { position, quaternion, length } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const direction = b.clone().sub(a);
    return {
      position: a.clone().add(b).multiplyScalar(0.5),
      quaternion: new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        direction.clone().normalize(),
      ),
      length: direction.length(),
    };
  }, [from, to]);
  return (
    <mesh name={name} position={position} quaternion={quaternion} scale={[flatten, 1, 1]} material={material} castShadow>
      <cylinderGeometry args={[r2 ?? r1, r1, length, sides, 1]} />
    </mesh>
  );
}

interface WheelProps {
  name: string;
  x: number;
  radius: number;
  tireWidth: number;
  tread: 'rib' | 'knobby' | 'chunky';
  materials: BikeMaterials;
  spinRef?: MutableRefObject<THREE.Group | null>;
  disc?: boolean;
  cassette?: boolean;
  motor?: boolean;
  lowPower: boolean;
}

function Wheel({ name, x, radius, tireWidth, tread, materials, spinRef, disc, cassette, motor, lowPower }: WheelProps) {
  const minor = tireWidth / 2;
  const major = radius - minor;
  const rimRadius = major - minor * 0.72;
  const spokes = useMemo(() => {
    const count = lowPower ? 16 : 28;
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      const endAngle = angle + 0.18 * (i % 2 === 0 ? 1 : -1);
      const start = new THREE.Vector2(Math.cos(angle) * 0.035, Math.sin(angle) * 0.035);
      const end = new THREE.Vector2(Math.cos(endAngle) * rimRadius, Math.sin(endAngle) * rimRadius);
      const mid = start.clone().add(end).multiplyScalar(0.5);
      return {
        key: i,
        position: [mid.x, mid.y, 0] as [number, number, number],
        rotation: Math.atan2(end.y - start.y, end.x - start.x),
        length: start.distanceTo(end),
      };
    });
  }, [rimRadius, lowPower]);

  const treadBlocks = useMemo(() => {
    if (lowPower) return [];
    const count = tread === 'knobby' ? 48 : tread === 'chunky' ? 40 : 32;
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      return {
        key: i,
        position: [Math.cos(angle) * radius, Math.sin(angle) * radius, 0] as [number, number, number],
        rotation: angle,
      };
    });
  }, [radius, tread, lowPower]);

  return (
    <group ref={spinRef} name={name} position={[x, radius, 0]}>
      {/* Tire + tread */}
      <mesh name="Tire" material={materials.tire} castShadow>
        <torusGeometry args={[major, minor, lowPower ? 8 : 14, lowPower ? 40 : 72]} />
      </mesh>
      {treadBlocks.map((block) => (
        <mesh
          key={block.key}
          position={block.position}
          rotation={[0, 0, block.rotation]}
          material={materials.tire}
        >
          <boxGeometry
            args={[
              tread === 'rib' ? 0.012 : tread === 'chunky' ? 0.032 : 0.038,
              tread === 'rib' ? 0.004 : 0.012,
              tireWidth * (tread === 'rib' ? 0.9 : 1.4),
            ]}
          />
        </mesh>
      ))}
      {/* Aero rim + inset emissive halo on the inner side wall */}
      <mesh name="Rim" material={materials.rim} castShadow>
        <torusGeometry args={[rimRadius, 0.013, 8, 64]} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} name="HaloRim" position={[0, 0, side * (tireWidth * 0.42)]} material={materials.halo}>
          <torusGeometry args={[rimRadius - 0.006, 0.0035, 6, 64]} />
        </mesh>
      ))}
      {/* 28 tangential bladed spokes */}
      {spokes.map((spoke) => (
        <mesh
          key={spoke.key}
          name="Spoke"
          position={spoke.position}
          rotation={[0, 0, spoke.rotation]}
          material={materials.rim}
        >
          <boxGeometry args={[spoke.length, 0.0035, 0.0016]} />
        </mesh>
      ))}
      {/* Hub, flanges, cassette / motor */}
      <mesh name="Hub" rotation={[Math.PI / 2, 0, 0]} material={materials.carbon} castShadow>
        <cylinderGeometry args={[0.024, 0.024, motor ? 0.14 : 0.09, 16]} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0, 0, side * 0.035]} rotation={[Math.PI / 2, 0, 0]} material={materials.rim}>
          <cylinderGeometry args={[0.042, 0.042, 0.008, 16]} />
        </mesh>
      ))}
      {cassette &&
        Array.from({ length: 8 }, (_, i) => (
          <mesh
            key={i}
            name="Cassette"
            position={[0, 0, -0.05 - i * 0.008]}
            rotation={[Math.PI / 2, 0, 0]}
            material={materials.rim}
          >
            <cylinderGeometry args={[0.052 - i * 0.004, 0.052 - i * 0.004, 0.005, 14]} />
          </mesh>
        ))}
      {motor && (
        <group name="MotorHub">
          <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.accent} castShadow>
            <cylinderGeometry args={[0.075, 0.075, 0.13, 24]} />
          </mesh>
          {Array.from({ length: 12 }, (_, i) => {
            const angle = (i / 12) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.cos(angle) * 0.079, Math.sin(angle) * 0.079, 0]}
                rotation={[0, 0, angle]}
                material={materials.carbon}
              >
                <boxGeometry args={[0.018, 0.006, 0.12]} />
              </mesh>
            );
          })}
        </group>
      )}
      {disc && (
        <group name="DiscBrake">
          <mesh position={[0, 0, 0.055]} rotation={[Math.PI / 2, 0, 0]} material={materials.rim}>
            <cylinderGeometry args={[0.08, 0.08, 0.002, 24]} />
          </mesh>
          <mesh position={[0.055, 0.055, 0.07]} material={materials.accent}>
            <boxGeometry args={[0.05, 0.065, 0.025]} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function Hotspot({
  id,
  position,
  show,
  onClick,
}: {
  id: HotspotId;
  position: [number, number, number];
  show: boolean;
  onClick?: (id: HotspotId) => void;
}) {
  return (
    <group name={`HS_${id.charAt(0).toUpperCase()}${id.slice(1)}`} position={position}>
      {show && (
        <Html center distanceFactor={5} zIndexRange={[20, 0]}>
          <button
            type="button"
            aria-label={HOTSPOT_LABELS[id]}
            onClick={() => onClick?.(id)}
            className="whitespace-nowrap rounded-full border border-lime/60 bg-midnight/85 px-3 py-1.5 font-display text-[11px] font-semibold tracking-wide text-lime shadow-glow backdrop-blur-md transition-transform hover:scale-110"
          >
            {HOTSPOT_LABELS[id]}
          </button>
        </Html>
      )}
      {!show && (
        <mesh>
          <sphereGeometry args={[0.008, 8, 8]} />
          <meshBasicMaterial color="#7DD3FC" />
        </mesh>
      )}
    </group>
  );
}

export function BikeModel({
  variant,
  frameColor,
  accentColor,
  spin = true,
  speed = 0.4,
  autoRotate = false,
  showHotspots = false,
  onHotspotClick,
  lowPower = false,
  frameColorRef,
  accentColorRef,
  explodeRef,
  spinRef,
  motionRef,
  cinematic = false,
}: BikeModelProps) {
  const config = VARIANTS[variant];
  const finalFrame = frameColor ?? config.frame;
  const finalAccent = accentColor ?? config.accent;
  const materials = useBikeMaterials(finalFrame, finalAccent, cinematic, frameColorRef, accentColorRef);

  const root = useRef<THREE.Group>(null);
  const wheelFront = useRef<THREE.Group | null>(null);
  const wheelRear = useRef<THREE.Group | null>(null);
  const crankset = useRef<THREE.Group>(null);
  const pedalLeft = useRef<THREE.Group>(null);
  const pedalRight = useRef<THREE.Group>(null);
  const partGroups = useRef<Map<string, THREE.Group>>(new Map());
  const partBases = useRef<Map<string, { position: THREE.Vector3; rotation: THREE.Euler }>>(new Map());
  const smoothedExplode = useRef(0);
  const lastRideDistance = useRef(0);

  const geometry: Record<string, number> = {
    city: { wheelbase: 1.08, radius: 0.35, tire: 0.04, rearX: -0.54, frontX: 0.54 },
    mountain: { wheelbase: 1.12, radius: 0.37, tire: 0.058, rearX: -0.56, frontX: 0.56 },
    electric: { wheelbase: 1.10, radius: 0.36, tire: 0.062, rearX: -0.55, frontX: 0.55 },
  }[variant];

  const bbY = 0.29;
  const headBottom: [number, number, number] = [0.30, variant === 'mountain' ? 0.68 : 0.70, 0];
  const headTop: [number, number, number] = [0.255, variant === 'mountain' ? 0.84 : 0.86, 0];
  const seatTop: [number, number, number] = [-0.13, 0.76, 0];
  const saddleY = 0.92;
  const crankAngle = useRef(0);

  useEffect(() => {
    if (!root.current) return;
    const groups = new Map<string, THREE.Group>();
    const bases = new Map<string, { position: THREE.Vector3; rotation: THREE.Euler }>();
    root.current.traverse((object) => {
      if (object instanceof THREE.Group && EXPLODE_PARTS.includes(object.name)) {
        groups.set(object.name, object);
        bases.set(object.name, { position: object.position.clone(), rotation: object.rotation.clone() });
      }
    });
    partGroups.current = groups;
    partBases.current = bases;
  }, [variant]);

  useFrame((state, delta) => {
    const d = Math.min(delta, 0.05);

    if (cinematic && explodeRef) {
      const target = Math.max(0, Math.min(1, explodeRef.current));
      smoothedExplode.current = THREE.MathUtils.damp(smoothedExplode.current, target, 6.5, d);
      const amount = explodeEase(smoothedExplode.current);
      const time = state.clock.elapsedTime;
      partGroups.current.forEach((group, name) => {
        const base = partBases.current.get(name);
        const offset = EXPLODE_OFFSETS[name];
        if (!base || !offset) return;
        group.position.set(base.position.x + offset[0] * amount, base.position.y + offset[1] * amount, base.position.z + offset[2] * amount);
        if (!SPINNING_PARTS.has(name)) {
          const drift = amount * 0.055;
          group.rotation.set(
            base.rotation.x + Math.sin(time * 0.7 + name.length) * drift,
            base.rotation.y + Math.cos(time * 0.53 + name.length) * drift,
            base.rotation.z + Math.sin(time * 0.41 + name.length) * drift * 0.5,
          );
        }
      });
      const spinAmount = motionRef
        ? Math.abs(motionRef.current.speed) * 0.5
        : Math.abs(spinRef?.current ?? 0);
      materials.lightLine.emissiveIntensity = 3.4 + Math.sin(time * 2.4) * 0.75 + Math.min(spinAmount, 6) * 0.2;
      materials.halo.emissiveIntensity = 3 + Math.sin(time * 1.9) * 0.6 + Math.min(spinAmount, 6) * 0.16;
    }

    if (autoRotate && root.current) root.current.rotation.y += d * 0.16;

    if (cinematic && motionRef?.current.active) {
      // World distance is authoritative: theta = distance / radius, reversible.
      const motion = motionRef.current;
      const deltaDistance = motion.distance - lastRideDistance.current;
      lastRideDistance.current = motion.distance;
      const wheelDelta = deltaDistance / geometry.radius;
      if (wheelFront.current) wheelFront.current.rotation.z -= wheelDelta;
      if (wheelRear.current) wheelRear.current.rotation.z -= wheelDelta;
      const wheelOmega = motion.speed / geometry.radius;
      const crankOmega = wheelOmega / 2.8;
      crankAngle.current += d * crankOmega;
      if (crankset.current) crankset.current.rotation.z -= d * crankOmega;
      // Pedals are children of Crankset: counter-rotate locally so they stay level.
      if (pedalLeft.current) pedalLeft.current.rotation.z = crankAngle.current;
      if (pedalRight.current) pedalRight.current.rotation.z = crankAngle.current;
      if (wheelFront.current) wheelFront.current.rotation.y = motion.steer;
      root.current?.getObjectByName('Fork')?.rotation.set(0, motion.steer * 0.75, 0);
      return;
    }

    const spinSpeed = cinematic ? (spinRef?.current ?? 0) : spin ? speed : 0;
    if (spinSpeed !== 0) {
      crankAngle.current += d * spinSpeed * 2.2;
      if (wheelFront.current) wheelFront.current.rotation.z -= (d * spinSpeed * 2.2) / geometry.radius;
      if (wheelRear.current) wheelRear.current.rotation.z -= (d * spinSpeed * 2.2) / geometry.radius;
      if (crankset.current) crankset.current.rotation.z -= d * spinSpeed * 2.2;
      // Pedals are children of Crankset: counter-rotate locally so they stay level.
      if (pedalLeft.current) pedalLeft.current.rotation.z = crankAngle.current;
      if (pedalRight.current) pedalRight.current.rotation.z = crankAngle.current;
    }

    if (motionRef && !motionRef.current.active) {
      const fork = root.current?.getObjectByName('Fork');
      if (fork) fork.rotation.y = THREE.MathUtils.damp(fork.rotation.y, 0, 6, d);
      if (wheelFront.current) wheelFront.current.rotation.y = THREE.MathUtils.damp(wheelFront.current.rotation.y, 0, 6, d);
    }
    if (motionRef) lastRideDistance.current = motionRef.current.distance;
  });

  const topTubePoints: [number, number, number][] =
    variant === 'city'
      ? [headTop, [0.15, 0.62, 0], [0.0, 0.50, 0], [-0.07, 0.53, 0], seatTop]
      : variant === 'mountain'
        ? [headTop, [0.10, 0.88, 0], [-0.04, 0.87, 0], seatTop]
        : [headTop, [0.12, 0.82, 0], [-0.03, 0.79, 0], seatTop];

  const lightLinePoints: [number, number, number][] = [
    [headTop[0], headTop[1] + 0.045, 0.032],
    ...topTubePoints.slice(1, -1).map((p) => [p[0], p[1] + 0.022, 0.026] as [number, number, number]),
    [seatTop[0], seatTop[1] + 0.03, 0.024],
    [-0.34, 0.60, 0.02],
    [geometry.rearX, geometry.radius + 0.012, 0.015],
  ];

  const chainCurve = useMemo(() => {
    const points = [
      new THREE.Vector3(0.095, bbY + 0.02, 0.07),
      new THREE.Vector3(0.03, bbY + 0.10, 0.07),
      new THREE.Vector3(-0.24, bbY + 0.08, 0.07),
      new THREE.Vector3(geometry.rearX, geometry.radius + 0.052, 0.07),
      new THREE.Vector3(geometry.rearX, geometry.radius - 0.052, 0.07),
      new THREE.Vector3(-0.24, bbY - 0.09, 0.07),
      new THREE.Vector3(0.02, bbY - 0.10, 0.07),
    ];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.25), 100, 0.004, 4, true);
  }, [geometry.rearX, geometry.radius]);
  useEffect(() => () => chainCurve.dispose(), [chainCurve]);

  return (
    <group ref={root} name={`VeloraBike_${config.type.charAt(0)}${config.type.slice(1).toLowerCase()}`}>
      {/* ---------------- FRAME ---------------- */}
      <group name="Frame">
        <Strut from={[0, bbY, 0]} to={headBottom} r1={variant === 'electric' ? 0.072 : 0.042} r2={variant === 'electric' ? 0.055 : 0.032} sides={variant === 'electric' ? 6 : 14} flatten={variant === 'electric' ? 1 : 0.72} material={materials.frame} name="DownTube" />
        <Strut from={[0, bbY, 0]} to={seatTop} r1={0.032} r2={0.022} material={materials.frame} name="SeatTube" />
        <Tube points={topTubePoints} radius={variant === 'mountain' ? 0.026 : 0.022} material={materials.frame} name="TopTube" segments={32} />
        <mesh name="BottomBracketShell" position={[0, bbY, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.frame} castShadow>
          <cylinderGeometry args={[0.048, 0.048, 0.105, 20]} />
        </mesh>
        <Strut from={headBottom} to={headTop} r1={0.038} r2={0.042} material={materials.frame} name="HeadTube" sides={16} />
        <mesh name="HeadCollar" position={headTop} rotation={[Math.PI / 2, 0, 0]} material={materials.accent}>
          <cylinderGeometry args={[0.05, 0.042, 0.018, 20]} />
        </mesh>
        <Strut from={[0, bbY - 0.005, -0.045]} to={[geometry.rearX, geometry.radius, -0.045]} r1={0.017} r2={0.012} material={materials.frame} name="ChainStayL" />
        <Strut from={[0, bbY - 0.005, 0.045]} to={[geometry.rearX, geometry.radius, 0.045]} r1={0.017} r2={0.012} material={materials.frame} name="ChainStayR" />
        <Strut from={[-0.125, 0.735, -0.048]} to={[geometry.rearX, geometry.radius, -0.018]} r1={0.013} r2={0.008} sides={8} flatten={0.42} material={materials.frame} name="SeatStayL" />
        <Strut from={[-0.125, 0.735, 0.048]} to={[geometry.rearX, geometry.radius, 0.018]} r1={0.013} r2={0.008} sides={8} flatten={0.42} material={materials.frame} name="SeatStayR" />
        {variant === 'mountain' && (
          <mesh name="HeadTubeGusset" position={[0.19, 0.75, 0]} rotation={[0, 0, -0.4]} material={materials.frame}>
            <boxGeometry args={[0.16, 0.018, 0.05]} />
          </mesh>
        )}
        {variant === 'city' && (
          <>
            <mesh name="ChainGuard" position={[-0.01, bbY + 0.045, 0.075]} rotation={[0, 0, 0.12]} material={materials.frame}>
              <boxGeometry args={[0.30, 0.012, 0.012]} />
            </mesh>
            <mesh name="FrontRack" position={[geometry.frontX - 0.01, geometry.radius + 0.23, 0]} material={materials.rim}>
              <boxGeometry args={[0.24, 0.008, 0.18]} />
            </mesh>
            <Strut from={[0.06, 0.24, 0]} to={[0.02, 0.01, 0]} r1={0.008} r2={0.006} material={materials.rim} name="Kickstand" />
          </>
        )}
        {/* Embossed V logo on the down tube */}
        <group name="VLogo" position={[0.14, 0.49, -0.056]} rotation={[0, 0, -0.8]}>
          <Strut from={[-0.02, 0.015, 0]} to={[0, -0.015, 0]} r1={0.004} r2={0.004} material={materials.accent} name="VLeft" />
          <Strut from={[0, -0.015, 0]} to={[0.02, 0.015, 0]} r1={0.004} r2={0.004} material={materials.accent} name="VRight" />
        </group>
      </group>

      {/* ---------------- FORK ---------------- */}
      <group name="Fork">
        {variant === 'mountain' ? (
          <>
            {[-0.048, 0.048].map((z) => (
              <group key={z}>
                <Strut from={[headBottom[0], headBottom[1] - 0.02, z]} to={[0.44, 0.46, z]} r1={0.018} r2={0.016} material={materials.gold} name="Stanchion" />
                <Strut from={[0.44, 0.46, z]} to={[geometry.frontX, geometry.radius, z]} r1={0.022} r2={0.018} material={materials.accent} name="ForkLower" />
              </group>
            ))}
          </>
        ) : (
          [-0.042, 0.042].map((z) => (
            <Strut key={z} from={[headBottom[0], headBottom[1] - 0.02, z]} to={[geometry.frontX, geometry.radius, z]} r1={0.02} r2={0.012} sides={10} flatten={0.45} material={materials.frame} name="BladeFork" />
          ))
        )}
      </group>

      {/* ---------------- WHEELS ---------------- */}
      <Wheel name="WheelRear" x={geometry.rearX} radius={geometry.radius} tireWidth={geometry.tire} tread={variant === 'mountain' ? 'knobby' : variant === 'electric' ? 'chunky' : 'rib'} materials={materials} spinRef={wheelRear} cassette={variant !== 'city'} disc={variant === 'mountain'} motor={variant === 'electric'} lowPower={lowPower} />
      <Wheel name="WheelFront" x={geometry.frontX} radius={geometry.radius} tireWidth={geometry.tire} tread={variant === 'mountain' ? 'knobby' : variant === 'electric' ? 'chunky' : 'rib'} materials={materials} spinRef={wheelFront} disc={variant === 'mountain'} lowPower={lowPower} />

      {(variant === 'city' || variant === 'electric') &&
        [
          { name: 'Fender_Front', x: geometry.frontX },
          { name: 'Fender_Rear', x: geometry.rearX },
        ].map((fender) => (
          <mesh key={fender.name} name={fender.name} position={[fender.x, geometry.radius, 0]} rotation={[0, 0, -0.25]} material={materials.frame}>
            <torusGeometry args={[geometry.radius + 0.025, 0.008, 6, 48, Math.PI * 0.85]} />
          </mesh>
        ))}

      {/* ---------------- DRIVETRAIN ---------------- */}
      <group name="Crankset" ref={crankset} position={[0, bbY, 0]}>
        <mesh name="CrankAxle" rotation={[Math.PI / 2, 0, 0]} material={materials.carbon}>
          <cylinderGeometry args={[0.014, 0.014, 0.16, 12]} />
        </mesh>
        <mesh name="CrankArmL" position={[0, 0, -0.07]} material={materials.carbon} castShadow>
          <boxGeometry args={[0.018, 0.17, 0.012]} />
        </mesh>
        <mesh name="CrankArmR" position={[0, 0, 0.07]} rotation={[0, 0, Math.PI]} material={materials.carbon} castShadow>
          <boxGeometry args={[0.018, 0.17, 0.012]} />
        </mesh>
        <group name="ChainRing" position={[0, 0, 0.075]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.accent} castShadow>
            <cylinderGeometry args={[0.10, 0.10, 0.006, 44]} />
          </mesh>
          {Array.from({ length: 44 }, (_, i) => {
            const a = (i / 44) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.104, Math.sin(a) * 0.104, 0]} rotation={[0, 0, a]} material={materials.accent}>
                <boxGeometry args={[0.009, 0.006, 0.006]} />
              </mesh>
            );
          })}
          {Array.from({ length: 5 }, (_, i) => {
            const a = (i / 5) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.052, Math.sin(a) * 0.052, 0.004]} rotation={[0, 0, a + 0.6]} material={materials.carbon}>
                <boxGeometry args={[0.058, 0.014, 0.003]} />
              </mesh>
            );
          })}
        </group>
        <group name="PedalLeft" ref={pedalLeft} position={[0, -0.17, -0.10]}>
          <mesh name="PedalLeft" material={materials.carbon}>
            <boxGeometry args={[0.10, 0.012, 0.075]} />
          </mesh>
        </group>
        <group name="PedalRight" ref={pedalRight} position={[0, 0.17, 0.10]}>
          <mesh name="PedalRight" material={materials.carbon}>
            <boxGeometry args={[0.10, 0.012, 0.075]} />
          </mesh>
        </group>
      </group>
      <mesh name="Chain" geometry={chainCurve} material={materials.rim} />
      {variant !== 'city' && (
        <group name="RearDerailleur" position={[geometry.rearX + 0.055, geometry.radius - 0.075, -0.075]}>
          <mesh material={materials.accent}>
            <boxGeometry args={[0.045, 0.09, 0.02]} />
          </mesh>
          {[0.03, -0.03].map((y) => (
            <mesh key={y} position={[0, y, 0.015]} rotation={[Math.PI / 2, 0, 0]} material={materials.carbon}>
              <cylinderGeometry args={[0.019, 0.019, 0.012, 12]} />
            </mesh>
          ))}
        </group>
      )}

      {/* ---------------- COCKPIT ---------------- */}
      <group name="Stem">
        <Strut from={headTop} to={[headTop[0] - 0.085, headTop[1] + 0.055, 0]} r1={0.017} r2={0.015} material={materials.accent} name="StemBody" />
        <mesh name="HeadsetCap" position={[headTop[0] - 0.006, headTop[1] + 0.038, 0]} material={materials.accent}>
          <cylinderGeometry args={[0.022, 0.022, 0.012, 16]} />
        </mesh>
      </group>
      <group name="Handlebar" position={[headTop[0] - 0.085, headTop[1] + 0.055, 0]}>
        {variant === 'city' ? (
          <Tube points={[[0.015, 0.03, -0.30], [0.03, 0.06, -0.15], [0, 0.05, 0], [0.03, 0.06, 0.15], [0.015, 0.03, 0.30]]} radius={0.011} material={materials.rim} name="SweptBar" />
        ) : variant === 'mountain' ? (
          <Strut from={[0, 0, -0.38]} to={[0, 0, 0.38]} r1={0.011} r2={0.011} material={materials.rim} name="FlatBar" />
        ) : (
          <Tube points={[[-0.01, 0.05, -0.34], [0.01, 0.075, -0.17], [0, 0.05, 0], [0.01, 0.075, 0.17], [-0.01, 0.05, 0.34]]} radius={0.012} material={materials.rim} name="RiserBar" />
        )}
        {[-1, 1].map((side) => {
          const z = side * (variant === 'mountain' ? 0.33 : variant === 'city' ? 0.27 : 0.30);
          return (
            <group key={side}>
              <mesh name="Grips" position={[0, variant === 'mountain' ? 0 : 0.045, z]} rotation={[Math.PI / 2, 0, 0]} material={materials.leather}>
                <cylinderGeometry args={[0.016, 0.016, 0.10, 12]} />
              </mesh>
              <mesh name="BrakeLevers" position={[-0.045, variant === 'mountain' ? -0.02 : 0.02, z - side * 0.07]} rotation={[0, 0, 0.3]} material={materials.accent}>
                <boxGeometry args={[0.075, 0.012, 0.012]} />
              </mesh>
              <Tube points={[[-0.045, 0, z - side * 0.07], [-0.09, -0.05, side * 0.19], [0.02, -0.12, side * 0.12], [headTop[0] - 0.01 - 0.075, headTop[1] - 0.02 - 0.035, side * 0.035]]} radius={0.0022} material={materials.carbon} name="Cable" segments={16} />
            </group>
          );
        })}
      </group>

      {/* ---------------- SEAT GROUP ---------------- */}
      <group name="Seatpost">
        <Strut from={[-0.115, 0.72, 0]} to={[-0.165, saddleY - 0.02, 0]} r1={0.014} r2={0.014} material={materials.carbon} name="CarbonPost" />
        <mesh name="SeatCollar" position={[-0.12, 0.75, 0]} rotation={[Math.PI / 2, 0, -0.28]} material={materials.accent}>
          <cylinderGeometry args={[0.028, 0.028, 0.02, 16]} />
        </mesh>
      </group>
      <group name="Saddle" position={[-0.17, saddleY, 0]}>
        <mesh material={materials.leather} scale={[0.135, 0.018, 0.075]} castShadow>
          <sphereGeometry args={[1, 20, 12]} />
        </mesh>
        <mesh position={[-0.04, 0.012, 0]} scale={[0.09, 0.012, 0.055]} material={materials.leather}>
          <sphereGeometry args={[1, 16, 10]} />
        </mesh>
        <mesh position={[-0.01, 0.019, 0]} material={materials.carbon}>
          <boxGeometry args={[0.12, 0.004, 0.018]} />
        </mesh>
        <mesh name="TailLight" position={[-0.14, 0.005, 0]} material={materials.lightLine}>
          <boxGeometry args={[0.012, 0.006, 0.055]} />
        </mesh>
      </group>

      {/* ---------------- SIGNATURE LIGHT-LINE ---------------- */}
      <Tube points={lightLinePoints} radius={0.003} material={materials.lightLine} name="LightLine" segments={48} radialSegments={6} />

      {/* ---------------- ELECTRIC EXTRAS ---------------- */}
      {variant === 'electric' && (
        <>
          <group name="Battery" position={[0.15, 0.50, -0.048]} rotation={[0, 0, -0.96]}>
            <mesh material={materials.carbon}>
              <boxGeometry args={[0.32, 0.075, 0.06]} />
            </mesh>
            {Array.from({ length: 5 }, (_, i) => (
              <mesh key={i} name={`ChargeSegment_${i + 1}`} position={[-0.11 + i * 0.055, 0.04, 0]} material={materials.lightLine}>
                <boxGeometry args={[0.038, 0.006, 0.004]} />
              </mesh>
            ))}
          </group>
          <group name="Display" position={[headTop[0] - 0.11, headTop[1] + 0.115, 0]}>
            <mesh material={materials.carbon}>
              <boxGeometry args={[0.11, 0.065, 0.022]} />
            </mesh>
            <mesh position={[0, 0, 0.013]} material={materials.lightLine}>
              <boxGeometry args={[0.085, 0.045, 0.003]} />
            </mesh>
            <mesh position={[0, 0, 0.016]} material={materials.glass}>
              <boxGeometry args={[0.09, 0.05, 0.002]} />
            </mesh>
          </group>
          <group name="Headlight" position={[0.285, 0.73, 0]} rotation={[0, 0, -0.35]}>
            <mesh material={materials.carbon}>
              <cylinderGeometry args={[0.026, 0.03, 0.06, 16]} />
            </mesh>
            <mesh position={[0, 0.031, 0]} material={materials.glass}>
              <cylinderGeometry args={[0.024, 0.024, 0.004, 16]} />
            </mesh>
            <mesh position={[0, 0.034, 0]} material={materials.lightLine}>
              <cylinderGeometry args={[0.018, 0.018, 0.003, 16]} />
            </mesh>
          </group>
        </>
      )}

      {/* ---------------- HOTSPOTS ---------------- */}
      <Hotspot id="frame" position={[0.02, 0.62, 0.06]} show={showHotspots} onClick={onHotspotClick} />
      <Hotspot id="wheel" position={[geometry.frontX, geometry.radius + 0.10, 0.06]} show={showHotspots} onClick={onHotspotClick} />
      <Hotspot id="saddle" position={[-0.17, saddleY + 0.09, 0]} show={showHotspots} onClick={onHotspotClick} />
      <Hotspot id="drivetrain" position={[0.0, bbY + 0.15, 0.09]} show={showHotspots} onClick={onHotspotClick} />
      <Hotspot id="handlebar" position={[headTop[0] - 0.085, headTop[1] + 0.16, 0]} show={showHotspots} onClick={onHotspotClick} />
      {variant === 'electric' && <Hotspot id="battery" position={[0.15, 0.57, 0.08]} show={showHotspots} onClick={onHotspotClick} />}
    </group>
  );
}
