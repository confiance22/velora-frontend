import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BikeModel, type HotspotId, type RideMotion } from '../components/three/BikeModel';
import type { VariantKey } from '../data/catalog';
import { experienceState, type RouteMode } from './scrollState';
import { chapterAt, RIDE_TUNING, rideBlend, sampleExperience } from './timeline';
import { useExperienceStore } from './store';

const LEADER_SEGMENTS = [
  { name: 'WheelFront', from: [0.54, 0.35, 0] as const, to: [1.16, 0.37, 0.34] as const },
  { name: 'WheelRear', from: [-0.54, 0.35, 0] as const, to: [-1.16, 0.37, 0.34] as const },
  { name: 'Fork', from: [0.3, 0.7, 0] as const, to: [0.43, 0.87, 0.06] as const },
  { name: 'Handlebar', from: [0.17, 0.91, 0] as const, to: [-0.18, 1.13, 0] as const },
  { name: 'Seatpost', from: [-0.13, 0.79, 0] as const, to: [-0.33, 0.93, 0] as const },
  { name: 'Saddle', from: [-0.17, 0.92, 0] as const, to: [-0.55, 1.22, 0] as const },
  { name: 'Crankset', from: [0, 0.29, 0.07] as const, to: [0.15, 0.25, 0.49] as const },
  { name: 'Battery', from: [0.15, 0.5, -0.05] as const, to: [0.21, 0.5, 0.37] as const },
];

function LeaderLines({ explodeRef }: { explodeRef: MutableRefObject<number> }) {
  const positions = useMemo(() => new Float32Array(LEADER_SEGMENTS.length * 6), []);
  const geometry = useMemo(() => {
    const created = new THREE.BufferGeometry();
    created.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return created;
  }, [positions]);
  const material = useRef<THREE.LineBasicMaterial>(null);
  const targetColor = useMemo(() => new THREE.Color(), []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(() => {
    const amount = Math.max(0, Math.min(1, explodeRef.current));
    LEADER_SEGMENTS.forEach((segment, index) => {
      const offset = index * 6;
      positions[offset] = segment.from[0];
      positions[offset + 1] = segment.from[1];
      positions[offset + 2] = segment.from[2];
      positions[offset + 3] = segment.from[0] + (segment.to[0] - segment.from[0]) * amount;
      positions[offset + 4] = segment.from[1] + (segment.to[1] - segment.from[1]) * amount;
      positions[offset + 5] = segment.from[2] + (segment.to[2] - segment.from[2]) * amount;
    });
    geometry.attributes.position.needsUpdate = true;
    if (material.current) {
      material.current.opacity = amount * 0.85;
      material.current.color.lerp(targetColor.set(experienceState.accent), 0.08);
    }
  });

  return (
    <lineSegments geometry={geometry} frustumCulled={false}>
      <lineBasicMaterial ref={material} color="#38BDF8" transparent opacity={0} depthWrite={false} toneMapped={false} />
    </lineSegments>
  );
}

function ExplodedLabels({ explodeRef }: { explodeRef: MutableRefObject<number> }) {
  const groups = useRef<Array<THREE.Group | null>>([]);

  useFrame(() => {
    const amount = Math.max(0, Math.min(1, explodeRef.current));
    LEADER_SEGMENTS.forEach((segment, index) => {
      const group = groups.current[index];
      if (!group) return;
      group.position.set(
        segment.to[0] + (index % 2 === 0 ? 0.08 : -0.08) * amount,
        segment.to[1] + 0.07 * amount,
        segment.to[2],
      );
      group.scale.setScalar(Math.max(0.001, amount));
    });
  });

  return (
    <>
      {LEADER_SEGMENTS.map((segment, index) => (
        <group key={segment.name} ref={(node) => { groups.current[index] = node; }}>
          <Html center distanceFactor={5} zIndexRange={[12, 0]} style={{ pointerEvents: 'none' }}>
            <span className="whitespace-nowrap rounded-full border border-white/20 bg-midnight/80 px-2.5 py-1 font-display text-[9px] font-semibold uppercase tracking-[0.16em] text-white/75 backdrop-blur-md">
              {segment.name.replace(/([a-z])([A-Z])/g, '$1 $2')}
            </span>
          </Html>
        </group>
      ))}
    </>
  );
}

interface BikeRigProps {
  mode: RouteMode;
}

/** Owns the persistent hero bike: transform, explode, spin, color and hotspots. */
export function BikeRig({ mode }: BikeRigProps) {
  const rig = useRef<THREE.Group>(null);
  const frameColorRef = useRef(experienceState.color);
  const accentColorRef = useRef(experienceState.accent);
  const explodeRef = useRef(0);
  const spinRef = useRef(0);
  const motionRef = useRef<RideMotion>({ active: false, speed: 0, distance: 0, steer: 0, bob: 0, bank: 0 });
  const curvePhase = useRef(0);
  const detailVariant = useExperienceStore((state) => state.detailVariant);
  const detailColor = useExperienceStore((state) => state.detailColor);
  const perf = useExperienceStore((state) => state.perf);
  const activeChapter = useExperienceStore((state) => state.activeChapter);
  const setActiveHotspot = useExperienceStore((state) => state.setActiveHotspot);

  const variant: VariantKey = mode === 'detail' ? detailVariant : 'electric';
  const lowPower = perf === 'low' || experienceState.lowPower;

  useFrame((state, delta) => {
    const d = Math.min(delta, 0.05);
    const group = rig.current;
    if (!group) return;

    const visible = mode === 'home' || mode === 'detail';
    group.visible = visible;
    if (!visible) return;

    const reduced = experienceState.reducedMotion;
    const sample = sampleExperience(experienceState.progress);
    const overrideColor = experienceState.colorOverride ?? (mode === 'detail' ? detailColor : sample.bike.color);
    const overrideAccent = experienceState.accentOverride ?? overrideColor;
    frameColorRef.current = overrideColor;
    accentColorRef.current = overrideAccent;
    experienceState.color = overrideColor;
    experienceState.accent = overrideAccent;

    const speed = Math.min(1, Math.abs(experienceState.velocity) / 2.5);
    const ride = mode === 'home' ? rideBlend(experienceState.progress) : 0;
    experienceState.dampedVelocity = THREE.MathUtils.damp(
      experienceState.dampedVelocity,
      experienceState.velocity,
      RIDE_TUNING.speedDamping,
      d,
    );
    const targetSpeed = reduced
      ? 0
      : THREE.MathUtils.clamp(
          RIDE_TUNING.cruiseSpeed + experienceState.dampedVelocity * RIDE_TUNING.velocityScale,
          RIDE_TUNING.maxReverse,
          RIDE_TUNING.maxForward,
        );
    experienceState.worldSpeed = THREE.MathUtils.damp(
      experienceState.worldSpeed,
      targetSpeed,
      RIDE_TUNING.speedDamping,
      d,
    );
    // Distance is integrated from signed speed so reversing the scroll reverses
    // the wheels, the corridor and the shader streaks together.
    if (ride > 0.001 && !reduced) experienceState.worldDistance += experienceState.worldSpeed * d;
    curvePhase.current = experienceState.worldDistance * RIDE_TUNING.curveRate;
    const curve = Math.sin(curvePhase.current);
    const bob = reduced ? 0 : ride * Math.sin(experienceState.worldDistance * 7.4) * RIDE_TUNING.bob;

    motionRef.current.active = ride > 0.01 && !reduced;
    motionRef.current.speed = motionRef.current.active ? experienceState.worldSpeed : 0;
    motionRef.current.distance = experienceState.worldDistance;
    motionRef.current.steer = motionRef.current.active ? curve * RIDE_TUNING.steer : 0;
    motionRef.current.bob = bob;
    motionRef.current.bank = motionRef.current.active ? curve * RIDE_TUNING.bank : 0;

    explodeRef.current = mode === 'home' ? sample.bike.explode * (1 - ride) : 0;
    spinRef.current = reduced
      ? 0
      : mode === 'detail'
        ? 0.12 + speed * 0.35
        : 0.2 + speed * 4.2 + (chapterAt(experienceState.progress) === 2 ? 0.4 : 0);

    const positionX = mode === 'detail' ? 0 : sample.bike.position[0] + ride * curve * 0.05;
    let positionY = mode === 'detail' ? 0 : sample.bike.position[1] + bob;
    let positionZ = mode === 'detail' ? 0 : sample.bike.position[2];
    let rotationX = mode === 'detail' ? 0 : sample.bike.rotation[0] + ride * bob * 0.4;
    let rotationY = mode === 'detail' ? -0.24 : THREE.MathUtils.lerp(sample.bike.rotation[1], RIDE_TUNING.bikeYaw, ride);
    const rotationZ = mode === 'detail' ? 0 : sample.bike.rotation[2] + motionRef.current.bank;
    const scale = mode === 'detail' ? 1.28 : sample.bike.scale;

    if (!reduced && mode === 'home') {
      rotationY += experienceState.pointerX * 0.06 * (1 - ride);
      rotationX += experienceState.pointerY * 0.03 * (1 - ride);
      positionY += Math.sin(state.clock.elapsedTime * 1.2) * 0.018 * (1 - ride);
      if (chapterAt(experienceState.progress) === 7) {
        positionZ += Math.sin(experienceState.progress * 48) * 0.05;
      }
    }

    group.position.set(
      THREE.MathUtils.damp(group.position.x, positionX, 5, d),
      THREE.MathUtils.damp(group.position.y, positionY, 5, d),
      THREE.MathUtils.damp(group.position.z, positionZ, 5, d),
    );
    group.rotation.set(
      THREE.MathUtils.damp(group.rotation.x, rotationX, 5, d),
      THREE.MathUtils.damp(group.rotation.y, rotationY, 5, d),
      THREE.MathUtils.damp(group.rotation.z, rotationZ, 5, d),
    );
    const nextScale = THREE.MathUtils.damp(group.scale.x, scale, 5, d);
    group.scale.setScalar(nextScale);
  });

  const showExploded = mode === 'home' && activeChapter === 1;

  return (
    <group ref={rig}>
      <BikeModel
        variant={variant}
        frameColor={frameColorRef.current}
        accentColor={accentColorRef.current}
        cinematic
        spin={false}
        lowPower={lowPower}
        frameColorRef={frameColorRef}
        accentColorRef={accentColorRef}
        explodeRef={explodeRef}
        spinRef={spinRef}
        motionRef={motionRef}
        showHotspots={mode === 'detail'}
        onHotspotClick={(id: HotspotId) => setActiveHotspot(id)}
      />
      {showExploded && <LeaderLines explodeRef={explodeRef} />}
      {showExploded && <ExplodedLabels explodeRef={explodeRef} />}
    </group>
  );
}
