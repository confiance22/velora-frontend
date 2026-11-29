import * as THREE from 'three';

/**
 * View-dependent rim glow for crystals and portal cores. `uScroll` is a
 * signed scroll signal, so the pulse reverses with the user's scroll.
 */
const vertexShader = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vec3 objectNormal = normal;
    vec4 local = vec4(position, 1.0);

    #ifdef USE_INSTANCING
      local = instanceMatrix * local;
      objectNormal = mat3(instanceMatrix) * objectNormal;
    #endif

    vec4 viewPosition = modelViewMatrix * local;
    vNormalView = normalize(normalMatrix * objectNormal);
    vViewDir = normalize(-viewPosition.xyz);
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;

  varying vec3 vNormalView;
  varying vec3 vViewDir;
  uniform float uScroll;
  uniform float uProgress;
  uniform float uOpacity;
  uniform vec3 uColor;

  void main() {
    float facing = clamp(dot(normalize(vNormalView), normalize(vViewDir)), 0.0, 1.0);
    float fresnel = pow(1.0 - facing, 2.3);
    float pulse = 0.86 + 0.14 * sin(uScroll * 2.1 + uProgress * 6.2831);

    vec3 col = uColor * (0.3 + fresnel * 1.9) * pulse;
    float alpha = fresnel * uOpacity;
    if (alpha < 0.004) discard;

    gl_FragColor = vec4(col, alpha);
  }
`;

export function createFresnelGlowMaterial(color = '#38BDF8'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uScroll: { value: 0 },
      uColor: { value: new THREE.Color(color) },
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
