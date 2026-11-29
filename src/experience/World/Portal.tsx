import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { experienceState } from '../scrollState';
import { createColorWipeMaterial } from '../shaders/colorWipe';
import { createFresnelGlowMaterial } from '../shaders/fresnelGlow';

interface Particle {
  direction: THREE.Vector3;
  radius: number;
  size: number;
  tint: number;
}

const SWATCHES = ['#38BDF8', '#7DD3FC', '#0F172A', '#FFFFFF'];

function makeParticles(count: number): Particle[] {
  let seed = 77321;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return Array.from({ length: count }, () => {
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(2 * random() - 1);
    return {
      direction: new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.sin(phi) * Math.sin(theta),
        Math.cos(phi) * 0.65,
      ).normalize(),
      radius: 1.6 + random() * 3.4,
      size: 0.5 + random() * 1.1,
      tint: random(),
    };
  });
}

/** Chapter 8 — the exit portal. Brightness tracks proximity to this chapter. */
export function Portal() {
  const lowPower = experienceState.lowPower || experienceState.quality === 'low';
  const particleCount = lowPower ? 32 : 112;
  const particles = useMemo(() => makeParticles(particleCount), [particleCount]);

  const rings = useRef<THREE.Group>(null);
  const particleMesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const targetColor = useMemo(() => new THREE.Color('#38BDF8'), []);
  const instanceColor = useMemo(() => new THREE.Color(), []);

  const mainMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#38BDF8'),
        toneMapped: false,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  );
  const innerMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#FFFFFF'),
        toneMapped: false,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  );
  const particleMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#FFFFFF'),
        toneMapped: false,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  );
  const horizonMaterial = useMemo(() => createColorWipeMaterial(), []);
  const coreMaterial = useMemo(() => createFresnelGlowMaterial('#38BDF8'), []);

  useEffect(() => {
    return () => {
      mainMaterial.dispose();
      innerMaterial.dispose();
      particleMaterial.dispose();
      horizonMaterial.dispose();
      coreMaterial.dispose();
    };
  }, [mainMaterial, innerMaterial, particleMaterial, horizonMaterial, coreMaterial]);

  useEffect(() => {
    const mesh = particleMesh.current;
    if (!mesh) return;
    particles.forEach((particle, index) => {
      instanceColor.set(SWATCHES[Math.floor(particle.tint * SWATCHES.length) % SWATCHES.length]);
      mesh.setColorAt(index, instanceColor);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [particles, instanceColor]);

  useFrame((_, delta) => {
    const s = experienceState;
    const d = Math.min(delta, 0.05);
    const ease = 1 - Math.exp(-d * 3);
    const near = THREE.MathUtils.smoothstep(s.progress, 0.86, 0.95);
    const exitFade = 1 - THREE.MathUtils.smoothstep(s.progress, 0.98, 1) * 0.3;
    const inPortalChapter = s.activeChapter === 7;
    const intensity = Math.max(0.22, near * exitFade, inPortalChapter ? 1 : 0);
    const motion = s.reducedMotion ? 0 : 1;
    const scroll = s.progress * 14 + s.dampedVelocity * 0.8;

    targetColor.set(s.accent);
    mainMaterial.color.lerp(targetColor, ease);
    mainMaterial.opacity = 0.35 + intensity * 0.65;
    innerMaterial.color.lerp(targetColor, ease);
    innerMaterial.opacity = 0.14 + intensity * 0.34;
    particleMaterial.opacity = 0.28 + intensity * 0.62;

    (horizonMaterial.uniforms.uColor.value as THREE.Color).lerp(targetColor, ease);
    horizonMaterial.uniforms.uScroll.value = scroll;
    horizonMaterial.uniforms.uProgress.value = s.progress;
    horizonMaterial.uniforms.uOpacity.value = 0.35 + intensity * 0.65;

    (coreMaterial.uniforms.uColor.value as THREE.Color).lerp(targetColor, ease);
    coreMaterial.uniforms.uScroll.value = scroll;
    coreMaterial.uniforms.uProgress.value = s.progress;
    coreMaterial.uniforms.uOpacity.value = 0.2 + intensity * 0.7;

    if (rings.current) {
      const pulse = 1 + Math.sin(scroll * 1.25) * 0.025 * motion;
      rings.current.scale.setScalar((0.94 + intensity * 0.14) * pulse);
      rings.current.rotation.z = (s.progress * 0.42 + s.dampedVelocity * 0.05) * motion;
      rings.current.children.forEach((child, index) => {
        child.rotation.x = (index === 0 ? 0.12 : -0.16) + (s.progress * (index === 0 ? 0.18 : -0.24)) * motion;
      });
    }

    if (particleMesh.current) {
      particles.forEach((particle, index) => {
        const radius = particle.radius * (0.62 + intensity * 0.55);
        const spin = (scroll * 0.06 + index * 0.1) * motion;
        dummy.position.set(
          particle.direction.x * radius,
          particle.direction.y * radius,
          particle.direction.z * radius,
        );
        dummy.rotation.set(spin, spin * 0.7, 0);
        dummy.scale.setScalar(particle.size * (0.7 + intensity * 0.6));
        dummy.updateMatrix();
        particleMesh.current?.setMatrixAt(index, dummy.matrix);
      });
      particleMesh.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group position={[0, 1.4, -2]}>
      <ambientLight intensity={0.2} color="#8393C8" />
      <pointLight position={[0, 0, 2]} intensity={2.4} color="#38BDF8" distance={22} decay={2} />
      <pointLight position={[-3, 2, -4]} intensity={1.1} color="#0F172A" distance={20} decay={2} />

      {/* Horizon */}
      <mesh position={[0, 0, -6]} material={horizonMaterial}>
        <planeGeometry args={[22, 11]} />
      </mesh>

      <group ref={rings}>
        <mesh material={mainMaterial}>
          <torusGeometry args={[3.1, 0.14, 14, 112]} />
        </mesh>
        <mesh material={innerMaterial}>
          <torusGeometry args={[2.72, 0.055, 10, 96]} />
        </mesh>
        <mesh rotation={[0.35, 0.2, 0.4]} material={innerMaterial}>
          <torusGeometry args={[3.55, 0.035, 8, 96]} />
        </mesh>
        <mesh rotation={[-0.4, 0.5, 0]} material={mainMaterial}>
          <torusGeometry args={[2.35, 0.02, 8, 80]} />
        </mesh>
      </group>

      {/* Glowing core */}
      <mesh material={coreMaterial}>
        <sphereGeometry args={[1.15, 32, 24]} />
      </mesh>

      {/* Instanced particle burst */}
      <instancedMesh ref={particleMesh} args={[undefined, undefined, particleCount]} frustumCulled={false} material={particleMaterial}>
        <icosahedronGeometry args={[0.055, 0]} />
      </instancedMesh>
    </group>
  );
}
