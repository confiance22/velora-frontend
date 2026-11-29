import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { experienceState } from '../scrollState';
import { createGridFloorMaterial } from '../shaders/gridFloor';
import { createSpeedLinesMaterial } from '../shaders/speedLines';

interface Building {
  x: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  tint: number;
}

interface LightPost {
  x: number;
  z: number;
  height: number;
}

interface Streak {
  x: number;
  y: number;
  z: number;
  width: number;
  length: number;
}

const TRACK_MIN = -140;
const TRACK_MAX = 12;
const TRACK_LENGTH = TRACK_MAX - TRACK_MIN;

function wrapTrack(value: number): number {
  return TRACK_MIN + ((((value - TRACK_MIN) % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH);
}

function makeRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function makeBuildings(count: number): Building[] {
  const random = makeRandom(20260219);
  return Array.from({ length: count }, (_, index) => {
    const side = index % 2 === 0 ? -1 : 1;
    return {
      x: side * (4.6 + random() * 5.2),
      z: TRACK_MIN + random() * TRACK_LENGTH,
      width: 1.3 + random() * 2.4,
      height: 2.4 + random() * 9.5,
      depth: 1.6 + random() * 3.2,
      tint: random(),
    };
  });
}

function makePosts(count: number): LightPost[] {
  const random = makeRandom(9137);
  return Array.from({ length: count }, (_, index) => ({
    x: (index % 2 === 0 ? -1 : 1) * (3.85 + random() * 0.3),
    z: TRACK_MIN + random() * TRACK_LENGTH,
    height: 0.8 + random() * 0.5,
  }));
}

function makeStreaks(count: number): Streak[] {
  const random = makeRandom(45119);
  return Array.from({ length: count }, () => ({
    x: (random() - 0.5) * 11,
    y: 0.4 + random() * 5.2,
    z: TRACK_MIN * 0.7 + random() * (TRACK_MIN * -1 + 10),
    width: 0.018 + random() * 0.045,
    length: 1.1 + random() * 4.2,
  }));
}

/** Chapters 2–4 — a recycled neon corridor with instanced geometry. */
export function TunnelCity() {
  const lowPower = experienceState.lowPower || experienceState.quality === 'low';
  const buildingCount = lowPower ? 20 : 48;
  const postCount = lowPower ? 14 : 32;
  const streakCount = lowPower ? 14 : 40;

  const buildings = useMemo(() => makeBuildings(buildingCount), [buildingCount]);
  const posts = useMemo(() => makePosts(postCount), [postCount]);
  const streaks = useMemo(() => makeStreaks(streakCount), [streakCount]);

  const buildingMesh = useRef<THREE.InstancedMesh>(null);
  const postMesh = useRef<THREE.InstancedMesh>(null);
  const streakMesh = useRef<THREE.InstancedMesh>(null);
  const travel = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const accentTarget = useMemo(() => new THREE.Color('#38BDF8'), []);
  const tintColor = useMemo(() => new THREE.Color(), []);
  const gridMaterial = useMemo(() => createGridFloorMaterial(experienceState.accent), []);
  const streakMaterial = useMemo(() => createSpeedLinesMaterial(), []);
  const railMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#38BDF8'),
        toneMapped: false,
        transparent: true,
        opacity: 0.85,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      gridMaterial.dispose();
      streakMaterial.dispose();
      railMaterial.dispose();
    };
  }, [gridMaterial, streakMaterial, railMaterial]);

  useEffect(() => {
    const mesh = buildingMesh.current;
    if (!mesh) return;
    buildings.forEach((building, index) => {
      tintColor.setHSL(0.52 + building.tint * 0.16, 0.65, 0.28 + building.tint * 0.14);
      mesh.setColorAt(index, tintColor);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [buildings, tintColor]);

  useEffect(() => {
    const mesh = postMesh.current;
    if (!mesh) return;
    posts.forEach((_post, index) => {
      tintColor.setHSL(index % 2 === 0 ? 0.5 : 0.88, 0.9, 0.65);
      mesh.setColorAt(index, tintColor);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [posts, tintColor]);

  useFrame((_, delta) => {
    const s = experienceState;
    const d = Math.min(delta, 0.05);
    const ease = 1 - Math.exp(-d * 3.2);
    const velocity = Math.min(Math.abs(s.velocity) * 8, 28);

    if (!s.reducedMotion) travel.current += d * (2.4 + velocity + s.progress * 3);

    accentTarget.set(s.accent);
    (gridMaterial.uniforms.uColor.value as THREE.Color).lerp(accentTarget, ease);
    gridMaterial.uniforms.uTime.value += d * (s.reducedMotion ? 0 : 1);
    gridMaterial.uniforms.uSpeed.value = s.reducedMotion ? 0 : velocity * 0.16;
    gridMaterial.uniforms.uProgress.value = s.progress;

    (streakMaterial.uniforms.uColor.value as THREE.Color).lerp(accentTarget, ease);
    streakMaterial.uniforms.uTime.value += d * (s.reducedMotion ? 0 : 1);
    streakMaterial.uniforms.uSpeed.value = s.reducedMotion ? 0 : Math.min(velocity * 0.18, 3);
    streakMaterial.uniforms.uProgress.value = s.progress;
    railMaterial.color.lerp(accentTarget, ease);

    if (buildingMesh.current) {
      buildings.forEach((building, index) => {
        const z = wrapTrack(building.z + travel.current);
        dummy.position.set(building.x, building.height * 0.5 - 0.1, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(building.width, building.height, building.depth);
        dummy.updateMatrix();
        buildingMesh.current?.setMatrixAt(index, dummy.matrix);
      });
      buildingMesh.current.instanceMatrix.needsUpdate = true;
    }

    if (postMesh.current) {
      posts.forEach((post, index) => {
        const z = wrapTrack(post.z + travel.current);
        dummy.position.set(post.x, post.height * 1.6, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, post.height, 1);
        dummy.updateMatrix();
        postMesh.current?.setMatrixAt(index, dummy.matrix);
      });
      postMesh.current.instanceMatrix.needsUpdate = true;
    }

    if (streakMesh.current) {
      streakMesh.current.visible = !s.reducedMotion;
      streaks.forEach((streak, index) => {
        const z = wrapTrack(streak.z + travel.current * 2.6);
        dummy.position.set(streak.x, streak.y, z);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.scale.set(streak.width, streak.length, 1);
        dummy.updateMatrix();
        streakMesh.current?.setMatrixAt(index, dummy.matrix);
      });
      streakMesh.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <ambientLight intensity={0.24} color="#5A6FA8" />
      <pointLight position={[0, 4, 6]} intensity={1.6} color="#9FDBFF" distance={30} decay={2} />
      <pointLight position={[0, 2, -18]} intensity={1.1} color="#0F172A" distance={34} decay={2} />

      {/* Scrolling road */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, -64]} material={gridMaterial}>
        <planeGeometry args={[14, TRACK_LENGTH + 20]} />
      </mesh>
      <mesh position={[-4.35, 0.02, -64]} material={railMaterial}>
        <boxGeometry args={[0.045, 0.045, TRACK_LENGTH + 20]} />
      </mesh>
      <mesh position={[4.35, 0.02, -64]} material={railMaterial}>
        <boxGeometry args={[0.045, 0.045, TRACK_LENGTH + 20]} />
      </mesh>

      {/* Recycled buildings */}
      <instancedMesh ref={buildingMesh} args={[undefined, undefined, buildingCount]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.55} metalness={0.7} emissive="#0A1326" emissiveIntensity={0.8} />
      </instancedMesh>

      {/* Recycled light posts */}
      <instancedMesh ref={postMesh} args={[undefined, undefined, postCount]} frustumCulled={false}>
        <cylinderGeometry args={[0.035, 0.045, 1, 6]} />
        <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
      </instancedMesh>

      {/* Speed streaks */}
      <instancedMesh ref={streakMesh} args={[undefined, undefined, streakCount]} frustumCulled={false} material={streakMaterial}>
        <planeGeometry args={[1, 1]} />
      </instancedMesh>
    </group>
  );
}
