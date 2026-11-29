import * as THREE from 'three';

/**
 * Diagonal two-tone wipe used for horizons and transition planes.
 * Driven by uTime / uColor / uProgress (plus uAccent and uOpacity).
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
  uniform float uProgress;
  uniform float uOpacity;
  uniform vec3 uColor;
  uniform vec3 uAccent;

  void main() {
    float diagonal = vUv.x * 0.35 + vUv.y * 0.65;
    float edge = smoothstep(uProgress - 0.14, uProgress + 0.14, diagonal);
    vec3 col = mix(uColor, uAccent, edge);

    // Bright seam at the wipe boundary.
    float band = exp(-pow((diagonal - uProgress) * 13.0, 2.0));
    col += uAccent * band * 0.55;
    col *= 0.9 + 0.1 * sin(uTime * 1.6 + vUv.x * 7.0);

    float fade = smoothstep(0.0, 0.2, vUv.y) * (1.0 - smoothstep(0.8, 1.0, vUv.y));
    float alpha = (0.2 + band * 0.55) * fade * uOpacity;
    if (alpha < 0.004) discard;

    gl_FragColor = vec4(col, alpha);
  }
`;

export function createColorWipeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#050505') },
      uAccent: { value: new THREE.Color('#0F172A') },
      uProgress: { value: 0.5 },
      uOpacity: { value: 1 },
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
