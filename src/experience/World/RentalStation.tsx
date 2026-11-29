import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BikeModel } from '../../components/three/BikeModel';
import { experienceState } from '../scrollState';

interface Panel {
  step: string;
  title: string;
  body: string;
  color: string;
  position: [number, number, number];
  tilt: number;
}

const PANELS: Panel[] = [
  {
    step: '01',
    title: 'Choose',
    body: 'Pick a ride that fits the plan.',
    color: '#38BDF8',
    position: [-2.75, 1.55, 1.1],
    tilt: 0.24,
  },
  {
    step: '02',
    title: 'Book',
    body: 'Reserve in seconds, no queues.',
    color: '#7DD3FC',
    position: [0, 2.15, -0.7],
    tilt: 0,
  },
  {
    step: '03',
    title: 'Ride',
    body: 'Unlock and own the streets.',
    color: '#0F172A',
    position: [2.75, 1.5, 1.0],
    tilt: -0.24,
  },
];

/** Chapter 7 — three glass steps and a bike riding the booking path. */
export function RentalStation() {
  const lowPower = experienceState.lowPower || experienceState.quality === 'low';
  const panelGroups = useRef<Array<THREE.Group | null>>([]);
  const bike = useRef<THREE.Group>(null);
  const accentTarget = useMemo(() => new THREE.Color('#38BDF8'), []);

  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-5.2, 0.08, 0.6),
          new THREE.Vector3(-2.6, 0.08, -0.65),
          new THREE.Vector3(0, 0.08, 0.35),
          new THREE.Vector3(2.8, 0.08, -0.6),
          new THREE.Vector3(5.2, 0.08, 0.55),
        ],
        false,
        'catmullrom',
        0.35,
      ),
    [],
  );
  const pathGeometry = useMemo(() => new THREE.TubeGeometry(curve, 96, 0.022, 8, false), [curve]);
  const glowGeometry = useMemo(() => new THREE.TubeGeometry(curve, 96, 0.09, 8, false), [curve]);
  const pathMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#38BDF8'),
        toneMapped: false,
        transparent: true,
        opacity: 0.95,
      }),
    [],
  );
  const glowMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#38BDF8'),
        toneMapped: false,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      pathGeometry.dispose();
      glowGeometry.dispose();
      pathMaterial.dispose();
      glowMaterial.dispose();
    };
  }, [pathGeometry, glowGeometry, pathMaterial, glowMaterial]);

  useFrame((_, delta) => {
    const s = experienceState;
    const d = Math.min(delta, 0.05);
    const ease = 1 - Math.exp(-d * 3);
    const motion = s.reducedMotion ? 0 : 1;
    accentTarget.set(s.accent);
    pathMaterial.color.lerp(accentTarget, ease);
    glowMaterial.color.lerp(accentTarget, ease);
    const speedGlow = Math.min(Math.abs(s.dampedVelocity) / 2.5, 1);
    pathMaterial.opacity = 0.72 + speedGlow * 0.24;
    glowMaterial.opacity = 0.13 + speedGlow * 0.1;

    PANELS.forEach((panel, index) => {
      const group = panelGroups.current[index];
      if (!group) return;
      const wave = Math.sin(s.progress * 24 + index * 1.4 - s.dampedVelocity * 0.5) * 0.07 * motion;
      group.position.y = panel.position[1] + wave;
      group.rotation.y = panel.tilt + Math.sin(s.progress * 12 + index) * 0.025 * motion;
    });

    if (bike.current) {
      const t = THREE.MathUtils.clamp((s.progress - 0.82) / 0.1, 0, 1);
      const point = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      bike.current.position.set(point.x, point.y + 0.26, point.z);
      bike.current.rotation.y = Math.atan2(-tangent.z, tangent.x);
      bike.current.rotation.z = Math.sin(s.progress * 32 + t * 6 + s.dampedVelocity * 0.8) * 0.02 * motion;
    }
  });

  return (
    <group position={[0, -0.1, 0]}>
      <ambientLight intensity={0.32} color="#7C8AC0" />
      <pointLight position={[0, 4, 2]} intensity={1.7} color="#38BDF8" distance={22} decay={2} />
      <pointLight position={[-4, 2, -3]} intensity={0.8} color="#0F172A" distance={18} decay={2} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]} receiveShadow>
        <circleGeometry args={[8, 64]} />
        <meshStandardMaterial color="#080911" roughness={0.32} metalness={0.6} />
      </mesh>

      {/* Glowing route */}
      <mesh geometry={glowGeometry} material={glowMaterial} />
      <mesh geometry={pathGeometry} material={pathMaterial} />

      {/* The rider */}
      <group ref={bike} scale={0.16}>
        <BikeModel
          variant="city"
          frameColor="#38BDF8"
          accentColor="#7DD3FC"
          spin={!experienceState.reducedMotion}
          speed={lowPower ? 0.18 : 0.36}
          lowPower={lowPower}
        />
      </group>

      {/* Step cards */}
      {PANELS.map((panel, index) => {
        const style: CSSProperties = {
          pointerEvents: 'none',
          width: 176,
          padding: '16px 18px',
          borderRadius: 18,
          border: `1px solid ${panel.color}66`,
          background: 'linear-gradient(150deg, rgba(18,20,34,0.82), rgba(8,9,16,0.5))',
          backdropFilter: 'blur(12px)',
          boxShadow: `0 16px 46px ${panel.color}1F, inset 0 1px 0 rgba(255,255,255,0.12)`,
          color: '#FFFFFF',
          fontFamily: 'inherit',
          userSelect: 'none',
          textAlign: 'left',
        };
        return (
          <group
            key={panel.step}
            ref={(node) => {
              panelGroups.current[index] = node;
            }}
            position={panel.position}
            rotation={[0, panel.tilt, 0]}
          >
            <Html center distanceFactor={6} pointerEvents="none" zIndexRange={[25, 5]}>
              <div style={style}>
                <div className="font-display text-[10px] font-bold uppercase tracking-[0.3em]" style={{ color: panel.color }}>
                  {panel.step}
                </div>
                <div className="mt-2 font-display text-xl font-bold uppercase tracking-wide">{panel.title}</div>
                <div className="mt-1 text-[11px] leading-snug text-white/50">{panel.body}</div>
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}
