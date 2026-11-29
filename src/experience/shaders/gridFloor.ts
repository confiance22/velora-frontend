import * as THREE from 'three';

/**
 * Neon perspective grid for the tunnel road. Uniforms uTime / uColor /
 * uSpeed / uProgress are meant to be driven imperatively each frame.
 */
const vertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  uniform float uTime;
  uniform float uSpeed;
  uniform float uProgress;
  uniform vec3 uColor;

  void main() {
    // uSpeed scrolls the longitudinal lines toward the camera.
    vec2 grid = vec2(vUv.x * 26.0, vUv.y * 72.0 + uTime * (0.3 + uSpeed * 1.4));
    vec2 cell = abs(fract(grid) - 0.5);
    float line = max(smoothstep(0.45, 0.5, cell.x), smoothstep(0.455, 0.5, cell.y));

    // Bright center lane, faded horizon and a slow travelling pulse.
    float center = 1.0 - smoothstep(0.02, 0.5, abs(vUv.x - 0.5));
    float depthFade = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
    float pulse = 0.62 + 0.38 * sin(uTime * 1.4 + vUv.y * 13.0 - uProgress * 6.0);

    float alpha = line * (0.16 + center * 0.6) * depthFade * pulse;
    if (alpha < 0.004) discard;

    vec3 col = uColor * (0.55 + center * 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

export function createGridFloorMaterial(accent = '#38BDF8'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(accent) },
      uSpeed: { value: 0 },
      uProgress: { value: 0 },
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
