import { useEffect, useMemo, useRef } from 'react';
import { Sparkles } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { experienceState } from '../scrollState';
import { createSpeedLinesMaterial } from '../shaders/speedLines';

interface DustStreak {
  x: number;
  y: number;
  z: number;
  width: number;
  length: number;
  drift: number;
}

const Z_MIN = -60;
const Z_MAX = 10;
const Z_LENGTH = Z_MAX - Z_MIN;

function wrapZ(value: number): number {
  return Z_MIN + ((((value - Z_MIN) % Z_LENGTH) + Z_LENGTH) % Z_LENGTH);
}

function makeStreaks(count: number): DustStreak[] {
  let seed = 61129;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return Array.from({ length: count }, () => ({
    x: (random() - 0.5) * 18,
    y: 0.3 + random() * 6.4,
    z: Z_MIN + random() * Z_LENGTH,
    width: 0.012 + random() * 0.035,
    length: 0.7 + random() * 2.8,
    drift: 0.7 + random() * 0.8,
  }));
}

/** Persistent ambient atmosphere shared by every chapter. */
export function Particles() {
  const lowPower = experienceState.lowPower || experienceState.quality === 'low';
  const streakCount = lowPower ? 20 : 72;
  const dustCount = experienceState.reducedMotion ? (lowPower ? 14 : 40) : lowPower ? 40 : 130;

  const streaks = useMemo(() => makeStreaks(streakCount), [streakCount]);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const accentTarget = useMemo(() => new THREE.Color('#38BDF8'), []);
  const material = useMemo(() => createSpeedLinesMaterial(), []);

  useEffect(() => () => material.dispose(), [material]);

  useFrame((_, delta) => {
    const s = experienceState;
    const d = Math.min(delta, 0.05);
    const ease = 1 - Math.exp(-d * 3);
    const velocity = Math.min(Math.abs(s.dampedVelocity) * 6, 16);
    // Signed and reversible: corridor metres plus a small progress term for
    // chapters where the ride world is not mounted.
    const scroll = s.reducedMotion ? 0 : s.worldDistance + s.progress * 18;

    accentTarget.set(s.accent);
    (material.uniforms.uColor.value as THREE.Color).lerp(accentTarget, ease);
    material.uniforms.uScroll.value = scroll;
    material.uniforms.uSpeed.value = s.reducedMotion ? 0 : velocity * 0.16;
    material.uniforms.uProgress.value = s.progress;
    material.uniforms.uOpacity.value = lowPower ? 0.5 : 0.75;

    if (!mesh.current) return;
    mesh.current.visible = !s.reducedMotion;
    streaks.forEach((streak, index) => {
      const z = wrapZ(streak.z + scroll * streak.drift);
      const sway = s.reducedMotion ? 0 : Math.sin(scroll * 0.11 + index * 0.7) * 0.12;
      dummy.position.set(streak.x + sway, streak.y, z);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(streak.width, streak.length, 1);
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(index, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <Sparkles
        key={dustCount}
        count={dustCount}
        scale={[20, 9, 70]}
        size={2.4}
        speed={experienceState.reducedMotion ? 0 : 0.16}
        opacity={lowPower ? 0.3 : 0.42}
        color="#DDF3FF"
      />
      <instancedMesh ref={mesh} args={[undefined, undefined, streakCount]} frustumCulled={false} material={material}>
        <planeGeometry args={[1, 1]} />
      </instancedMesh>
    </group>
  );
}
