import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ContactShadows, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { experienceState } from '../scrollState';
import { createFresnelGlowMaterial } from '../shaders/fresnelGlow';

const CRYSTALS: Array<{
  position: [number, number, number];
  scale: number;
  rotation: [number, number, number];
}> = [
  { position: [-2.9, 1.35, -2.2], scale: 0.46, rotation: [0.2, 0.5, 0.1] },
  { position: [3.1, 0.95, -3.4], scale: 0.34, rotation: [-0.3, 0.8, 0.2] },
  { position: [-4.4, 0.65, 1.6], scale: 0.26, rotation: [0.4, 0.2, -0.2] },
  { position: [2.2, 1.85, 1.2], scale: 0.2, rotation: [0.1, 1.1, 0.3] },
];

const HALOS: Array<{ position: [number, number, number]; radius: number; rotation: [number, number, number] }> = [
  { position: [-1.8, 1.5, -1.1], radius: 0.72, rotation: [1.2, 0.3, 0.1] },
  { position: [2.6, 1.2, -2.6], radius: 0.52, rotation: [0.8, 0.9, 0.2] },
  { position: [0.6, 2.1, -4.2], radius: 0.95, rotation: [1.4, 0.1, 0.4] },
];

/** Chapter 1 — quiet product studio with a palette-driven rim light. */
export function Studio() {
  const groundRing = useRef<THREE.Mesh>(null);
  const ringMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const crystals = useRef<THREE.Group>(null);
  const rimLight = useRef<THREE.PointLight>(null);
  const lastProgress = useRef(experienceState.progress);
  const targetAccent = useMemo(() => new THREE.Color('#38BDF8'), []);
  const glowMaterial = useMemo(() => createFresnelGlowMaterial('#38BDF8'), []);

  const lowPower = experienceState.lowPower || experienceState.quality === 'low';
  const dustCount = experienceState.reducedMotion ? 18 : lowPower ? 34 : 96;
  const shadowResolution = lowPower ? 256 : 512;

  useEffect(() => () => glowMaterial.dispose(), [glowMaterial]);

  useEffect(() => {
    crystals.current?.children.forEach((child) => {
      child.userData.baseY = child.position.y;
    });
  }, []);

  useFrame((_, delta) => {
    const s = experienceState;
    const d = Math.min(delta, 0.05);
    const motion = s.reducedMotion ? 0 : 1;
    const ease = 1 - Math.exp(-d * 3.5);
    const scrollDelta = s.progress - lastProgress.current;
    lastProgress.current = s.progress;

    targetAccent.set(s.accent);
    glowMaterial.uniforms.uScroll.value = s.progress * 10 + s.dampedVelocity * 0.6;
    glowMaterial.uniforms.uProgress.value = s.progress;
    (glowMaterial.uniforms.uColor.value as THREE.Color).lerp(targetAccent, ease);

    if (groundRing.current) {
      const pulse = 1 + Math.sin(s.progress * 18 + s.dampedVelocity * 0.8) * 0.045 * motion;
      groundRing.current.scale.setScalar(pulse);
    }
    if (ringMaterial.current) ringMaterial.current.color.lerp(targetAccent, ease);

    if (rimLight.current) {
      rimLight.current.color.lerp(targetAccent, ease);
      rimLight.current.intensity =
        (lowPower ? 1.4 : 2.2) + Math.sin(s.progress * 14 + s.dampedVelocity * 0.7) * 0.22 * motion;
    }

    if (crystals.current) {
      crystals.current.rotation.y += scrollDelta * 2.4 * motion;
      crystals.current.children.forEach((child, index) => {
        if (s.reducedMotion) return;
        child.rotation.y += scrollDelta * (1.8 + index * 0.4);
        child.rotation.x += scrollDelta * 0.7;
        const baseY = typeof child.userData.baseY === 'number' ? child.userData.baseY : child.position.y;
        child.position.y = baseY + Math.sin(s.progress * 16 + index * 1.3) * 0.035;
      });
    }
  });

  return (
    <group>
      <ambientLight intensity={0.28} color="#6C7BB0" />
      <pointLight ref={rimLight} position={[3.4, 3.2, -2.6]} intensity={2.2} distance={18} decay={2} color="#38BDF8" />
      <pointLight position={[-4, 2.4, 2]} intensity={0.6} color="#0F172A" distance={14} decay={2} />

      {/* Dark circular stage */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow>
        <circleGeometry args={[9, 64]} />
        <meshStandardMaterial color="#080911" roughness={0.34} metalness={0.52} />
      </mesh>

      {/* Ground rings */}
      <mesh ref={groundRing} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[4.55, 4.7, 96]} />
        <meshBasicMaterial ref={ringMaterial} color="#38BDF8" toneMapped={false} transparent opacity={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <ringGeometry args={[6.1, 6.14, 96]} />
        <meshBasicMaterial color="#FFFFFF" toneMapped={false} transparent opacity={0.12} side={THREE.DoubleSide} />
      </mesh>

      <ContactShadows
        position={[0, 0.02, 0]}
        opacity={0.6}
        scale={16}
        blur={2.6}
        far={5}
        resolution={shadowResolution}
        color="#000000"
      />

      {/* Low-poly crystals at staggered depths */}
      <group ref={crystals}>
        {CRYSTALS.map((crystal, index) => (
          <mesh
            key={index}
            position={crystal.position}
            rotation={crystal.rotation}
            scale={crystal.scale}
            material={glowMaterial}
          >
            <octahedronGeometry args={[1, 0]} />
          </mesh>
        ))}
      </group>

      {HALOS.map((halo, index) => (
        <mesh key={index} position={halo.position} rotation={halo.rotation}>
          <torusGeometry args={[halo.radius, 0.012, 6, 40]} />
          <meshBasicMaterial color="#9CEBFF" toneMapped={false} transparent opacity={0.38} />
        </mesh>
      ))}

      <Sparkles
        key={dustCount}
        count={dustCount}
        scale={[14, 6, 14]}
        size={2.1}
        speed={experienceState.reducedMotion ? 0 : 0.22}
        opacity={0.42}
        color="#CFEEFF"
      />
    </group>
  );
}
