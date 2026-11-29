import { Suspense, useRef, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { BikeModel, type HotspotId } from './BikeModel';
import { useAppStore } from '../../store/useAppStore';
import type { VariantKey } from '../../data/catalog';

interface BikeSceneProps {
  variant: VariantKey;
  frameColor?: string;
  accentColor?: string;
  mode?: 'hero' | 'viewer' | 'card';
  spin?: boolean;
  speed?: number;
  showHotspots?: boolean;
  onHotspotClick?: (id: HotspotId) => void;
  className?: string;
}

function Rig({
  mode,
  children,
}: {
  mode: 'hero' | 'viewer' | 'card';
  children: ReactNode;
}) {
  const group = useRef<THREE.Group>(null);
  const scrollProgress = useAppStore((s) => s.scrollProgress);

  useFrame((state, delta) => {
    const d = Math.min(delta, 0.05);
    if (mode === 'hero' && group.current) {
      // GSAP ScrollTrigger writes scrollProgress; the bike glides between
      // detail stations while its color morphs in BikeModel.
      const chapter = Math.min(3, Math.floor(scrollProgress * 4));
      const local = (scrollProgress * 4) % 1;
      const targets = [
        { x: 0, y: 0.05, z: 0, ry: 0.25, scale: 1 },
        { x: 0.28, y: -0.08, z: 0.45, ry: -1.15, scale: 1.22 },
        { x: -0.20, y: 0.02, z: 0.35, ry: 1.25, scale: 1.18 },
        { x: 0, y: 0.12, z: 0, ry: 2.5, scale: 0.95 },
      ];
      const from = targets[chapter];
      const to = targets[Math.min(chapter + 1, 3)];
      const t = THREE.MathUtils.smoothstep(local, 0, 1);
      group.current.position.x = THREE.MathUtils.lerp(group.current.position.x, THREE.MathUtils.lerp(from.x, to.x, t), d * 3);
      group.current.position.y = THREE.MathUtils.lerp(group.current.position.y, THREE.MathUtils.lerp(from.y, to.y, t) + Math.sin(state.clock.elapsedTime * 0.8) * 0.02, d * 3);
      group.current.position.z = THREE.MathUtils.lerp(group.current.position.z, THREE.MathUtils.lerp(from.z, to.z, t), d * 3);
      group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, THREE.MathUtils.lerp(from.ry, to.ry, t), d * 2);
      const scale = THREE.MathUtils.lerp(from.scale, to.scale, t);
      group.current.scale.setScalar(THREE.MathUtils.lerp(group.current.scale.x, scale, d * 3));
      // Subtle mouse parallax.
      state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, 2.6 + state.pointer.x * 0.35, d * 2);
      state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, 1.35 + state.pointer.y * 0.2, d * 2);
      state.camera.lookAt(0, 0.55, 0);
    }
  });

  return <group ref={group}>{children}</group>;
}

function Studio({ lowPower, mode }: { lowPower: boolean; mode: 'hero' | 'viewer' | 'card' }) {
  return (
    <>
      <ambientLight intensity={mode === 'card' ? 0.65 : 0.42} />
      <directionalLight
        position={[3.5, 5, 3]}
        intensity={2.4}
        castShadow={!lowPower && mode !== 'card'}
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[-3, 2.2, -2.5]} color="#0F172A" intensity={mode === 'card' ? 8 : 22} distance={9} />
      <pointLight position={[3, 1.4, -3]} color="#38BDF8" intensity={mode === 'card' ? 6 : 16} distance={9} />
      <pointLight position={[0, 3, 2.5]} color="#7DD3FC" intensity={mode === 'card' ? 5 : 10} distance={8} />
      {mode !== 'card' && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 0]} receiveShadow>
            <circleGeometry args={[4, 64]} />
            <meshStandardMaterial color="#0B0B14" roughness={0.28} metalness={0.55} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
            <torusGeometry args={[0.92, 0.004, 6, 96]} />
            <meshBasicMaterial color="#7DD3FC" toneMapped={false} transparent opacity={0.75} />
          </mesh>
          <ContactShadows position={[0, 0.004, 0]} opacity={0.65} scale={4} blur={2.6} far={1.4} resolution={lowPower ? 256 : 512} color="#000000" />
        </>
      )}
    </>
  );
}

export function BikeScene({
  variant,
  frameColor,
  accentColor,
  mode = 'hero',
  spin = true,
  speed = 0.35,
  showHotspots = false,
  onHotspotClick,
  className = '',
}: BikeSceneProps) {
  const lowPower = useAppStore((s) => s.lowPower);

  return (
    <Canvas
      className={className}
      shadows={!lowPower}
      dpr={[1, lowPower ? 1.25 : 2]}
      camera={{ position: [2.6, 1.35, 2.8], fov: mode === 'card' ? 38 : 34, near: 0.1, far: 100 }}
      gl={{ antialias: !lowPower, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.15;
      }}
    >
      <Suspense fallback={null}>
        <Studio lowPower={lowPower} mode={mode} />
        <Rig mode={mode}>
          <BikeModel
            variant={variant}
            frameColor={frameColor}
            accentColor={accentColor}
            spin={spin}
            speed={speed}
            autoRotate={mode !== 'hero' && !showHotspots}
            showHotspots={showHotspots}
            onHotspotClick={onHotspotClick}
            lowPower={lowPower}
          />
        </Rig>
        {mode === 'viewer' && (
          <OrbitControls
            makeDefault
            enablePan={false}
            minDistance={1.5}
            maxDistance={5}
            minPolarAngle={0.35}
            maxPolarAngle={Math.PI / 2.05}
            target={[0, 0.6, 0]}
            autoRotate={!showHotspots}
            autoRotateSpeed={0.6}
          />
        )}
        {!lowPower && (
          <EffectComposer enableNormalPass={false} multisampling={0}>
            <Bloom intensity={0.85} luminanceThreshold={0.55} luminanceSmoothing={0.3} mipmapBlur />
            <Vignette offset={0.28} darkness={0.62} />
          </EffectComposer>
        )}
      </Suspense>
    </Canvas>
  );
}
