import * as THREE from 'three';

/**
 * Additive streak material for instanced planes. Works on both regular and
 * instanced meshes (the instanceMatrix branch is injected by three only when
 * the geometry is drawn through an InstancedMesh).
 *
 * Externally driven uniforms: uTime, uColor, uSpeed, uProgress (uOpacity).
 */
const vertexShader = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uSpeed;

  void main() {
    vUv = uv;
    vec4 local = vec4(position, 1.0);
    // Gentle local shimmer; the streak itself is drawn in the fragment shader.
    local.x += sin(uTime * 2.0 + position.y * 9.0) * 0.012 * uSpeed;

    #ifdef USE_INSTANCING
      local = instanceMatrix * local;
    #endif

    gl_Position = projectionMatrix * modelViewMatrix * local;
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  uniform float uTime;
  uniform float uSpeed;
  uniform float uProgress;
  uniform float uOpacity;
  uniform vec3 uColor;

  void main() {
    // Soft taper at both ends of the streak.
    float lengthFade = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.62, 1.0, vUv.y));
    float core = pow(max(0.0, 1.0 - abs(vUv.x - 0.5) * 2.0), 3.0);

    // A travelling bright head gives the line a sense of speed.
    float travel = fract(vUv.y + uTime * (0.22 + uSpeed * 0.4));
    float head = smoothstep(0.32, 1.0, travel);
    float alpha = core * lengthFade * (0.34 + head * 0.66) * uOpacity;
    if (alpha < 0.01) discard;

    vec3 col = uColor * (1.0 + uSpeed * 0.35 + uProgress * 0.2);
    gl_FragColor = vec4(col, alpha);
  }
`;

export function createSpeedLinesMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#38BDF8') },
      uSpeed: { value: 0 },
      uProgress: { value: 0 },
      uOpacity: { value: 0.9 },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}
