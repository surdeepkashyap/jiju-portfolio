import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface CosmosCanvasProps {
  motionEnabled: boolean;
}

// Stars support individual birth thresholds (aBirth) so they ignite one-by-one during Stage IV!
const STAR_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aBirth;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uStarFormation;
  uniform float uPixelRatio;
  uniform float uScale;
  varying vec3 vColor;
  varying float vTwinkle;
  varying float vBorn;

  void main() {
    float born = smoothstep(aBirth - 0.14, aBirth + 0.08, uStarFormation);
    vBorn = born;
    vColor = aColor;
    float twinkle = 0.72 + 0.28 * sin(uTime * (0.9 + mod(aPhase, 1.9)) + aPhase * 6.2831);
    vTwinkle = twinkle;
    // Brief bright blue-white ignition flare right when a star is born
    float flare = exp(-pow((uStarFormation - aBirth) / 0.06, 2.0)) * 0.75;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(
      aSize * uPixelRatio * (uScale / max(-mvPosition.z, 2.5)) * (0.85 + 0.22 * twinkle + flare) * max(born, 0.01),
      0.0,
      9.5
    );
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vTwinkle;
  varying float vBorn;

  void main() {
    if (vBorn < 0.01) discard;
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.0, d);
    float glow = pow(core, 2.3);
    float pinpoint = smoothstep(0.16, 0.0, d) * 0.8;
    float alpha = clamp((glow * 0.85 + pinpoint) * vTwinkle * vBorn * uOpacity, 0.0, 1.0);
    gl_FragColor = vec4(vColor, alpha);
  }
`;

// Big Bang detonation shader: sharp singularity spark + 3 expanding crisp shockwave fronts + radial rays
const BIG_BANG_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BIG_BANG_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform float uOpacity;
  uniform vec3 uColorCore;
  uniform vec3 uColorMid;
  uniform vec3 uColorOuter;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p *= 2.08;
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float angle = atan(p.y, p.x);

    // Animated repeating explosion phase so the Boom feels alive even before scrolling!
    float cycle = fract(uTime * 0.14);
    float scrollBoost = smoothstep(0.0, 0.25, uScroll);

    // 3 sharp concentric shockwave rings expanding smoothly outward
    float r1 = 0.14 + fract(cycle) * 0.68 + scrollBoost * 0.18;
    float r2 = 0.08 + fract(cycle + 0.34) * 0.72 + scrollBoost * 0.24;
    float r3 = 0.05 + fract(cycle + 0.67) * 0.76 + scrollBoost * 0.3;

    float ring1 = exp(-pow((r - r1) / 0.018, 2.0)) * (1.0 - smoothstep(0.45, 0.88, r1));
    float ring2 = exp(-pow((r - r2) / 0.028, 2.0)) * (1.0 - smoothstep(0.45, 0.90, r2)) * 0.75;
    float ring3 = exp(-pow((r - r3) / 0.042, 2.0)) * (1.0 - smoothstep(0.42, 0.92, r3)) * 0.52;

    // Dramatic starburst shock rays (tight, fiery, directional — NOT a fuzzy blob)
    float n = fbm(vec2(angle * 3.8 + uTime * 0.05, r * 4.5 - uTime * 0.32));
    float spokes = pow(0.5 + 0.5 * sin(angle * 16.0 + n * 4.2), 4.0);
    float microSpokes = pow(0.5 + 0.5 * sin(angle * 32.0 - n * 3.5 + uTime * 0.25), 5.0);
    float rays = (spokes * 0.62 + microSpokes * 0.38) * smoothstep(0.02, 0.14, r) * exp(-r * 2.15);

    // Jewel-like compact singularity core with subtle pulsing breath
    float pulse = 0.92 + 0.12 * sin(uTime * 2.4);
    float core = exp(-r * r * mix(38.0, 9.0, scrollBoost)) * pulse;
    float innerHalo = exp(-r * r * 6.5) * 0.42;

    // Plasma nebula swirl behind shockwaves (intensifies during Stage II Inflation/Plasma)
    float plasma = fbm(vec2(p * 3.2 + vec2(uTime * 0.08, -uTime * 0.06))) * exp(-r * 1.9) * (0.35 + scrollBoost * 0.65);

    float outerFade = pow(1.0 - smoothstep(0.55, 0.98, r), 1.9);

    vec3 shockCyan = vec3(0.48, 0.78, 1.0);
    vec3 col = mix(uColorOuter, uColorMid, clamp(innerHalo * 1.2 + rays * 1.3 + plasma, 0.0, 1.0));
    col = mix(col, shockCyan, clamp(ring2 * 0.65 + ring3 * 0.85, 0.0, 0.85));
    col = mix(col, uColorCore, clamp(core * 1.35 + ring1 * 0.85, 0.0, 1.0));

    float alpha = (core * 0.95 + innerHalo * 0.45 + rays * 0.75 + ring1 * 0.72 + ring2 * 0.55 + ring3 * 0.38 + plasma * 0.4) * outerFade * uOpacity;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
  }
`;

// Expanding primordial Big Bang shrapnel particles (blast outward rapidly from singularity!)
const BANG_PARTICLE_VERT = /* glsl */ `
  attribute vec3 aDir;
  attribute float aSpeed;
  attribute float aSeed;
  uniform float uTime;
  uniform float uExpansion;
  uniform float uPixelRatio;
  uniform vec3 uColorHot;
  uniform vec3 uColorCool;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float waveCycle = fract(uTime * 0.16 + aSeed);
    // At Stage I, particles continuously blast radially out from the singularity!
    // As scroll increases (Inflation), the whole shell rockets across the viewport.
    float radius = mix(0.25 + waveCycle * 8.2 * aSpeed, 2.2 + aSpeed * uExpansion * 19.5, clamp(uExpansion * 1.4, 0.0, 1.0));
    float swirl = uExpansion * 0.5 * (aSeed - 0.5);
    float cs = cos(swirl);
    float sn = sin(swirl);
    vec3 dir = normalize(aDir);
    vec3 pos = vec3(
      dir.x * cs - dir.z * sn,
      dir.y + 0.06 * sin(uTime * 0.9 + aSeed * 18.0),
      dir.x * sn + dir.z * cs
    ) * radius;

    vColor = mix(uColorHot, uColorCool, clamp(waveCycle * 0.7 + aSeed * 0.3 + uExpansion * 0.35, 0.0, 1.0));
    float edgeFade = (1.0 - smoothstep(0.65, 1.0, waveCycle)) * (1.0 - smoothstep(0.85, 1.0, uExpansion) * 0.8);
    vAlpha = mix(edgeFade, 0.75, clamp(uExpansion * 1.5, 0.0, 1.0));
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = clamp((0.8 + aSeed * 1.65) * uPixelRatio * (175.0 / max(-mvPos.z, 3.0)), 1.0, 6.5);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BANG_PARTICLE_FRAG = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float glow = pow(smoothstep(0.5, 0.0, d), 2.1);
    gl_FragColor = vec4(vColor, clamp(glow * vAlpha * uOpacity, 0.0, 0.95));
  }
`;

// Cosmic Microwave Background (CMB) spherical temperature-fluctuation shader (Stage III)
const CMB_VERT = /* glsl */ `
  varying vec3 vNormalPos;
  void main() {
    vNormalPos = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CMB_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying vec3 vNormalPos;

  float hash3(vec3 p) {
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
  }
  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash3(i + vec3(0,0,0));
    float n100 = hash3(i + vec3(1,0,0));
    float n010 = hash3(i + vec3(0,1,0));
    float n110 = hash3(i + vec3(1,1,0));
    float n001 = hash3(i + vec3(0,0,1));
    float n101 = hash3(i + vec3(1,0,1));
    float n011 = hash3(i + vec3(0,1,1));
    float n111 = hash3(i + vec3(1,1,1));
    return mix(
      mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
      mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
      f.z
    );
  }
  float fbm3(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise3(p);
      p *= 2.15;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float t = fbm3(vNormalPos * 4.8 + vec3(uTime * 0.012, -uTime * 0.008, 0.0));
    vec3 cold = vec3(0.08, 0.25, 0.58);
    vec3 mid = vec3(0.18, 0.58, 0.78);
    vec3 hot = vec3(0.95, 0.74, 0.38);
    vec3 col = t < 0.5 ? mix(cold, mid, t * 2.0) : mix(mid, hot, (t - 0.5) * 2.0);
    gl_FragColor = vec4(col, clamp(uOpacity * (0.55 + 0.45 * abs(t - 0.5) * 2.0), 0.0, 0.42));
  }
`;

const GALAXY_CORE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GALAXY_CORE_FRAG = /* glsl */ `
  uniform float uOpacity;
  uniform float uTime;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p *= 2.05;
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float angle = atan(p.y, p.x);

    float spiral = sin(angle * 2.0 - log(max(r, 0.04)) * 4.8 + uTime * 0.08);
    float spiralMask = smoothstep(-0.3, 0.9, spiral);
    float n = fbm(vec2(r * 3.8, sin(angle * 2.0) * 1.4 + cos(angle * 2.0) * 1.4));

    float bulge = exp(-r * r * 14.0);
    float innerHalo = exp(-r * r * 4.2) * 0.55;
    float armGlow = spiralMask * smoothstep(0.06, 0.25, r) * pow(1.0 - smoothstep(0.18, 0.96, r), 1.9) * (0.35 + n * 0.65);

    vec3 coreCol = vec3(1.0, 0.93, 0.78);
    vec3 warmMid = vec3(0.96, 0.71, 0.38);
    vec3 armBlue = vec3(0.32, 0.62, 0.98);
    vec3 h2Rose = vec3(0.76, 0.42, 0.74);

    vec3 col = mix(armBlue, h2Rose, smoothstep(0.55, 0.88, n) * 0.38);
    col = mix(col, warmMid, clamp(innerHalo * 1.15 + smoothstep(0.52, 0.08, r) * 0.75, 0.0, 1.0));
    col = mix(col, coreCol, clamp(bulge * 1.25, 0.0, 1.0));

    float alpha = (bulge * 0.72 + innerHalo * 0.38 + armGlow * 0.38) * (1.0 - smoothstep(0.72, 1.0, r));
    gl_FragColor = vec4(col, clamp(alpha * uOpacity, 0.0, 0.88));
  }
`;

// Living Animated 3D Sun / Star Photosphere Shader (Stage VII: Suns & Worlds)
const SUN_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPos;
  varying vec3 vViewPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPos = position;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SUN_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vPos;
  varying vec3 vViewPos;

  float hash3(vec3 p) {
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
  }
  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash3(i + vec3(0,0,0));
    float n100 = hash3(i + vec3(1,0,0));
    float n010 = hash3(i + vec3(0,1,0));
    float n110 = hash3(i + vec3(1,1,0));
    float n001 = hash3(i + vec3(0,0,1));
    float n101 = hash3(i + vec3(1,0,1));
    float n011 = hash3(i + vec3(0,1,1));
    float n111 = hash3(i + vec3(1,1,1));
    return mix(
      mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
      mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
      f.z
    );
  }
  float fbm3(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise3(p);
      p *= 2.1;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float gran = fbm3(normalize(vPos) * 4.2 + vec3(uTime * 0.14, -uTime * 0.08, uTime * 0.06));
    float gran2 = fbm3(normalize(vPos) * 9.5 - vec3(uTime * 0.22, uTime * 0.12, 0.0));
    float surface = mix(gran, gran2, 0.45);
    float ndv = max(0.0, dot(normalize(vNormal), normalize(vViewPos)));
    float limb = pow(ndv, 0.45);

    vec3 deepOrange = vec3(0.88, 0.36, 0.08);
    vec3 golden = vec3(1.0, 0.76, 0.28);
    vec3 whiteHot = vec3(1.0, 0.96, 0.80);

    vec3 col = mix(deepOrange, golden, smoothstep(0.25, 0.72, surface) * limb + 0.15);
    col = mix(col, whiteHot, smoothstep(0.62, 0.92, surface) * limb);
    gl_FragColor = vec4(col, uOpacity);
  }
`;

// Feathered Solar Corona Sprite (zero hard outer edge!)
const CORONA_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float angle = atan(p.y, p.x);
    float streamer = 0.78 + 0.22 * sin(angle * 7.0 + uTime * 0.3) * sin(angle * 11.0 - uTime * 0.22);
    float glow = exp(-r * r * 5.2) * 0.8 + exp(-r * 2.8) * 0.45 * streamer;
    float edgeFade = pow(1.0 - smoothstep(0.45, 0.98, r), 2.0);
    vec3 col = mix(vec3(0.95, 0.62, 0.22), vec3(1.0, 0.93, 0.72), exp(-r * 3.2));
    gl_FragColor = vec4(col, clamp(glow * edgeFade * uOpacity, 0.0, 0.85));
  }
`;

const HORIZON_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uStretch;
  uniform float uFunnelDepth;
  varying float vDist;
  varying float vWave;
  varying float vFunnel;
  void main() {
    vec3 pos = position;
    pos.xz *= (1.0 + uStretch * 0.42);
    float d = length(pos.xz);
    float funnel = (-3.4 * uFunnelDepth) / (0.78 + d * d * 0.088);
    float angle = atan(pos.z, pos.x);
    float gw = 0.34 * cos(2.0 * angle) * sin(d * 0.78 - uTime * 1.15)
      * smoothstep(1.8, 6.2, d) * exp(-d * 0.036);
    float breathe = 0.1 * sin(d * 0.45 - uTime * 0.6) * exp(-d * 0.025);
    pos.y += funnel + gw + breathe;
    vDist = d;
    vWave = gw;
    vFunnel = clamp(abs(funnel) / 3.4, 0.0, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const HORIZON_FRAG = /* glsl */ `
  uniform float uOpacity;
  uniform vec3 uAccent;
  varying float vDist;
  varying float vWave;
  varying float vFunnel;
  void main() {
    float fade = smoothstep(28.0, 5.2, vDist) * smoothstep(0.95, 2.5, vDist);
    float crest = 0.5 + 0.5 * clamp(vWave * 3.8, -1.0, 1.0);
    float goldWeight = clamp(
      smoothstep(10.5, 2.2, vDist) * 0.88 + vFunnel * 0.48 + crest * 0.22,
      0.0,
      1.0
    );
    vec3 deepCyan = vec3(0.24, 0.56, 0.96);
    vec3 col = mix(deepCyan, uAccent, goldWeight);
    float boost = 1.0 + vFunnel * 0.45 + crest * 0.2;
    gl_FragColor = vec4(col * boost, clamp(fade * uOpacity * (0.85 + vFunnel * 0.35), 0.0, 0.82));
  }
`;

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function smoothWindow(s: number, center: number, width: number): number {
  const x = (s - center) / width;
  return Math.exp(-x * x);
}

export function CosmosCanvas({ motionEnabled }: CosmosCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const motionRef = useRef(motionEnabled);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    motionRef.current = motionEnabled;
  }, [motionEnabled]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x03050b, 0.0085);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 180);
    camera.position.set(0, 2.2, 13.8);

    const disposables: Array<{ dispose: () => void }> = [];
    const rand = seededRandom(137035);
    const initialWide = width >= 1024;

    // ─── 1. STAGE I: True Big Bang Detonation (NO galaxy yet!) ─────────
    const bangCenter = new THREE.Vector3(
      initialWide ? 2.15 : 0.0,
      initialWide ? 1.85 : 3.9,
      initialWide ? -9.5 : -12.0
    );

    const bigBangGeo = new THREE.PlaneGeometry(24, 24);
    const bigBangMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uOpacity: { value: 0.92 },
        uColorCore: { value: new THREE.Color('#fff9e8') },
        uColorMid: { value: new THREE.Color('#f7a846') },
        uColorOuter: { value: new THREE.Color('#6a2c7a') },
      },
      vertexShader: BIG_BANG_VERT,
      fragmentShader: BIG_BANG_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const bigBangPlane = new THREE.Mesh(bigBangGeo, bigBangMat);
    bigBangPlane.position.copy(bangCenter);
    scene.add(bigBangPlane);
    disposables.push(bigBangGeo, bigBangMat);

    // Radial 3D Big Bang Shockwave Streak Lines (gives unmistakable "BOOM!" burst energy!)
    const rayCount = 96;
    const rayPos = new Float32Array(rayCount * 6);
    const rayColors = new Float32Array(rayCount * 6);
    const rayMeta: Array<{ dir: THREE.Vector3; speed: number; seed: number; len: number }> = [];
    const cRayIn = new THREE.Color('#fff4d6');
    const cRayOut = new THREE.Color('#f08242');
    for (let i = 0; i < rayCount; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const dir = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi) * 0.85,
        Math.sin(phi) * Math.sin(theta) * 0.65
      ).normalize();
      rayMeta.push({ dir, speed: 0.5 + rand() * 1.15, seed: rand(), len: 0.55 + rand() * 1.45 });
      rayColors[i * 6] = cRayOut.r;
      rayColors[i * 6 + 1] = cRayOut.g;
      rayColors[i * 6 + 2] = cRayOut.b;
      rayColors[i * 6 + 3] = cRayIn.r;
      rayColors[i * 6 + 4] = cRayIn.g;
      rayColors[i * 6 + 5] = cRayIn.b;
    }
    const rayGeo = new THREE.BufferGeometry();
    const rayPosAttr = new THREE.BufferAttribute(rayPos, 3);
    rayGeo.setAttribute('position', rayPosAttr);
    rayGeo.setAttribute('color', new THREE.BufferAttribute(rayColors, 3));
    const rayMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
    });
    const rayLines = new THREE.LineSegments(rayGeo, rayMat);
    rayLines.position.copy(bangCenter);
    scene.add(rayLines);
    disposables.push(rayGeo, rayMat);

    // Primordial Expanding Particle Shrapnel Shell
    const bangCount = 2400;
    const bangDummy = new Float32Array(bangCount * 3);
    const bangDirs = new Float32Array(bangCount * 3);
    const bangSpeeds = new Float32Array(bangCount);
    const bangSeeds = new Float32Array(bangCount);
    for (let i = 0; i < bangCount; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      bangDirs[i * 3] = Math.sin(phi) * Math.cos(theta);
      bangDirs[i * 3 + 1] = Math.cos(phi);
      bangDirs[i * 3 + 2] = Math.sin(phi) * Math.sin(theta);
      bangSpeeds[i] = 0.25 + Math.pow(rand(), 0.72) * 1.15;
      bangSeeds[i] = rand();
    }
    const bangGeo = new THREE.BufferGeometry();
    bangGeo.setAttribute('position', new THREE.BufferAttribute(bangDummy, 3));
    bangGeo.setAttribute('aDir', new THREE.BufferAttribute(bangDirs, 3));
    bangGeo.setAttribute('aSpeed', new THREE.BufferAttribute(bangSpeeds, 1));
    bangGeo.setAttribute('aSeed', new THREE.BufferAttribute(bangSeeds, 1));
    const bangMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uExpansion: { value: 0.0 },
        uPixelRatio: { value: pixelRatio },
        uOpacity: { value: 0.72 },
        uColorHot: { value: new THREE.Color('#fff5d8') },
        uColorCool: { value: new THREE.Color('#f0824a') },
      },
      vertexShader: BANG_PARTICLE_VERT,
      fragmentShader: BANG_PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const bangParticles = new THREE.Points(bangGeo, bangMat);
    bangParticles.position.copy(bangCenter);
    scene.add(bangParticles);
    disposables.push(bangGeo, bangMat);

    // ─── 2. STAGE II/III: Cosmic Microwave Background Sphere ───────────
    const cmbGeo = new THREE.SphereGeometry(29, 48, 36);
    const cmbMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.0 },
      },
      vertexShader: CMB_VERT,
      fragmentShader: CMB_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
    });
    const cmbSphere = new THREE.Mesh(cmbGeo, cmbMat);
    scene.add(cmbSphere);
    disposables.push(cmbGeo, cmbMat);

    // ─── 2b. STAGE III: Two Revolving Atoms Merging Into a Star ────────
    const fusionGroup = new THREE.Group();
    fusionGroup.position.set(initialWide ? 0.0 : 0.0, initialWide ? 1.35 : 2.1, -6.5);
    scene.add(fusionGroup);

    const buildAtom = (coreColor: number, ringColor: number, scale: number) => {
      const atom = new THREE.Group();
      const nucMat = new THREE.MeshBasicMaterial({
        color: coreColor,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const protonGeo = new THREE.SphereGeometry(0.18 * scale, 20, 20);
      const p1 = new THREE.Mesh(protonGeo, nucMat);
      p1.position.set(0.08 * scale, 0.04 * scale, 0);
      const nMat = new THREE.MeshBasicMaterial({
        color: 0xd8ecff,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const n1 = new THREE.Mesh(protonGeo, nMat);
      n1.position.set(-0.08 * scale, -0.04 * scale, 0.04 * scale);
      atom.add(p1, n1);
      disposables.push(protonGeo, nucMat, nMat);

      // Soft nucleus glow sprite
      const glowGeo = new THREE.PlaneGeometry(1.5 * scale, 1.5 * scale);
      const glowMat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uOpacity: { value: 0.0 } },
        vertexShader: BIG_BANG_VERT,
        fragmentShader: CORONA_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const glowMesh = new THREE.Mesh(glowGeo, glowMat);
      atom.add(glowMesh);
      disposables.push(glowGeo, glowMat);

      // 3 tilted quantum electron shells with streaking electrons
      const shells: Array<{
        pivot: THREE.Group;
        electron: THREE.Mesh;
        radius: number;
        speed: number;
        phase: number;
        ringMat: THREE.MeshBasicMaterial;
        elecMat: THREE.MeshBasicMaterial;
      }> = [];
      const shellDefs = [
        { r: 0.92 * scale, rx: 1.05, ry: 0.35, speed: 2.2, phase: 0.0 },
        { r: 1.24 * scale, rx: 0.55, ry: -0.95, speed: -1.75, phase: 2.1 },
        { r: 1.52 * scale, rx: -0.78, ry: 0.72, speed: 1.4, phase: 4.0 },
      ];
      shellDefs.forEach((sd) => {
        const pivot = new THREE.Group();
        pivot.rotation.set(sd.rx, sd.ry, 0);
        const rGeo = new THREE.TorusGeometry(sd.r, 0.015, 8, 84);
        const rMat = new THREE.MeshBasicMaterial({
          color: ringColor,
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
        });
        pivot.add(new THREE.Mesh(rGeo, rMat));
        const eGeo = new THREE.SphereGeometry(0.075 * scale, 14, 14);
        const eMat = new THREE.MeshBasicMaterial({
          color: 0xe6f6ff,
          transparent: true,
          opacity: 0.0,
        });
        const elec = new THREE.Mesh(eGeo, eMat);
        pivot.add(elec);
        atom.add(pivot);
        disposables.push(rGeo, rMat, eGeo, eMat);
        shells.push({ pivot, electron: elec, radius: sd.r, speed: sd.speed, phase: sd.phase, ringMat: rMat, elecMat: eMat });
      });

      return { atom, nucMat, nMat, glowMesh, glowMat, shells };
    };

    const atomA = buildAtom(0xffb457, 0x70c8ff, 1.0);
    const atomB = buildAtom(0x78caff, 0xf6c975, 0.92);
    fusionGroup.add(atomA.atom, atomB.atom);

    // Luminous energy bridge connecting the two spiraling atoms
    const bridgeGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(1, 0, 0),
    ]);
    const bridgePosAttr = bridgeGeo.getAttribute('position') as THREE.BufferAttribute;
    const bridgeMat = new THREE.LineBasicMaterial({
      color: 0xffe0a3,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
    });
    const bridgeLine = new THREE.Line(bridgeGeo, bridgeMat);
    fusionGroup.add(bridgeLine);
    disposables.push(bridgeGeo, bridgeMat);

    // Fusion Ignition Flash right when the two atoms collide & birth the star!
    const fusionFlashGeo = new THREE.PlaneGeometry(8.5, 8.5);
    const fusionFlashMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 0.0 } },
      vertexShader: BIG_BANG_VERT,
      fragmentShader: CORONA_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const fusionFlash = new THREE.Mesh(fusionFlashGeo, fusionFlashMat);
    fusionGroup.add(fusionFlash);
    disposables.push(fusionFlashGeo, fusionFlashMat);

    // ─── 3. STAGE IV: Deep-Field Starfield (ignites star-by-star!) ─────
    const starCount = 3800;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const starSizes = new Float32Array(starCount);
    const starPhases = new Float32Array(starCount);
    const starBirths = new Float32Array(starCount);

    const starPalette = [
      new THREE.Color('#c8e4ff'),
      new THREE.Color('#f4f8ff'),
      new THREE.Color('#fff1d4'),
      new THREE.Color('#f4ca82'),
      new THREE.Color('#80c6ff'),
    ];

    for (let i = 0; i < starCount; i++) {
      const r = 14 + rand() * 68;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi) * 0.85;
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 10;

      const c = starPalette[Math.floor(rand() * starPalette.length)];
      const brightness = 0.68 + rand() * 0.32;
      starColors[i * 3] = c.r * brightness;
      starColors[i * 3 + 1] = c.g * brightness;
      starColors[i * 3 + 2] = c.b * brightness;

      starSizes[i] = rand() < 0.05 ? 2.0 + rand() * 1.6 : 0.65 + rand() * 1.15;
      starPhases[i] = rand();
      // Staggered star birth from Stage III end through Stage V!
      starBirths[i] = 0.1 + rand() * 0.82;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('aColor', new THREE.BufferAttribute(starColors, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
    starGeo.setAttribute('aBirth', new THREE.BufferAttribute(starBirths, 1));

    const starMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uStarFormation: { value: 0.0 },
        uPixelRatio: { value: pixelRatio },
        uScale: { value: 225.0 },
        uOpacity: { value: 0.95 },
      },
      vertexShader: STAR_VERTEX_SHADER,
      fragmentShader: STAR_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);
    disposables.push(starGeo, starMat);

    // ─── 4. STAGE V: Large-Scale Cosmic Web Filaments ──────────────────
    const webNodeCount = 66;
    const webNodes: THREE.Vector3[] = [];
    for (let i = 0; i < webNodeCount; i++) {
      webNodes.push(
        new THREE.Vector3(
          (rand() - 0.5) * 34,
          (rand() - 0.5) * 18,
          -14 - rand() * 20
        )
      );
    }

    const webLineVerts: number[] = [];
    const maxDist = 7.6;
    for (let i = 0; i < webNodeCount; i++) {
      for (let j = i + 1; j < webNodeCount; j++) {
        if (webNodes[i].distanceTo(webNodes[j]) < maxDist) {
          webLineVerts.push(
            webNodes[i].x, webNodes[i].y, webNodes[i].z,
            webNodes[j].x, webNodes[j].y, webNodes[j].z
          );
        }
      }
    }
    const webLineGeo = new THREE.BufferGeometry();
    webLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(webLineVerts, 3));
    const webLineMat = new THREE.LineBasicMaterial({
      color: 0x6ba8f2,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
    });
    const webLines = new THREE.LineSegments(webLineGeo, webLineMat);
    scene.add(webLines);
    disposables.push(webLineGeo, webLineMat);

    const cWarmGold = new THREE.Color('#f2bc66');
    const cYoungBlue = new THREE.Color('#70beff');
    const webNodePos = new Float32Array(webNodeCount * 3);
    const webNodeCol = new Float32Array(webNodeCount * 3);
    const webNodeSize = new Float32Array(webNodeCount);
    const webNodePhase = new Float32Array(webNodeCount);
    const webNodeBirth = new Float32Array(webNodeCount);
    webNodes.forEach((v, i) => {
      webNodePos[i * 3] = v.x;
      webNodePos[i * 3 + 1] = v.y;
      webNodePos[i * 3 + 2] = v.z;
      const c = i % 3 === 0 ? cWarmGold : cYoungBlue;
      webNodeCol[i * 3] = c.r;
      webNodeCol[i * 3 + 1] = c.g;
      webNodeCol[i * 3 + 2] = c.b;
      webNodeSize[i] = 1.9 + rand() * 1.6;
      webNodePhase[i] = rand();
      webNodeBirth[i] = 0.0;
    });
    const webNodeGeo = new THREE.BufferGeometry();
    webNodeGeo.setAttribute('position', new THREE.BufferAttribute(webNodePos, 3));
    webNodeGeo.setAttribute('aColor', new THREE.BufferAttribute(webNodeCol, 3));
    webNodeGeo.setAttribute('aSize', new THREE.BufferAttribute(webNodeSize, 1));
    webNodeGeo.setAttribute('aPhase', new THREE.BufferAttribute(webNodePhase, 1));
    webNodeGeo.setAttribute('aBirth', new THREE.BufferAttribute(webNodeBirth, 1));
    const webNodeMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uStarFormation: { value: 1.0 },
        uPixelRatio: { value: pixelRatio },
        uScale: { value: 235.0 },
        uOpacity: { value: 0.0 },
      },
      vertexShader: STAR_VERTEX_SHADER,
      fragmentShader: STAR_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const webPoints = new THREE.Points(webNodeGeo, webNodeMat);
    scene.add(webPoints);
    disposables.push(webNodeGeo, webNodeMat);

    // ─── 5. STAGE VI: Grand-Design Spiral Galaxy (hidden at Stage I!) ──
    const galaxyGroup = new THREE.Group();
    galaxyGroup.position.set(initialWide ? 1.8 : 0.0, initialWide ? 1.6 : 2.5, -7.2);
    galaxyGroup.rotation.x = 0.96;
    galaxyGroup.rotation.y = -0.24;
    galaxyGroup.rotation.z = -0.32;
    scene.add(galaxyGroup);

    const corePlaneGeo = new THREE.PlaneGeometry(18.5, 18.5);
    const corePlaneMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.0 },
      },
      vertexShader: GALAXY_CORE_VERT,
      fragmentShader: GALAXY_CORE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const corePlane = new THREE.Mesh(corePlaneGeo, corePlaneMat);
    galaxyGroup.add(corePlane);
    disposables.push(corePlaneGeo, corePlaneMat);

    const gCount = 10500;
    const gPos = new Float32Array(gCount * 3);
    const gCol = new Float32Array(gCount * 3);
    const gSize = new Float32Array(gCount);
    const gPhase = new Float32Array(gCount);
    const gBirth = new Float32Array(gCount);

    const cBulge = new THREE.Color('#fff1cf');
    const cCyan = new THREE.Color('#a8e0ff');
    const cH2Pink = new THREE.Color('#e38cc1');
    const cOuterViolet = new THREE.Color('#5a75cc');

    const spiralRadius = 9.0;
    for (let i = 0; i < gCount; i++) {
      const role = rand();
      let x = 0;
      let y = 0;
      let z = 0;
      const color = new THREE.Color();

      if (role < 0.22) {
        const r = Math.pow(rand(), 2.2) * 2.35;
        const a = rand() * Math.PI * 2;
        x = Math.cos(a) * r;
        y = Math.sin(a) * r;
        z = (rand() - 0.5) * (0.95 * Math.exp(-r * 0.65));
        color.lerpColors(cBulge, cWarmGold, Math.min(1, r / 2.2));
        gSize[i] = 0.72 + rand() * 1.45;
      } else if (role < 0.88) {
        const isPrimary = rand() < 0.72;
        const armIndex = isPrimary ? i % 2 : (i % 2) + 0.5;
        const baseAngle = armIndex * Math.PI;
        const r = 0.55 + Math.pow(rand(), 1.38) * (isPrimary ? spiralRadius : spiralRadius * 0.84);
        const twist = Math.log(r + 0.6) * 2.55;
        const scatterScale = (0.14 + r * 0.085) * (isPrimary ? 1.0 : 1.35);
        const g1 = (rand() + rand() + rand()) / 3 - 0.5;
        const g2 = (rand() + rand() + rand()) / 3 - 0.5;
        const angle = baseAngle + twist + g1 * (isPrimary ? 1.15 : 1.45);
        x = Math.cos(angle) * r + g2 * scatterScale;
        y = Math.sin(angle) * r + g1 * scatterScale * 0.6;
        z = (rand() - 0.5) * (0.48 * Math.exp(-r * 0.19) + 0.08);

        const t = r / spiralRadius;
        if (t < 0.25) {
          color.lerpColors(cBulge, cWarmGold, t / 0.25);
        } else if (rand() < 0.09 && t > 0.28 && t < 0.78) {
          color.copy(cH2Pink);
        } else if (t < 0.68) {
          color.lerpColors(cWarmGold, rand() < 0.55 ? cYoungBlue : cCyan, (t - 0.25) / 0.43);
        } else {
          color.lerpColors(cYoungBlue, cOuterViolet, (t - 0.68) / 0.32);
        }
        gSize[i] = rand() < 0.045 ? 1.7 + rand() * 1.4 : 0.52 + rand() * 1.15;
      } else {
        const r = 1.8 + Math.pow(rand(), 0.9) * (spiralRadius * 1.3);
        const a = rand() * Math.PI * 2;
        x = Math.cos(a) * r;
        y = Math.sin(a) * r;
        z = (rand() - 0.5) * (2.4 * Math.exp(-r * 0.12));
        color.lerpColors(cWarmGold, cOuterViolet, rand());
        gSize[i] = 0.45 + rand() * 0.85;
      }

      gPos[i * 3] = x;
      gPos[i * 3 + 1] = y;
      gPos[i * 3 + 2] = z;
      gCol[i * 3] = color.r;
      gCol[i * 3 + 1] = color.g;
      gCol[i * 3 + 2] = color.b;
      gPhase[i] = rand();
      gBirth[i] = 0.0;
    }

    const galaxyGeo = new THREE.BufferGeometry();
    galaxyGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
    galaxyGeo.setAttribute('aColor', new THREE.BufferAttribute(gCol, 3));
    galaxyGeo.setAttribute('aSize', new THREE.BufferAttribute(gSize, 1));
    galaxyGeo.setAttribute('aPhase', new THREE.BufferAttribute(gPhase, 1));
    galaxyGeo.setAttribute('aBirth', new THREE.BufferAttribute(gBirth, 1));

    const galaxyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uStarFormation: { value: 1.0 },
        uPixelRatio: { value: pixelRatio },
        uScale: { value: 195.0 },
        uOpacity: { value: 0.0 },
      },
      vertexShader: STAR_VERTEX_SHADER,
      fragmentShader: STAR_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const galaxyPoints = new THREE.Points(galaxyGeo, galaxyMat);
    galaxyGroup.add(galaxyPoints);
    disposables.push(galaxyGeo, galaxyMat);

    // ─── 6. STAGE VII: Living 3D Sun & Orbiting Solar System ───────────
    const sunGroup = new THREE.Group();
    sunGroup.position.set(initialWide ? 4.4 : 0.0, initialWide ? 2.4 : 3.8, -6.5);
    scene.add(sunGroup);

    const sunGeo = new THREE.SphereGeometry(1.18, 48, 48);
    const sunMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.0 },
      },
      vertexShader: SUN_VERT,
      fragmentShader: SUN_FRAG,
      transparent: true,
      depthWrite: false,
    });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunGroup.add(sunMesh);
    disposables.push(sunGeo, sunMat);

    const coronaGeo = new THREE.PlaneGeometry(7.2, 7.2);
    const coronaMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.0 },
      },
      vertexShader: BIG_BANG_VERT,
      fragmentShader: CORONA_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const coronaMesh = new THREE.Mesh(coronaGeo, coronaMat);
    sunGroup.add(coronaMesh);
    disposables.push(coronaGeo, coronaMat);

    // 3 Orbiting Worlds with subtle glowing elliptical rings
    const planetDefs = [
      { radius: 2.15, size: 0.14, speed: 0.65, color: 0xe6b57c, phase: 0.4, tilt: 0.25 },
      { radius: 3.05, size: 0.21, speed: 0.42, color: 0x5daeff, phase: 2.1, tilt: -0.18 },
      { radius: 4.15, size: 0.28, speed: 0.26, color: 0x9cd8e8, phase: 4.2, tilt: 0.14, ringed: true },
    ];
    const orbitGroup = new THREE.Group();
    orbitGroup.rotation.x = 1.12;
    orbitGroup.rotation.y = -0.22;
    sunGroup.add(orbitGroup);

    // Proto-planetary swirling dust ring (richer 920-particle disk shown alone in Stage IV before Sun ignites!)
    const dustCount = 920;
    const dustPos = new Float32Array(dustCount * 3);
    const dustCol = new Float32Array(dustCount * 3);
    const dustSize = new Float32Array(dustCount);
    const dustPhase = new Float32Array(dustCount);
    const dustBirth = new Float32Array(dustCount);
    const cDustGold = new THREE.Color('#f7d08c');
    const cDustAmber = new THREE.Color('#e08a4c');
    const cDustBlue = new THREE.Color('#8ac4ff');
    for (let i = 0; i < dustCount; i++) {
      const r = 0.75 + Math.pow(rand(), 0.75) * 3.85;
      const a = rand() * Math.PI * 2;
      dustPos[i * 3] = Math.cos(a) * r;
      dustPos[i * 3 + 1] = Math.sin(a) * r;
      dustPos[i * 3 + 2] = (rand() - 0.5) * (0.28 + (r - 0.75) * 0.06);
      const col = r < 1.8 ? cDustGold : rand() < 0.55 ? cDustAmber : cDustBlue;
      dustCol[i * 3] = col.r;
      dustCol[i * 3 + 1] = col.g;
      dustCol[i * 3 + 2] = col.b;
      dustSize[i] = 0.55 + rand() * 1.2;
      dustPhase[i] = rand();
      dustBirth[i] = 0.0;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute('aColor', new THREE.BufferAttribute(dustCol, 3));
    dustGeo.setAttribute('aSize', new THREE.BufferAttribute(dustSize, 1));
    dustGeo.setAttribute('aPhase', new THREE.BufferAttribute(dustPhase, 1));
    dustGeo.setAttribute('aBirth', new THREE.BufferAttribute(dustBirth, 1));
    const dustMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uStarFormation: { value: 1.0 },
        uPixelRatio: { value: pixelRatio },
        uScale: { value: 185.0 },
        uOpacity: { value: 0.0 },
      },
      vertexShader: STAR_VERTEX_SHADER,
      fragmentShader: STAR_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const protoDustRing = new THREE.Points(dustGeo, dustMat);
    orbitGroup.add(protoDustRing);
    disposables.push(dustGeo, dustMat);

    const planetHandles: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      ringMat: THREE.MeshBasicMaterial;
      radius: number;
      speed: number;
      phase: number;
      satRingMat?: THREE.MeshBasicMaterial;
      moonMesh?: THREE.Mesh;
      moonMat?: THREE.MeshBasicMaterial;
      moonOrbitMat?: THREE.MeshBasicMaterial;
      moonRadius?: number;
      moonSpeed?: number;
      seedScale: number;
    }> = [];

    planetDefs.forEach((pd, idx) => {
      const oGeo = new THREE.TorusGeometry(pd.radius, 0.012, 8, 96);
      const oMat = new THREE.MeshBasicMaterial({
        color: 0xaed2ff,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
      });
      const oRing = new THREE.Mesh(oGeo, oMat);
      orbitGroup.add(oRing);
      disposables.push(oGeo, oMat);

      const pGeo = new THREE.SphereGeometry(pd.size, 20, 20);
      const pMat = new THREE.MeshBasicMaterial({
        color: pd.color,
        transparent: true,
        opacity: 0.0,
      });
      const pMesh = new THREE.Mesh(pGeo, pMat);
      orbitGroup.add(pMesh);
      disposables.push(pGeo, pMat);

      let satRingMat: THREE.MeshBasicMaterial | undefined;
      if (pd.ringed) {
        const sGeo = new THREE.RingGeometry(pd.size * 1.45, pd.size * 2.25, 48);
        satRingMat = new THREE.MeshBasicMaterial({
          color: 0xf4dca8,
          transparent: true,
          opacity: 0.0,
          side: THREE.DoubleSide,
        });
        const sMesh = new THREE.Mesh(sGeo, satRingMat);
        sMesh.rotation.x = 0.65;
        pMesh.add(sMesh);
        disposables.push(sGeo, satRingMat);
      }

      // Add orbiting MOONS to planet 2 (Earth-like sapphire world) and planet 3 (ringed gas giant)
      let moonMesh: THREE.Mesh | undefined;
      let moonMat: THREE.MeshBasicMaterial | undefined;
      let moonOrbitMat: THREE.MeshBasicMaterial | undefined;
      let moonRadius: number | undefined;
      let moonSpeed: number | undefined;
      if (idx === 1 || idx === 2) {
        moonRadius = idx === 1 ? pd.size * 2.15 : pd.size * 2.95;
        moonSpeed = idx === 1 ? 2.4 : -1.7;
        const moGeo = new THREE.TorusGeometry(moonRadius, 0.006, 6, 48);
        moonOrbitMat = new THREE.MeshBasicMaterial({
          color: 0xd8e8ff,
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
        });
        pMesh.add(new THREE.Mesh(moGeo, moonOrbitMat));
        const mGeo = new THREE.SphereGeometry(idx === 1 ? 0.068 : 0.075, 14, 14);
        moonMat = new THREE.MeshBasicMaterial({
          color: idx === 1 ? 0xe5ecf5 : 0xc7e8f5,
          transparent: true,
          opacity: 0.0,
        });
        moonMesh = new THREE.Mesh(mGeo, moonMat);
        pMesh.add(moonMesh);
        disposables.push(moGeo, moonOrbitMat, mGeo, moonMat);
      }

      planetHandles.push({
        mesh: pMesh,
        mat: pMat,
        ringMat: oMat,
        radius: pd.radius,
        speed: pd.speed,
        phase: pd.phase,
        satRingMat,
        moonMesh,
        moonMat,
        moonOrbitMat,
        moonRadius,
        moonSpeed,
        seedScale: 0.48 + idx * 0.14,
      });
    });

        // ─── 6b. STAGE VII & VIII: Second Companion Sun & Many-Suns Swarm ───
    const sun2Group = new THREE.Group();
    scene.add(sun2Group);
    const sun2Geo = new THREE.SphereGeometry(0.92, 40, 40);
    const sun2Mat = new THREE.MeshBasicMaterial({
      color: 0xdff2ff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    sun2Group.add(new THREE.Mesh(sun2Geo, sun2Mat));
    const corona2Geo = new THREE.PlaneGeometry(6.0, 6.0);
    const corona2Mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 0.0 } },
      vertexShader: BIG_BANG_VERT,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float angle = atan(p.y, p.x);
          float streamer = 0.78 + 0.22 * sin(angle * 6.0 - uTime * 0.28) * sin(angle * 10.0 + uTime * 0.2);
          float glow = exp(-r * r * 5.6) * 0.85 + exp(-r * 2.9) * 0.48 * streamer;
          float edgeFade = pow(1.0 - smoothstep(0.45, 0.98, r), 2.0);
          vec3 col = mix(vec3(0.32, 0.68, 1.0), vec3(0.94, 0.98, 1.0), exp(-r * 3.4));
          gl_FragColor = vec4(col, clamp(glow * edgeFade * uOpacity, 0.0, 0.88));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const corona2Mesh = new THREE.Mesh(corona2Geo, corona2Mat);
    sun2Group.add(corona2Mesh);
    disposables.push(sun2Geo, sun2Mat, corona2Geo, corona2Mat);

    // 42 luminous multi-colored mini-suns that gather & swirl seamlessly into a Spiral Galaxy!
    const swarmCount = 42;
    const swarmGroup = new THREE.Group();
    scene.add(swarmGroup);
    const swarmHandles: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      glowMat: THREE.ShaderMaterial;
      glowMesh: THREE.Mesh;
      radius: number;
      angle: number;
      yOff: number;
      speed: number;
      birth: number;
    }> = [];
    const swarmColors = [0xffe7ad, 0x9ed4ff, 0xffc670, 0xffffff, 0xf5ab5c];
    const smGeo = new THREE.SphereGeometry(0.11, 14, 14);
    const smGlowGeo = new THREE.PlaneGeometry(0.95, 0.95);
    disposables.push(smGeo, smGlowGeo);
    for (let i = 0; i < swarmCount; i++) {
      const mMat = new THREE.MeshBasicMaterial({
        color: swarmColors[i % swarmColors.length],
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const mMesh = new THREE.Mesh(smGeo, mMat);
      const gMat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: i * 0.5 }, uOpacity: { value: 0.0 } },
        vertexShader: BIG_BANG_VERT,
        fragmentShader: CORONA_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const gMesh = new THREE.Mesh(smGlowGeo, gMat);
      mMesh.add(gMesh);
      swarmGroup.add(mMesh);
      disposables.push(mMat, gMat);
      swarmHandles.push({
        mesh: mMesh,
        mat: mMat,
        glowMat: gMat,
        glowMesh: gMesh,
        radius: 1.4 + Math.pow(rand(), 0.78) * 5.2,
        angle: (i % 2) * Math.PI + rand() * 0.8 + (i / swarmCount) * 4.5,
        yOff: (rand() - 0.5) * 1.1,
        speed: 0.25 + rand() * 0.45,
        birth: i / swarmCount,
      });
    }

    // ─── 7. Relativistic Warped Spacetime Fabric & GW Ripple Grid ──────
    const horizonGeo = new THREE.PlaneGeometry(56, 56, 76, 76);
    horizonGeo.rotateX(-Math.PI / 2);
    const horizonMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uStretch: { value: 0 },
        uFunnelDepth: { value: 1.05 },
        uOpacity: { value: 0.38 },
        uAccent: { value: new THREE.Color('#f7cc75') },
      },
      vertexShader: HORIZON_VERT,
      fragmentShader: HORIZON_FRAG,
      wireframe: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const horizonGrid = new THREE.Mesh(horizonGeo, horizonMat);
    horizonGrid.position.set(initialWide ? 1.15 : 0, -2.35, -3.5);
    scene.add(horizonGrid);
    disposables.push(horizonGeo, horizonMat);

    // Pre-allocated epoch palette colors
    const colGoldCore = new THREE.Color('#fff9e8');
    const colQgpCore = new THREE.Color('#ffd0a6');
    const colAmberMid = new THREE.Color('#f7a846');
    const colQgpMid = new THREE.Color('#e86442');
    const colCmbMid = new THREE.Color('#4db6eb');
    const colOuterPlanck = new THREE.Color('#6a2c7a');
    const colOuterCmb = new THREE.Color('#194678');
    const colGridGold = new THREE.Color('#f7cc75');
    const colGridQgp = new THREE.Color('#f0784e');
    const colGridCmb = new THREE.Color('#64c8f5');
    const tmpA = new THREE.Color();
    const tmpB = new THREE.Color();

    // ─── Dynamic DOM-Anchored Scroll Fractions ────────────────────────
    // Guarantees Atoms, Fusion/Newborn Sun, Galaxy, and Final Solar System always center in open sky!
    const anchors = {
      atoms: 0.28,
      fusion: 0.6,
      journey: 0.66,
      suns: 0.89,
      finale: 0.97,
    };

    const measureAnchors = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const fracOfCenter = (id: string, fallback: number) => {
        const el = document.getElementById(id);
        if (!el) return fallback;
        const rect = el.getBoundingClientRect();
        const centerDocY = rect.top + window.scrollY + rect.height * 0.5 - window.innerHeight * 0.5;
        return Math.min(1, Math.max(0, centerDocY / maxScroll));
      };
      anchors.atoms = fracOfCenter('interlude-atoms', 0.28);
      anchors.fusion = fracOfCenter('interlude-fusion', 0.62);
      anchors.journey = fracOfCenter('journey', 0.66);
      anchors.suns = fracOfCenter('interlude-suns', 0.89);
      anchors.finale = fracOfCenter('interlude-finale', 0.97);
    };

    // ─── Scroll & Pointer Parallax State ──────────────────────────────
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    let scrollProgress = 0;
    let targetScroll = 0;

    const handlePointerMove = (e: PointerEvent) => {
      pointer.targetX = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const updateScrollTarget = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      targetScroll = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };

    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      const pr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(pr);
      starMat.uniforms.uPixelRatio.value = pr;
      galaxyMat.uniforms.uPixelRatio.value = pr;
      webNodeMat.uniforms.uPixelRatio.value = pr;
      bangMat.uniforms.uPixelRatio.value = pr;
      dustMat.uniforms.uPixelRatio.value = pr;
      measureAnchors();
      updateScrollTarget();
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    window.addEventListener('resize', handleResize);
    // Measure once initially and again after fonts/images settle
    measureAnchors();
    updateScrollTarget();
    const anchorTimer = window.setTimeout(() => {
      measureAnchors();
      updateScrollTarget();
    }, 600);

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let elapsed = 0;
    let lastTime = performance.now();
    let rafId = 0;
    let lastDispatchedEpoch = -1;

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;

      const animateActive = motionRef.current && !prefersReduced;
      if (animateActive) {
        elapsed += dt;
      }

      pointer.x += (pointer.targetX - pointer.x) * (animateActive ? 0.048 : 0.14);
      pointer.y += (pointer.targetY - pointer.y) * (animateActive ? 0.048 : 0.14);
      scrollProgress += (targetScroll - scrollProgress) * 0.095;

      const isWide = window.innerWidth >= 1024;
      const isTabletUp = window.innerWidth >= 768;
      const s = scrollProgress;

      // Re-compute smooth DOM-locked stage envelopes:
      // I Big Bang -> II Inflation/Plasma/CMB -> III Two Atoms Spiral & Fuse (right beside Research Pillars!)
      // -> IV Planetary Dust Ring ONLY (NO galaxy!) -> V Sun Is Born
      // -> VI Planets & Moons Coalesce -> VII Distant Spiral Galaxy + Mature Solar System!
      const sAtoms = anchors.atoms;
      const sFusion = anchors.fusion;
      const sJourney = anchors.journey;

      // ONE consistent right-side X anchor from s = 0.00 -> 1.00 (ZERO jump from center to right!)
      // Perspective math at z = -5.6 (dist 19.4, fov 48°): halfW ≈ 13.8 -> x = 5.9 centers at ~71% across screen!
      // Shift ALL animations further RIGHT into the center of the open sky [820px -> 1440px]!
      const stageRightX = isWide ? 7.65 : isTabletUp ? 5.2 : 0.0;
      const bangRightX = isWide ? 8.85 : isTabletUp ? 6.0 : 0.0;

      const sSuns = Math.min(anchors.suns, 0.885);
      const sGalTarget = Math.min(Math.max(anchors.finale, sSuns + 0.055), 0.96);
      const sGalMid = (sSuns + sGalTarget) * 0.5;

      // Sync bottom-left Epoch pill cleanly with all 8 cosmic epochs
      const activeStageIdx =
        s < sAtoms * 0.36
          ? 0
          : s < sAtoms * 0.78
          ? 1
          : s < sFusion * 0.85
          ? 2
          : s < sJourney - 0.04
          ? 3
          : s < sJourney + 0.14
          ? 4
          : s < sSuns - 0.035
          ? 5
          : s < sGalMid
          ? 6
          : 7;
      if (lastDispatchedEpoch !== activeStageIdx) {
        lastDispatchedEpoch = activeStageIdx;
        window.dispatchEvent(new CustomEvent('cosmos-epoch', { detail: activeStageIdx }));
      }

      // Crisp smoothstep gates so ZERO ghost leaks appear across stages
      const wBang = 1.0 - THREE.MathUtils.smoothstep(s, 0.05, Math.max(0.14, sAtoms * 0.56));
      const wPlasma = smoothWindow(s, sAtoms * 0.44, 0.09) * (1.0 - THREE.MathUtils.smoothstep(s, sAtoms - 0.04, sAtoms + 0.04));
      const wCmb = smoothWindow(s, sAtoms * 0.62, 0.085) * (1.0 - THREE.MathUtils.smoothstep(s, sAtoms + 0.04, sFusion - 0.04));

      // Strict ZERO-LEAK gate for the two revolving atoms: strictly 0.000 throughout Hero & About!
      const atomGate =
        THREE.MathUtils.smoothstep(s, sAtoms - 0.085, sAtoms - 0.01) *
        (1.0 - THREE.MathUtils.smoothstep(s, sFusion - 0.12, sFusion - 0.03));

      // Stage IV: Swirling planetary dust ring peaks cleanly right inside #interlude-fusion (ZERO galaxy!)
      const wDustDisk =
        THREE.MathUtils.smoothstep(s, sFusion - 0.11, sFusion - 0.01) *
        (1.0 - THREE.MathUtils.smoothstep(s, sJourney + 0.05, sJourney + 0.22));
      const wFusionFlash =
        THREE.MathUtils.smoothstep(s, sFusion - 0.12, sFusion - 0.05) *
        (1.0 - THREE.MathUtils.smoothstep(s, sFusion - 0.05, sFusion + 0.02));

      // Stage V: First golden Sun born
      const wSun = THREE.MathUtils.smoothstep(s, sFusion + 0.02, Math.min(0.84, sJourney + 0.1));
      // Stage VI: Planets & Moons form around the first Sun
      const planetForm = THREE.MathUtils.smoothstep(s, sJourney + 0.02, Math.max(sJourney + 0.18, sSuns - 0.06));
      const moonForm = THREE.MathUtils.smoothstep(s, sJourney + 0.08, sSuns - 0.02);

      // Stage VII (#interlude-suns): A SECOND luminous blue-white Sun ignites beside the Solar System!
      const wSecondSun = THREE.MathUtils.smoothstep(s, sSuns - 0.065, sSuns + 0.005);
      // Stage VIII (#interlude-finale): Many suns gather & swirl straight INTO the Spiral Galaxy!
      const wSwarm = THREE.MathUtils.smoothstep(s, sSuns + 0.005, sGalTarget - 0.005);
      const wGalaxy = THREE.MathUtils.smoothstep(s, sGalMid - 0.008, sGalTarget);
      const wWeb = smoothWindow(s, sSuns, 0.12) * 0.55 + wGalaxy * 0.35;

      // Stars ignite smoothly across Atoms → Dust Ring → Sun!
      const starFormation = THREE.MathUtils.smoothstep(s, sAtoms * 0.72, sFusion + 0.06);

      const mobileBangDim = isWide ? 1.0 : 0.56;
      const mobileDim = isWide ? 1.0 : 0.7;

      // ── STAGE I & II: Big Bang Detonation + Shockwave Streak Rays (LOCKED RIGHT!) ──
      bigBangMat.uniforms.uTime.value = elapsed;
      bigBangMat.uniforms.uScroll.value = s;
      const bangOpacity = (wBang * 0.9 + wPlasma * 0.52) * mobileBangDim;
      bigBangMat.uniforms.uOpacity.value = Math.min(0.92, bangOpacity);
      bigBangPlane.visible = bangOpacity > 0.01;

      const plasmaMix = Math.min(1, Math.max(0, (s - 0.06) / 0.14));
      tmpA.copy(colGoldCore).lerp(colQgpCore, plasmaMix);
      bigBangMat.uniforms.uColorCore.value.copy(tmpA);
      tmpB.copy(colAmberMid).lerp(colQgpMid, plasmaMix).lerp(colCmbMid, wCmb * 0.65);
      bigBangMat.uniforms.uColorMid.value.copy(tmpB);
      bigBangMat.uniforms.uColorOuter.value.copy(colOuterPlanck).lerp(colOuterCmb, wCmb);

      const by = isWide ? 1.6 : 3.6;
      bigBangPlane.position.set(bangRightX, by, -9.5);
      bigBangPlane.scale.setScalar(THREE.MathUtils.lerp(0.9, 1.5, Math.min(1, s * 2.5)));

      const rayOpacity = (wBang * 0.68 + wPlasma * 0.32) * mobileBangDim;
      rayLines.visible = rayOpacity > 0.02;
      rayMat.opacity = rayOpacity;
      rayLines.position.set(bangRightX, by, -9.0);
      if (rayLines.visible) {
        const arr = rayPosAttr.array as Float32Array;
        const burstExp = Math.min(1, s * 3.0);
        for (let i = 0; i < rayCount; i++) {
          const m = rayMeta[i];
          const cyc = (elapsed * 0.22 * m.speed + m.seed) % 1.0;
          const tailR = 0.25 + cyc * 6.2 * m.speed + burstExp * 3.8;
          const headR = tailR + m.len * (0.55 + cyc * 0.78);
          arr[i * 6] = m.dir.x * tailR;
          arr[i * 6 + 1] = m.dir.y * tailR;
          arr[i * 6 + 2] = m.dir.z * tailR;
          arr[i * 6 + 3] = m.dir.x * headR;
          arr[i * 6 + 4] = m.dir.y * headR;
          arr[i * 6 + 5] = m.dir.z * headR;
        }
        rayPosAttr.needsUpdate = true;
      }

      bangMat.uniforms.uTime.value = elapsed;
      bangMat.uniforms.uExpansion.value = THREE.MathUtils.clamp((s - 0.04) / Math.max(0.2, sAtoms), 0.0, 1.0);
      bangMat.uniforms.uOpacity.value = (wBang * 0.68 + wPlasma * 0.45 + wCmb * 0.14) * mobileBangDim;
      bangMat.uniforms.uColorHot.value.copy(colGoldCore).lerp(colQgpMid, wPlasma * 0.65);
      bangMat.uniforms.uColorCool.value.copy(colAmberMid).lerp(colCmbMid, Math.min(1, Math.max(0, (s - 0.12) / 0.16)));
      bangParticles.position.set(bangRightX, by, -8.5);
      bangParticles.visible = bangMat.uniforms.uOpacity.value > 0.01;

      // ── STAGE II/III: CMB Anisotropy Sphere ──
      cmbMat.uniforms.uTime.value = elapsed;
      cmbMat.uniforms.uOpacity.value = Math.min(0.24, wCmb * 0.24);
      cmbSphere.visible = cmbMat.uniforms.uOpacity.value > 0.01;
      cmbSphere.rotation.y = elapsed * 0.03 + s * 0.45;

      // ── STAGE III: Two Revolving Atoms (strictly hidden during Hero & About!) ──
      const atomsShown = atomGate > 0.02;
      const flashShown = wFusionFlash > 0.02;
      fusionGroup.visible = atomsShown || flashShown;
      if (fusionGroup.visible) {
        fusionGroup.position.set(stageRightX, isTabletUp ? 1.45 : 2.1, -5.8);
        const approach = THREE.MathUtils.smoothstep(s, sAtoms - 0.05, sFusion - 0.05);
        const sep = THREE.MathUtils.lerp(isTabletUp ? 2.3 : 1.75, 0.18, approach);
        const orbitAngle = elapsed * (1.15 + approach * 3.4) + approach * 3.8;
        const ax = Math.cos(orbitAngle) * sep;
        const ay = Math.sin(orbitAngle) * sep * 0.48;
        const az = Math.sin(orbitAngle) * sep * 0.42;

        const aOpacity = Math.min(1.0, atomGate * 1.1) * mobileDim;
        atomA.atom.visible = atomsShown;
        atomB.atom.visible = atomsShown;
        bridgeLine.visible = atomsShown;
        if (atomsShown) {
          atomA.atom.position.set(ax, ay, az);
          atomB.atom.position.set(-ax, -ay, -az);
          atomA.atom.rotation.y = elapsed * 0.7;
          atomB.atom.rotation.y = -elapsed * 0.8;
          [atomA, atomB].forEach((at) => {
            at.nucMat.opacity = aOpacity;
            at.nMat.opacity = aOpacity;
            at.glowMesh.quaternion.copy(camera.quaternion);
            at.glowMat.uniforms.uTime.value = elapsed;
            at.glowMat.uniforms.uOpacity.value = aOpacity * 0.95;
            at.shells.forEach((sh) => {
              const eAng = elapsed * sh.speed + sh.phase;
              sh.electron.position.set(Math.cos(eAng) * sh.radius, Math.sin(eAng) * sh.radius, 0);
              sh.ringMat.opacity = aOpacity * 0.7;
              sh.elecMat.opacity = aOpacity;
            });
          });
          const bArr = bridgePosAttr.array as Float32Array;
          bArr[0] = ax; bArr[1] = ay; bArr[2] = az;
          bArr[3] = -ax; bArr[4] = -ay; bArr[5] = -az;
          bridgePosAttr.needsUpdate = true;
          bridgeMat.opacity = aOpacity * (0.4 + approach * 0.55);
        }

        fusionFlash.visible = flashShown;
        fusionFlash.quaternion.copy(camera.quaternion);
        fusionFlashMat.uniforms.uTime.value = elapsed;
        fusionFlashMat.uniforms.uOpacity.value = wFusionFlash * 0.9 * mobileDim;
        fusionFlash.scale.setScalar(0.65 + wFusionFlash * 0.85);
      }

      // ── Starfield Ignites Star-by-Star ──
      starMat.uniforms.uTime.value = elapsed;
      starMat.uniforms.uStarFormation.value = starFormation;
      starMat.uniforms.uOpacity.value = 0.08 + starFormation * 0.88;
      starField.rotation.y = elapsed * 0.012 + s * 0.38 + pointer.x * 0.04;
      starField.rotation.x = pointer.y * 0.03 + s * 0.14;

      // ── Cosmic Web Filaments ──
      webLineMat.opacity = Math.min(0.24, wWeb * 0.24);
      webNodeMat.uniforms.uTime.value = elapsed;
      webNodeMat.uniforms.uOpacity.value = Math.min(0.62, wWeb * 0.62);
      webLines.visible = webLineMat.opacity > 0.01;
      webPoints.visible = webNodeMat.uniforms.uOpacity.value > 0.01;
      webLines.rotation.y = elapsed * 0.009 + pointer.x * 0.035 + s * 0.22;
      webPoints.rotation.y = webLines.rotation.y;

      // ── STAGE IV (Dust Ring) → V (Sun) → VI (Planets & Moons) → VII (Second Sun!) → VIII (Merges into Galaxy!) ──
      const dustActive = Math.max(wDustDisk, wSun * 0.16, planetForm * 0.08);
      sunGroup.visible = dustActive > 0.01 || wSun > 0.01;
      // As the galaxy forms from many suns (wGalaxy -> 1), original solar system smoothly pulls back & blends into the galactic bulge!
      const pullBack = THREE.MathUtils.lerp(1.0, 0.28, wGalaxy);
      const binSep = THREE.MathUtils.lerp(0.0, isTabletUp ? 2.15 : 1.35, wSecondSun * (1.0 - wGalaxy * 0.78));
      const binAngle = elapsed * 0.45;
      const sun1X = stageRightX - Math.cos(binAngle) * binSep;
      const sun1Y = (isTabletUp ? 1.45 : 1.9) - Math.sin(binAngle) * binSep * 0.32;
      sunGroup.position.set(sun1X, sun1Y, -5.6);

      const sunFadeIntoGalaxy = 1.0 - wGalaxy * 0.45;
      sunMesh.visible = wSun > 0.02;
      sunMat.uniforms.uTime.value = elapsed;
      sunMat.uniforms.uOpacity.value = Math.min(1.0, wSun * 1.15) * sunFadeIntoGalaxy;
      coronaMat.uniforms.uTime.value = elapsed;
      coronaMat.uniforms.uOpacity.value = Math.min(0.92, wDustDisk * 0.26 + wSun * 0.85) * sunFadeIntoGalaxy * mobileDim;
      coronaMesh.quaternion.copy(camera.quaternion);
      const sunScale = THREE.MathUtils.lerp(0.28, isTabletUp ? 0.92 : 0.68, Math.pow(wSun, 0.85)) * pullBack;
      sunMesh.scale.setScalar(sunScale);
      coronaMesh.scale.setScalar(THREE.MathUtils.lerp(0.65, 1.02, wSun) * pullBack);
      sunGroup.scale.setScalar(1.0);

      dustMat.uniforms.uTime.value = elapsed;
      dustMat.uniforms.uOpacity.value =
        (wDustDisk * 0.95 + wSun * 0.22 * (1.0 - planetForm * 0.7)) * (1.0 - wSecondSun * 0.8) * mobileDim;
      protoDustRing.rotation.z = elapsed * 0.22;

      const orbitVis = 1.0 - wGalaxy * 0.85;
      planetHandles.forEach((ph) => {
        const ang = elapsed * ph.speed + ph.phase;
        const curR = ph.radius * THREE.MathUtils.lerp(0.68, 0.94, planetForm) * THREE.MathUtils.lerp(1.0, 0.45, wGalaxy);
        ph.mesh.position.set(Math.cos(ang) * curR, Math.sin(ang) * curR, 0);
        ph.mesh.visible = planetForm * orbitVis > 0.02;
        ph.mesh.scale.setScalar(THREE.MathUtils.lerp(0.24, 1.0, planetForm) * THREE.MathUtils.lerp(1.0, 0.45, wGalaxy));
        ph.mat.opacity = planetForm * orbitVis * 0.96;
        ph.ringMat.opacity = (planetForm * 0.34 + wDustDisk * 0.16) * orbitVis;
        if (ph.satRingMat) {
          ph.satRingMat.opacity = moonForm * orbitVis * 0.84;
        }
        if (ph.moonMesh && ph.moonMat && ph.moonOrbitMat && ph.moonRadius && ph.moonSpeed) {
          const mAng = elapsed * ph.moonSpeed;
          ph.moonMesh.position.set(
            Math.cos(mAng) * ph.moonRadius,
            Math.sin(mAng) * ph.moonRadius,
            Math.sin(mAng) * 0.06
          );
          ph.moonMesh.visible = moonForm * orbitVis > 0.03;
          ph.moonMat.opacity = moonForm * orbitVis * 0.95;
          ph.moonOrbitMat.opacity = moonForm * orbitVis * 0.38;
        }
      });

      // ── STAGE VII: Second Companion Blue-White Sun! ──
      sun2Group.visible = wSecondSun > 0.02;
      if (sun2Group.visible) {
        const sun2X = stageRightX + Math.cos(binAngle) * binSep;
        const sun2Y = (isTabletUp ? 1.45 : 1.9) + Math.sin(binAngle) * binSep * 0.32;
        sun2Group.position.set(sun2X, sun2Y, -5.8);
        const s2Scale = THREE.MathUtils.lerp(0.25, isTabletUp ? 0.88 : 0.65, wSecondSun) * pullBack;
        sun2Group.scale.setScalar(s2Scale);
        const s2Opacity = wSecondSun * (1.0 - wGalaxy * 0.45) * mobileDim;
        sun2Mat.opacity = s2Opacity;
        corona2Mat.uniforms.uTime.value = elapsed;
        corona2Mat.uniforms.uOpacity.value = s2Opacity * 0.95;
        corona2Mesh.quaternion.copy(camera.quaternion);
      }

      // ── STAGE VIII: Many Suns Gather Around the Pair & Swirl INTO the Galaxy! ──
      swarmGroup.visible = wSwarm > 0.02;
      if (swarmGroup.visible) {
        swarmGroup.position.set(stageRightX, isTabletUp ? 1.55 : 2.0, -6.2);
        swarmGroup.rotation.x = 0.85;
        swarmHandles.forEach((sh) => {
          const localAppear = THREE.MathUtils.smoothstep(wSwarm, sh.birth * 0.45, sh.birth * 0.45 + 0.32);
          const swAng = sh.angle + elapsed * sh.speed * (1.0 + wGalaxy * 0.5) + Math.log(sh.radius + 0.4) * 1.4;
          const swR = sh.radius * THREE.MathUtils.lerp(1.35, 0.92, wGalaxy);
          sh.mesh.position.set(
            Math.cos(swAng) * swR,
            Math.sin(swAng) * swR,
            sh.yOff * (1.0 - wGalaxy * 0.72)
          );
          const starOp = localAppear * (1.0 - wGalaxy * 0.35) * mobileDim;
          sh.mesh.visible = starOp > 0.02;
          sh.mesh.scale.setScalar(THREE.MathUtils.lerp(0.2, 1.0, localAppear) * THREE.MathUtils.lerp(1.15, 0.65, wGalaxy));
          sh.mat.opacity = starOp;
          sh.glowMat.uniforms.uTime.value = elapsed;
          sh.glowMat.uniforms.uOpacity.value = starOp * 0.9;
          sh.glowMesh.quaternion.copy(camera.quaternion);
        });
      }

      // ── STAGE VIII: Spiral Galaxy Forms RIGHT AT `stageRightX` FROM the Gathering Suns! ──
      const galaxyOpacity = wGalaxy * 0.92 * mobileDim;
      galaxyGroup.visible = galaxyOpacity > 0.01;
      if (galaxyGroup.visible) {
        galaxyMat.uniforms.uTime.value = elapsed;
        galaxyMat.uniforms.uOpacity.value = galaxyOpacity;
        corePlaneMat.uniforms.uTime.value = elapsed;
        corePlaneMat.uniforms.uOpacity.value = 0.64 * galaxyOpacity;
        // Condenses directly where the two & many suns gathered — NO awkward separate galaxy beside it!
        galaxyGroup.scale.setScalar(THREE.MathUtils.lerp(0.32, isTabletUp ? 0.86 : 0.64, wGalaxy));
        galaxyGroup.position.set(stageRightX, isTabletUp ? 1.5 : 2.0, -6.4);
        galaxyPoints.rotation.z = -elapsed * 0.08 - s * 1.4;
        corePlane.rotation.z = -elapsed * 0.065 - s * 1.05;
        galaxyGroup.rotation.x = 0.96 + pointer.y * 0.08;
        galaxyGroup.rotation.y = -0.24 + pointer.x * 0.1;
      }

      // ── Spacetime Fabric LOCKED directly beneath active RIGHT-side phenomenon! ──
      horizonMat.uniforms.uTime.value = elapsed;
      horizonMat.uniforms.uStretch.value = wPlasma * 0.98;
      const depth =
        wBang * 1.18 +
        wPlasma * 0.58 +
        atomGate * 0.72 +
        wDustDisk * 0.46 +
        wSun * 0.96 +
        wSecondSun * 0.16 +
        (1.0 - Math.min(1, wBang + wPlasma + atomGate + wDustDisk + wSun)) * 0.72;
      horizonMat.uniforms.uFunnelDepth.value = Math.min(1.26, Math.max(0.42, depth));
      horizonMat.uniforms.uOpacity.value =
        0.24 + wBang * 0.18 + wPlasma * 0.12 + atomGate * 0.14 + wDustDisk * 0.1 + wSun * 0.12 + wGalaxy * 0.06;
      horizonMat.uniforms.uAccent.value
        .copy(colGridGold)
        .lerp(colGridQgp, wPlasma * 0.8)
        .lerp(colGridCmb, (wCmb + atomGate * 0.65 + wSecondSun * 0.35) * 0.75);
      horizonGrid.position.x = stageRightX;
      horizonGrid.position.z = -5.4;
      horizonGrid.position.y = -2.85;
      horizonGrid.rotation.z = Math.sin(elapsed * 0.18) * 0.02 + pointer.x * 0.02;

      camera.position.x = pointer.x * 0.65;
      camera.position.y = 2.55 + pointer.y * 0.45;
      camera.position.z = 13.8;
      camera.lookAt(0, 0.2, -4.5);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(anchorTimer);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', updateScrollTarget);
      window.removeEventListener('resize', handleResize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 css-cosmos-fallback"
      />
    );
  }

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 css-cosmos-fallback" />
      <div ref={containerRef} className="absolute inset-0" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 52% 42%, transparent 32%, rgba(3, 5, 11, 0.42) 100%)',
        }}
      />
    </div>
  );
}
