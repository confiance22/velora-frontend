import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import { DRACOLoader, GLTFLoader, type OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';

useGLTF.setDecoderPath('/draco/');

const MODEL = '/models/velora.glb';

class ViewerBoundary extends Component<
  { poster: string; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return <UnavailablePoster poster={this.props.poster} />;
    }
    return this.props.children;
  }
}

function UnavailablePoster({ poster }: { poster: string }) {
  return (
    <div className="viewer-poster-wrap" aria-label="3D viewer unavailable">
      <img className="viewer-poster" src={poster} alt="VELORA bike render" />
      <div className="viewer-unavailable" role="status">
        <span>3D unavailable</span>
      </div>
    </div>
  );
}

function Bike({ color, accent }: { color: string; accent: string }) {
  const { scene } = useGLTF(MODEL, true);
  const clone = useMemo(() => {
    const next = scene.clone(true);
    const tintable = new Set(['MAT_Frame_Paint', 'MAT_Accent']);
    next.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const cloneMaterial = (material: THREE.Material) =>
        tintable.has(material.name) ? material.clone() : material;
      mesh.material = Array.isArray(mesh.material)
        ? mesh.material.map(cloneMaterial)
        : cloneMaterial(mesh.material);
    });
    return next;
  }, [scene]);

  useEffect(() => {
    clone.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach((material) => {
        const standard = material as THREE.MeshStandardMaterial;
        if (material.name === 'MAT_Frame_Paint') standard.color.set(color);
        if (material.name === 'MAT_Accent') standard.color.set(accent);
      });
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    });
  }, [clone, color, accent]);

  return <primitive object={clone} />;
}

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

function preloadModel(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('/draco/');
    loader.setDRACOLoader(draco);
    const onAbort = () => {
      draco.dispose();
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
    loader.load(
      MODEL,
      () => {
        signal.removeEventListener('abort', onAbort);
        draco.dispose();
        resolve();
      },
      undefined,
      (error) => {
        signal.removeEventListener('abort', onAbort);
        draco.dispose();
        reject(error);
      },
    );
  });
}

interface GLBConfiguratorProps {
  color: string;
  accent?: string;
  poster: string;
  onStatus?: (status: 'loading' | 'ready' | 'failed') => void;
}

/**
 * The only live 3D surface on the new site. Every other visual is a baked film
 * frame, poster or still rendered in Blender from the same gated hero bike.
 */
export function GLBConfigurator({ color, accent = '#5CC8FF', poster, onStatus }: GLBConfiguratorProps) {
  const [webgl] = useState(hasWebGL);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const orbitRef = useRef<OrbitControlsImpl | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const [autoRotate, setAutoRotate] = useState(false);

  useEffect(() => {
    onStatus?.(loadState);
  }, [loadState, onStatus]);

  useEffect(() => {
    if (loadState !== 'ready') return;
    const timer = window.setTimeout(() => setAutoRotate(true), 2500);
    return () => window.clearTimeout(timer);
  }, [loadState]);

  useEffect(() => {
    const light = keyLightRef.current;
    if (!light) return;
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.camera.near = 0.5;
    light.shadow.camera.far = 50;
  }, [loadState]);

  useEffect(() => {
    if (!webgl) return;
    const controller = new AbortController();
    setLoadState('loading');
    preloadModel(controller.signal)
      .then(() => {
        if (!controller.signal.aborted) setLoadState('ready');
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.warn('VELORA 3D viewer unavailable, falling back to poster.', error);
        setLoadState('failed');
      });
    return () => controller.abort();
  }, [webgl]);

  if (!webgl || loadState === 'failed') {
    return <UnavailablePoster poster={poster} />;
  }

  if (loadState === 'loading') {
    return <img className="viewer-poster" src={poster} alt="VELORA bike render loading" />;
  }

  return (
    <ViewerBoundary poster={poster}>
      <Canvas
        className="viewer-canvas"
        dpr={[1, 1.5]}
        camera={{ position: [2.35, 1.25, 2.9], fov: 34, near: 0.05, far: 50 }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.1;
          gl.shadowMap.enabled = true;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
        }}
      >
        <ambientLight intensity={1.35} />
        <hemisphereLight args={['#F3F9FF', '#DCEEFF', 1.1]} />
        <directionalLight
          ref={keyLightRef}
          position={[2.5, -2.5, 4]}
          intensity={2.2}
          castShadow
        />
        <directionalLight position={[-2, 2, 2]} intensity={0.8} color="#5CC8FF" />
        <Suspense fallback={null}>
          <Bike color={color} accent={accent} />
        </Suspense>
        <OrbitControls
          ref={orbitRef}
          autoRotate={autoRotate}
          autoRotateSpeed={0.6}
          target={[0.08, 0.5, 0]}
          enablePan={false}
          minDistance={1.5}
          maxDistance={5.5}
          minPolarAngle={0.35}
          maxPolarAngle={Math.PI / 2 - 0.03}
          enableDamping
          dampingFactor={0.08}
        />
      </Canvas>
    </ViewerBoundary>
  );
}
