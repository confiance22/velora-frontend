import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { experienceState } from './scrollState';
import { RIDE_TUNING, rideBlend, sampleExperience } from './timeline';

interface DetailView {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
}

const Y_AXIS = new THREE.Vector3(0, 1, 0);

const detailViews: DetailView[] = [
  { position: new THREE.Vector3(3.05, 1.8, 4.4), target: new THREE.Vector3(0, 0.55, 0), fov: 42 },
  { position: new THREE.Vector3(0.92, 0.5, 1.22), target: new THREE.Vector3(0.54, 0.36, 0), fov: 30 },
  { position: new THREE.Vector3(-0.86, 1.56, 1.92), target: new THREE.Vector3(-0.17, 0.92, 0), fov: 34 },
  { position: new THREE.Vector3(0.6, 0.62, 1.38), target: new THREE.Vector3(0, 0.32, 0), fov: 32 },
  { position: new THREE.Vector3(-0.72, 1.48, 1.62), target: new THREE.Vector3(0.17, 0.85, 0), fov: 34 },
  { position: new THREE.Vector3(0.65, 0.96, 1.72), target: new THREE.Vector3(0.15, 0.5, 0), fov: 34 },
];

/** One camera authority: scroll choreography, route mode and pointer parallax. */
export function CameraRig() {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const desiredPosition = useMemo(() => new THREE.Vector3(3.25, 1.85, 5.4), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(0, 0.58, 0), []);
  const currentTarget = useMemo(() => new THREE.Vector3(0, 0.58, 0), []);
  const orbitOffset = useMemo(() => new THREE.Vector3(), []);
  const temp = useMemo(() => new THREE.Vector3(), []);
  const desiredFov = useMemo(() => ({ value: 42 }), []);

  useFrame((state, delta) => {
    const d = Math.min(delta, 0.05);
    const mode = experienceState.routeMode;
    const reduced = experienceState.reducedMotion;

    if (mode === 'home') {
      const sample = sampleExperience(experienceState.progress);
      desiredPosition.copy(sample.camera.position);
      desiredTarget.copy(sample.camera.target);

      orbitOffset.copy(desiredPosition).sub(desiredTarget).applyAxisAngle(Y_AXIS, sample.camera.orbit);
      desiredPosition.copy(desiredTarget).add(orbitOffset);
      desiredFov.value = sample.camera.fov;

      const ride = rideBlend(experienceState.progress);
      if (ride > 0.001) {
        const s = experienceState;
        // Every ride offset is a function of signed world distance or damped
        // scroll velocity, so reversing the scroll retraces the exact frame.
        desiredPosition.x += Math.sin(s.worldDistance * RIDE_TUNING.lateralRate) * RIDE_TUNING.lateralDrift * ride;
        desiredPosition.y += Math.sin(s.worldDistance * 1.1) * 0.018 * ride;
        const kick = Math.min(1, Math.abs(s.dampedVelocity) / 1.8);
        desiredFov.value = THREE.MathUtils.lerp(desiredFov.value, RIDE_TUNING.fovMin, ride);
        desiredFov.value = THREE.MathUtils.lerp(desiredFov.value, RIDE_TUNING.fovMax, ride * kick);
        desiredPosition.z -= ride * Math.max(0, s.worldSpeed - RIDE_TUNING.cruiseSpeed) * 0.035;
        if (!reduced) {
          const shake = ride * kick * 0.035;
          desiredPosition.x += Math.sin(s.worldDistance * 3.1) * shake;
          desiredPosition.y += Math.cos(s.worldDistance * 3.7) * shake * 0.6;
        }
      }

      if (!reduced) {
        const parallax = 1 - ride * 0.7;
        desiredPosition.x += experienceState.pointerX * 0.2 * parallax;
        desiredPosition.y += experienceState.pointerY * 0.11 * parallax;
        desiredTarget.x += experienceState.pointerX * 0.07 * parallax;
      }
    } else if (mode === 'fleet') {
      const t = state.clock.elapsedTime * (reduced ? 0 : 0.12);
      desiredPosition.set(Math.sin(t) * 1.8, 2.55 + Math.sin(t * 0.7) * 0.16, 7.4);
      desiredTarget.set(0, 0.62, 0);
      desiredFov.value = 46;
    } else if (mode === 'detail') {
      const p = Math.max(0, Math.min(1, experienceState.progress));
      const scaled = p * (detailViews.length - 1);
      const index = Math.min(detailViews.length - 2, Math.floor(scaled));
      const t = THREE.MathUtils.smoothstep(scaled - index, 0, 1);
      const from = detailViews[index];
      const to = detailViews[index + 1];
      desiredPosition.copy(from.position).lerp(to.position, t);
      desiredTarget.copy(from.target).lerp(to.target, t);
      desiredFov.value = THREE.MathUtils.lerp(from.fov, to.fov, t);
      if (!reduced) {
        desiredPosition.x += experienceState.pointerX * 0.08;
        desiredPosition.y += experienceState.pointerY * 0.05;
      }
    } else {
      const t = state.clock.elapsedTime * (reduced ? 0 : 0.08);
      desiredPosition.set(Math.sin(t) * 1.6 + 3.1, 2.0, 6.3);
      desiredTarget.set(0, 0.6, 0);
      desiredFov.value = 44;
    }

    temp.set(
      THREE.MathUtils.damp(camera.position.x, desiredPosition.x, 4.5, d),
      THREE.MathUtils.damp(camera.position.y, desiredPosition.y, 4.5, d),
      THREE.MathUtils.damp(camera.position.z, desiredPosition.z, 4.5, d),
    );
    camera.position.copy(temp);
    currentTarget.lerp(desiredTarget, 1 - Math.exp(-d * 4.8));
    camera.lookAt(currentTarget);

    const nextFov = THREE.MathUtils.damp(camera.fov, desiredFov.value, 4.2, d);
    if (Math.abs(nextFov - camera.fov) > 0.001) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
