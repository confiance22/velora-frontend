import { useMemo, useRef, type CSSProperties } from 'react';
import { Html, Sparkles } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Link } from 'react-router-dom';
import * as THREE from 'three';
import { BikeModel } from '../../components/three/BikeModel';
import type { VariantKey } from '../../data/catalog';
import { experienceState } from '../scrollState';

interface Display {
  variant: VariantKey;
  id: number;
  name: string;
  price: number;
  frame: string;
  accent: string;
  angle: number;
}

const DISPLAYS: Display[] = [
  { variant: 'city', id: 1, name: 'Sky Drift', price: 8, frame: '#38BDF8', accent: '#7DD3FC', angle: -Math.PI * 0.72 },
  { variant: 'mountain', id: 3, name: 'Cobalt Ridge', price: 12, frame: '#0284C7', accent: '#F8FAFC', angle: Math.PI * 0.28 },
  { variant: 'electric', id: 5, name: 'Midnight Volt', price: 16, frame: '#1E293B', accent: '#0F172A', angle: Math.PI * 1.28 },
];

/** Chapter 6 — the three-bike turntable. Mounted only while this chapter is active. */
export function Showroom() {
  const lowPower = experienceState.lowPower || experienceState.quality === 'low';
  const turntable = useRef<THREE.Group>(null);
  const centerLight = useRef<THREE.PointLight>(null);
  const bikeGroups = useRef<Array<THREE.Group | null>>([]);
  const pedestalLights = useRef<Array<THREE.PointLight | null>>([]);
  const accentTarget = useMemo(() => new THREE.Color('#38BDF8'), []);

  const pedestals = useMemo(
    () =>
      DISPLAYS.map((display) => {
        const radius = 2.25;
        return {
          x: Math.cos(display.angle) * radius,
          z: Math.sin(display.angle) * radius,
          rotation: -display.angle + Math.PI * 0.5,
        };
      }),
    [],
  );

  useFrame((_, delta) => {
    const s = experienceState;
    const d = Math.min(delta, 0.05);
    const ease = 1 - Math.exp(-d * 3);
    const motion = s.reducedMotion ? 0 : 1;
    accentTarget.set(s.accent);

    if (turntable.current) {
      const localProgress = THREE.MathUtils.clamp((s.progress - 0.68) / 0.14, 0, 1);
      const spin = localProgress * Math.PI * 2;
      const drift = Math.sin(s.progress * 12 + s.dampedVelocity * 0.4) * 0.045 * motion;
      turntable.current.rotation.y = spin + drift;
    }
    if (centerLight.current) {
      centerLight.current.color.lerp(accentTarget, ease);
      centerLight.current.intensity = 1.4 + Math.sin(s.progress * 16 + s.dampedVelocity * 0.5) * 0.2 * motion;
    }

    DISPLAYS.forEach((display, index) => {
      const group = bikeGroups.current[index];
      const light = pedestalLights.current[index];
      const active = s.detailVariant === display.variant || (s.routeMode === 'detail' && s.activeChapter === index);
      const targetScale = active ? 0.52 : 0.42;
      if (group) {
        const next = THREE.MathUtils.damp(group.scale.x, targetScale, 4, d);
        group.scale.setScalar(next);
        group.position.y = 0.46 + Math.sin(s.progress * 34 + index * 1.7 + s.dampedVelocity * 0.6) * 0.035 * motion;
      }
      if (light) light.intensity = THREE.MathUtils.damp(light.intensity, active ? 3.2 : 0.75, 4, d);
    });
  });

  return (
    <group position={[0, -0.1, 0]}>
      <ambientLight intensity={0.34} color="#7E8CC4" />
      <pointLight ref={centerLight} position={[0, 3.6, 0]} intensity={1.4} distance={18} decay={2} color="#38BDF8" />
      <pointLight position={[-4.5, 2.5, 3]} intensity={0.9} color="#0F172A" distance={16} decay={2} />

      {/* Dark reflecting stage */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <circleGeometry args={[8.5, 72]} />
        <meshStandardMaterial color="#080910" roughness={0.24} metalness={0.72} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]}>
        <ringGeometry args={[5.4, 5.5, 96]} />
        <meshBasicMaterial color="#FFFFFF" toneMapped={false} transparent opacity={0.14} side={THREE.DoubleSide} />
      </mesh>

      <group ref={turntable}>
        {/* Circular turntable */}
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <cylinderGeometry args={[3.05, 3.15, 0.18, 72]} />
          <meshPhysicalMaterial color="#11131F" metalness={0.85} roughness={0.22} clearcoat={0.8} clearcoatRoughness={0.1} />
        </mesh>
        <mesh position={[0, 0.16, 0]}>
          <torusGeometry args={[3.02, 0.025, 8, 96]} />
          <meshBasicMaterial color="#38BDF8" toneMapped={false} transparent opacity={0.7} />
        </mesh>
        <mesh position={[0, 0.17, 0]}>
          <torusGeometry args={[1.2, 0.012, 8, 72]} />
          <meshBasicMaterial color="#FFFFFF" toneMapped={false} transparent opacity={0.22} />
        </mesh>

        {DISPLAYS.map((display, index) => {
          const pedestal = pedestals[index];
          const cardStyle: CSSProperties = {
            pointerEvents: 'auto',
            minWidth: 136,
            padding: '10px 14px',
            borderRadius: 14,
            border: `1px solid ${display.accent}66`,
            background: 'linear-gradient(145deg, rgba(16,18,30,0.86), rgba(9,10,18,0.62))',
            backdropFilter: 'blur(10px)',
            boxShadow: `0 8px 32px ${display.accent}22, inset 0 1px 0 rgba(255,255,255,0.12)`,
            color: '#FFFFFF',
            fontFamily: 'inherit',
            textAlign: 'center',
            userSelect: 'none',
          };
          return (
            <group key={display.variant}>
              {/* Pedestal */}
              <group position={[pedestal.x, 0, pedestal.z]}>
                <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
                  <cylinderGeometry args={[0.92, 1.05, 0.34, 32]} />
                  <meshStandardMaterial color="#171A28" metalness={0.7} roughness={0.28} />
                </mesh>
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.5, 0]}>
                  <ringGeometry args={[0.78, 0.86, 48]} />
                  <meshBasicMaterial color={display.accent} toneMapped={false} transparent opacity={0.85} side={THREE.DoubleSide} />
                </mesh>
                <pointLight
                  ref={(node) => {
                    pedestalLights.current[index] = node;
                  }}
                  position={[0, 1.1, 0]}
                  intensity={0.75}
                  color={display.accent}
                  distance={7}
                  decay={2}
                />
              </group>

              {/* Bike, scaled to fit the pedestal */}
              <group
                ref={(node) => {
                  bikeGroups.current[index] = node;
                }}
                position={[pedestal.x, 0.46, pedestal.z]}
                rotation={[0, pedestal.rotation, 0]}
                scale={0.42}
              >
                <BikeModel
                  variant={display.variant}
                  frameColor={display.frame}
                  accentColor={display.accent}
                  spin={!experienceState.reducedMotion}
                  speed={lowPower ? 0.12 : 0.24}
                  lowPower={lowPower}
                />
              </group>

              {/* Floating glass info card */}
              <Html
                position={[pedestal.x, 1.85, pedestal.z]}
                center
                distanceFactor={7}
                pointerEvents="auto"
                zIndexRange={[30, 10]}
              >
                <Link to={`/bikes/${display.id}`} style={cardStyle} className="block">
                  <span className="block font-display text-[10px] uppercase tracking-[0.24em] text-white/45">
                    {display.variant} series
                  </span>
                  <span className="mt-1 block font-display text-sm font-bold uppercase tracking-wide">{display.name}</span>
                  <span className="mt-1 block font-display text-xs font-semibold" style={{ color: display.accent }}>
                    ${display.price}/hr
                  </span>
                </Link>
              </Html>
            </group>
          );
        })}
      </group>

      <Sparkles
        count={lowPower ? 28 : 90}
        scale={[12, 5, 12]}
        size={1.9}
        speed={experienceState.reducedMotion ? 0 : 0.18}
        opacity={0.36}
        color="#D8F4FF"
      />
    </group>
  );
}
