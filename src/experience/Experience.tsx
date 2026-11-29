import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor, Sparkles } from '@react-three/drei';
import { Bloom, ChromaticAberration, DepthOfField, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { CameraRig } from './CameraRig';
import { BikeRig } from './BikeRig';
import { Studio } from './World/Studio';
import { TunnelCity } from './World/TunnelCity';
import { Showroom } from './World/Showroom';
import { RentalStation } from './World/RentalStation';
import { Portal } from './World/Portal';
import { Particles } from './World/Particles';
import { FpsOverlay } from './ui/FpsOverlay';
import { StaticFallback } from './ui/StaticFallback';
import { experienceState, type RouteMode } from './scrollState';
import { RIDE_TUNING, rideBlend, sampleExperience } from './timeline';
import { useExperienceStore } from './store';
import { useAppStore } from '../store/useAppStore';

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

function Atmosphere({ light }: { light: boolean }) {
  const fogRef = useRef<THREE.FogExp2>(null);
  const background = useMemo(() => new THREE.Color(), []);
  const target = useMemo(() => new THREE.Color(), []);
  const lightBase = useMemo(() => new THREE.Color('#F4FAFF'), []);
  const darkBase = useMemo(() => new THREE.Color('#05070C'), []);
  const { scene } = useThree();
  const initialFog = light ? '#DDEEFF' : '#05070C';
  const initialDensity = light ? 0.016 : 0.032;

  useEffect(() => {
    background.set(light ? '#F4FAFF' : '#05070C');
    scene.background = background;
    scene.fog = new THREE.FogExp2(initialFog, initialDensity);
  }, [background, initialDensity, initialFog, light, scene]);

  useFrame((_, delta) => {
    const d = Math.min(delta, 0.05);
    const sample = sampleExperience(experienceState.progress);
    const density = light ? sample.environment.fogDensity * 0.55 : sample.environment.fogDensity;

    target.set(sample.environment.fogColor);
    target.lerp(light ? lightBase : darkBase, light ? 0.9 : 0.72);
    if (fogRef.current) {
      fogRef.current.color.lerp(target, 1 - Math.exp(-d * 3));
      fogRef.current.density = THREE.MathUtils.damp(fogRef.current.density, density, 3, d);
    }
    background.lerp(target, 1 - Math.exp(-d * 2.4));
  });

  return <fogExp2 ref={fogRef} attach="fog" args={[initialFog, initialDensity]} />;
}

function StudioLights({ light }: { light: boolean }) {
  const rim = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => new THREE.Color(), []);
  const lightAccent = useMemo(() => new THREE.Color('#0284C7'), []);
  const darkAccent = useMemo(() => new THREE.Color('#7DD3FC'), []);

  useFrame((_, delta) => {
    if (!rim.current) return;
    const sample = sampleExperience(experienceState.progress);
    target.set(sample.environment.lightColor).lerp(light ? lightAccent : darkAccent, 0.78);
    rim.current.color.lerp(target, 1 - Math.exp(-Math.min(delta, 0.05) * 3));
    const baseIntensity = 28 + sample.environment.bgGlow * 22;
    rim.current.intensity = THREE.MathUtils.damp(rim.current.intensity, baseIntensity * (light ? 0.32 : 1), 3, Math.min(delta, 0.05));
  });

  return (
    <>
      <ambientLight intensity={light ? 0.85 : 0.35} color={light ? '#FFFFFF' : '#BFD8EA'} />
      <directionalLight position={[4, 6, 3]} intensity={light ? 1.35 : 2.1} color="#FFFFFF" castShadow />
      <spotLight ref={rim} position={[-4, 3.5, -3]} angle={0.7} penumbra={0.95} intensity={light ? 12 : 34} color={light ? '#0284C7' : '#7DD3FC'} />
      <pointLight position={[0, 0.8, 3]} intensity={light ? 5 : 18} distance={9} color={light ? '#38BDF8' : '#BAE6FD'} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={4} color="#FFFFFF" scale={[8, 4, 1]} position={[0, 5, -4]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={3} color="#BAE6FD" scale={[3, 7, 1]} position={[-5, 2, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={3} color="#0284C7" scale={[3, 7, 1]} position={[5, 2, 1]} target={[0, 0, 0]} />
        <Lightformer form="ring" intensity={5} color="#FFFFFF" scale={4} position={[0, 3, 5]} target={[0, 0, 0]} />
      </Environment>
    </>
  );
}

function Effects({ lowPower, light }: { lowPower: boolean; light: boolean }) {
  const bloom = useRef<any>(null);
  const chromatic = useRef<any>(null);
  const noise = useRef<any>(null);
  const vignette = useRef<any>(null);
  const offset = useMemo(() => new THREE.Vector2(0.0002, 0.0002), []);
  const perf = useExperienceStore((state) => state.perf);
  const activeChapter = useExperienceStore((state) => state.activeChapter);
  const dofEnabled = activeChapter === 2 && !lowPower && perf !== 'low' && !experienceState.reducedMotion;

  useFrame(() => {
    const sample = sampleExperience(experienceState.progress);
    const qualityScale = perf === 'low' ? 0.58 : perf === 'medium' ? 0.82 : 1;
    const speed = Math.min(1, Math.abs(experienceState.dampedVelocity) / 2.2);
    const rideKick =
      rideBlend(experienceState.progress) *
      Math.min(1, Math.abs(experienceState.worldSpeed - RIDE_TUNING.cruiseSpeed) / 12);
    const themeScale = light ? 0.4 : 1;
    if (bloom.current) bloom.current.intensity = (sample.effects.bloom + rideKick * 0.22) * qualityScale * themeScale;
    if (chromatic.current?.offset) {
      const amount = experienceState.reducedMotion
        ? 0
        : (sample.effects.chromatic + speed * 0.0012 + rideKick * 0.0004) * themeScale;
      chromatic.current.offset.set(amount, amount * 0.55);
    }
    if (noise.current) noise.current.opacity = (0.028 + speed * 0.018 + rideKick * 0.01) * (light ? 0.3 : 1);
    if (vignette.current) vignette.current.darkness = (0.7 + speed * 0.12 + rideKick * 0.06) * (light ? 0.2 : 1);
  });

  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom ref={bloom} mipmapBlur intensity={0.75} luminanceThreshold={0.42} luminanceSmoothing={0.22} />
      <ChromaticAberration ref={chromatic} offset={offset} radialModulation modulationOffset={0.16} />
      {dofEnabled ? <DepthOfFieldLayer /> : <></>}
      <Noise ref={noise} premultiply opacity={0.03} />
      <Vignette ref={vignette} eskil={false} offset={0.24} darkness={0.72} />
    </EffectComposer>
  );
}

function Exposure({ light }: { light: boolean }) {
  const { gl } = useThree();

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = light ? 0.94 : 1.05;
  }, [gl, light]);

  return null;
}

function DepthOfFieldLayer() {
  const ref = useRef<any>(null);
  useFrame(() => {
    if (!ref.current) return;
    const sample = sampleExperience(experienceState.progress);
    ref.current.bokehScale = 2.2 + sample.effects.dof * 3.5;
    ref.current.cocMaterial.uniforms.focusDistance.value = 0.012;
  });
  return <DepthOfField ref={ref} focusDistance={0.012} focalLength={0.045} bokehScale={3.2} height={480} />;
}

interface ExperienceProps {
  mode: RouteMode;
}

/** The single persistent canvas. It never unmounts while WebGL is available. */
export default function Experience({ mode }: ExperienceProps) {
  const perf = useExperienceStore((state) => state.perf);
  const setPerf = useExperienceStore((state) => state.setPerf);
  const activeChapter = useExperienceStore((state) => state.activeChapter);
  const theme = useAppStore((state) => state.theme);
  const light = theme === 'light';
  const webgl = useMemo(supportsWebGL, []);
  const lowPower = perf === 'low' || (typeof window !== 'undefined' && window.innerWidth < 768);

  useEffect(() => {
    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    experienceState.reducedMotion = reduceQuery.matches;
    experienceState.lowPower = window.innerWidth < 768;
    const onReduceChange = () => {
      experienceState.reducedMotion = reduceQuery.matches;
    };
    const onPointerMove = (event: PointerEvent) => {
      experienceState.pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      experienceState.pointerY = -((event.clientY / window.innerHeight) * 2 - 1);
    };
    const onResize = () => {
      experienceState.lowPower = window.innerWidth < 768;
      experienceState.scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
    };
    onResize();
    reduceQuery.addEventListener('change', onReduceChange);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      reduceQuery.removeEventListener('change', onReduceChange);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  if (!webgl) return <StaticFallback />;

  const isHome = mode === 'home';
  const inStudio = isHome ? activeChapter <= 3 : mode === 'detail' || mode === 'passive';
  const inCity = isHome && activeChapter === 4;
  const inShowroom = isHome ? activeChapter === 5 : mode === 'fleet';
  const inStation = isHome && activeChapter === 6;
  const inPortal = isHome && activeChapter === 7;

  return (
    <>
      <Canvas
        className="!fixed !inset-0 !z-0"
        dpr={[1, lowPower ? 1.25 : 1.75]}
        shadows={!lowPower}
        gl={{ antialias: !lowPower, alpha: false, powerPreference: 'high-performance', stencil: false }}
        camera={{ position: [3.25, 1.85, 5.4], fov: 42, near: 0.05, far: 160 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
      >
        <Exposure light={light} />
        <PerformanceMonitor
          flipflops={3}
          onDecline={() => {
            experienceState.quality = 'low';
            setPerf('low');
          }}
          onIncline={() => {
            experienceState.quality = 'high';
            setPerf('high');
          }}
        />
        <Suspense fallback={null}>
          <Atmosphere light={light} />
          <StudioLights light={light} />
          <CameraRig />
          <BikeRig mode={mode} />
          {inStudio && <Studio />}
          {inCity && <TunnelCity />}
          {inShowroom && <Showroom />}
          {inStation && <RentalStation />}
          {inPortal && <Portal />}
          {!lowPower && <Particles />}
          {!lowPower && <Sparkles count={38} scale={[7, 4, 7]} size={1.4} speed={0.24} opacity={light ? 0.18 : 0.35} color={light ? '#0284C7' : '#7DD3FC'} />}
          <Effects lowPower={lowPower} light={light} />
        </Suspense>
      </Canvas>
      <FpsOverlay />
    </>
  );
}
