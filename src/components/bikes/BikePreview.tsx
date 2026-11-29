import type { MutableRefObject } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera, View } from '@react-three/drei';
import { BikeModel } from '../three/BikeModel';
import { useAppStore } from '../../store/useAppStore';
import type { VariantKey } from '../../data/catalog';

/**
 * One shared WebGL canvas renders every mini preview via drei's View.
 * Mount <PreviewPort containerRef={...} /> once per page, then place
 * <BikePreview /> inside any sized container.
 */
export function PreviewPort({ containerRef }: { containerRef: MutableRefObject<HTMLElement> }) {
  const lowPower = useAppStore((s) => s.lowPower);
  return (
    <Canvas
      eventSource={containerRef}
      className="pointer-events-none fixed inset-0 !z-0"
      dpr={[1, lowPower ? 1 : 1.5]}
      gl={{ antialias: !lowPower, alpha: true }}
    >
      <View.Port />
    </Canvas>
  );
}

export function BikePreview({
  variant,
  frameColor,
  accentColor,
  spin = true,
}: {
  variant: VariantKey;
  frameColor?: string;
  accentColor?: string;
  spin?: boolean;
}) {
  const lowPower = useAppStore((s) => s.lowPower);
  return (
    <View className="!absolute inset-0">
      <PerspectiveCamera makeDefault position={[2.5, 1.25, 2.6]} fov={40} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[3, 4, 3]} intensity={2.2} />
      <pointLight position={[-2, 2, -2]} color="#0F172A" intensity={12} distance={7} />
      <pointLight position={[2, 1, -2]} color="#38BDF8" intensity={10} distance={7} />
      <BikeModel variant={variant} frameColor={frameColor} accentColor={accentColor} spin={spin} speed={0.25} autoRotate lowPower={lowPower} />
    </View>
  );
}
