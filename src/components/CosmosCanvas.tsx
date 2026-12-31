import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface CosmosCanvasProps {
  motionEnabled: boolean;
}

const STAR_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uScale;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vColor = aColor;
    float twinkle = 0.72 + 0.28 * sin(uTime * (0.9 + mod(aPhase, 1.9)) + aPhase * 6.2831);
    vTwinkle = twinkle;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(
      aSize * uPixelRatio * (uScale / max(-mvPosition.z, 2.5)) * (0.88 + 0.24 * twinkle),
      1.0,
      9.0
    );
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.0, d);
    float glow = pow(core, 2.35);
    float pinpoint = smoothstep(0.16, 0.0, d) * 0.75;
    float alpha = clamp((glow * 0.85 + pinpoint) * vTwinkle * uOpacity, 0.0, 1.0);
    gl_FragColor = vec4(vColor, alpha);
  }
`;

// Expanding primordial Big Bang particle shell (driven by scroll stage)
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
    float radius = 1.65 + (aSpeed * uExpansion * 16.5) + 0.35 * sin(uTime * 0.8 + aSeed * 12.0);
    float swirl = uExpansion * 0.45 * (aSeed - 0.5);
    float cs = cos(swirl);
    float sn = sin(swirl);
    vec3 dir = normalize(aDir);
    vec3 pos = vec3(
      dir.x * cs - dir.z * sn,
      dir.y + 0.08 * sin(uTime * 0.7 + aSeed * 20.0),
      dir.x * sn + dir.z * cs
    ) * radius;

    vColor = mix(uColorHot, uColorCool, clamp(aSeed * 0.7 + uExpansion * 0.38, 0.0, 1.0));
    vAlpha = 0.55 + 0.35 * sin(uTime * 1.4 + aSeed * 31.4);
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = clamp((0.68 + aSeed * 1.25) * uPixelRatio * (155.0 / max(-mvPos.z, 3.0)), 1.0, 5.5);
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

// Big Bang primordial flash + shockwave rays + smooth radial feathering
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
      p *= 2.05;
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float angle = atan(p.y, p.x);

    // Primordial burst rays rotating subtly
    float nRays = fbm(vec2(angle * 4.5 + uTime * 0.04, r * 3.5 - uTime * 0.14));
    float rays = pow(0.5 + 0.5 * sin(angle * 14.0 + nRays * 5.0 - uTime * 0.22), 2.4);
    float fineRays = pow(0.5 + 0.5 * sin(angle * 28.0 - uTime * 0.16), 3.0) * 0.45;

    // Expanding concentric shockwave ripples (reacts to both time & scroll)
    float ringFreq = 9.5;
    float ringWave = pow(0.5 + 0.5 * sin(r * ringFreq - uTime * 0.9 - uScroll * 16.0), 4.0);
    float shockEnvelope = smoothstep(0.06, 0.22, r) * (1.0 - smoothstep(0.52, 0.95, r));

    // Singularity hot core + expansive inflation halo (balanced to avoid additive blowout)
    float coreRadius = mix(14.0, 4.2, smoothstep(0.0, 0.35, uScroll));
    float core = exp(-r * r * coreRadius) * 0.48;
    float halo = exp(-r * r * 2.8) * 0.32;
    float burst = (rays * 0.34 + fineRays * 0.2) * exp(-r * 2.1) * smoothstep(0.05, 0.22, r);
    float shock = ringWave * shockEnvelope * 0.32;

    float outerFade = pow(1.0 - smoothstep(0.54, 0.99, r), 2.0);

    vec3 col = mix(uColorOuter, uColorMid, clamp(halo * 1.2 + burst * 1.15 + shock * 0.9, 0.0, 1.0));
    col = mix(col, uColorCore, clamp(core * 1.2 + shock * 0.25, 0.0, 1.0));

    float alpha = (core + halo * 0.45 + burst + shock) * outerFade * uOpacity;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.72));
  }
`;

// Cosmic Microwave Background (CMB) spherical temperature-fluctuation shader (Stage V)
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
    vec3 mid = vec3(0.18, 0.55, 0.72);
    vec3 hot = vec3(0.92, 0.72, 0.36);
    vec3 col = t < 0.5 ? mix(cold, mid, t * 2.0) : mix(mid, hot, (t - 0.5) * 2.0);
    gl_FragColor = vec4(col, clamp(uOpacity * (0.55 + 0.45 * abs(t - 0.5) * 2.0), 0.0, 0.4));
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

const NEBULA_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const NEBULA_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uAlpha;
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
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float falloff = smoothstep(1.0, 0.06, length(centered));
    float n = fbm(vUv * 3.2 + vec2(uTime * 0.015, -uTime * 0.011));
    vec3 col = mix(uColorA, uColorB, n);
    float alpha = falloff * falloff * smoothstep(0.28, 0.88, n) * uAlpha;
    gl_FragColor = vec4(col, alpha);
  }
`;

const HORIZON_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uStretch;
  varying float vDist;
  varying float vWave;
  varying float vFunnel;
  void main() {
    vec3 pos = position;
    pos.xz *= (1.0 + uStretch * 0.35);
    float d = length(pos.xz);
    float funnel = -3.35 / (0.78 + d * d * 0.088);
    float angle = atan(pos.z, pos.x);
    float gw = 0.34 * cos(2.0 * angle) * sin(d * 0.78 - uTime * 1.05)
      * smoothstep(1.8, 6.2, d) * exp(-d * 0.036);
    float breathe = 0.09 * sin(d * 0.42 - uTime * 0.55) * exp(-d * 0.025);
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
    scene.fog = new THREE.FogExp2(0x03050b, 0.0092);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 180);
    camera.position.set(0, 2.2, 13.8);

    const disposables: Array<{ dispose: () => void }> = [];
    const rand = seededRandom(137035);

    // ─── 1. Soft Volumetric Deep-Field Nebula Planes ───────────────────
    const nebulaConfigs = [
      { pos: [-9.0, 5.2, -30], scale: [38, 22, 1], rotZ: 0.28, colA: '#122c5c', colB: '#2d5da6', alpha: 0.24 },
      { pos: [8.5, -2.2, -28], scale: [34, 20, 1], rotZ: -0.22, colA: '#3d1f54', colB: '#7a458f', alpha: 0.16 },
      { pos: [2.0, 3.0, -38], scale: [50, 26, 1], rotZ: 0.12, colA: '#183258', colB: '#8e622b', alpha: 0.18 },
    ];
    const nebulaUniforms: Array<{ uTime: { value: number } }> = [];
    nebulaConfigs.forEach((cfg) => {
      const geo = new THREE.PlaneGeometry(1, 1);
      const u = {
        uTime: { value: rand() * 10 },
        uColorA: { value: new THREE.Color(cfg.colA) },
        uColorB: { value: new THREE.Color(cfg.colB) },
        uAlpha: { value: cfg.alpha },
      };
      const mat = new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: NEBULA_VERT,
        fragmentShader: NEBULA_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      mesh.scale.set(cfg.scale[0], cfg.scale[1], cfg.scale[2]);
      mesh.rotation.z = cfg.rotZ;
      scene.add(mesh);
      nebulaUniforms.push(u);
      disposables.push(geo, mat);
    });

    // ─── 2. Big Bang Primordial Origin Burst & Shockwaves (Stages I–IV) ─
    const initialWide = width >= 1024;
    const bigBangGeo = new THREE.PlaneGeometry(34, 34);
    const bigBangMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uOpacity: { value: 0.72 },
        uColorCore: { value: new THREE.Color('#fff5db') },
        uColorMid: { value: new THREE.Color('#f4ae54') },
        uColorOuter: { value: new THREE.Color('#5a327d') },
      },
      vertexShader: BIG_BANG_VERT,
      fragmentShader: BIG_BANG_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const bigBangPlane = new THREE.Mesh(bigBangGeo, bigBangMat);
    bigBangPlane.position.set(initialWide ? 2.4 : 0.0, initialWide ? 2.4 : 4.2, -13.5);
    scene.add(bigBangPlane);
    disposables.push(bigBangGeo, bigBangMat);

    // Primordial Expanding Particle Burst Shell
    const bangCount = 2600;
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
      bangSpeeds[i] = 0.25 + Math.pow(rand(), 0.75) * 1.15;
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
        uExpansion: { value: 0.14 },
        uPixelRatio: { value: pixelRatio },
        uOpacity: { value: 0.68 },
        uColorHot: { value: new THREE.Color('#fff2cc') },
        uColorCool: { value: new THREE.Color('#f08a4c') },
      },
      vertexShader: BANG_PARTICLE_VERT,
      fragmentShader: BANG_PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const bangParticles = new THREE.Points(bangGeo, bangMat);
    bangParticles.position.set(initialWide ? 2.4 : 0.0, initialWide ? 2.4 : 4.2, -11.5);
    scene.add(bangParticles);
    disposables.push(bangGeo, bangMat);

    // ─── 3. Cosmic Microwave Background Anisotropy Sphere (Stage V) ────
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

    // ─── 4. Deep-Field Twinkling Starfield ─────────────────────────────
    const starCount = 3400;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const starSizes = new Float32Array(starCount);
    const starPhases = new Float32Array(starCount);

    const starPalette = [
      new THREE.Color('#c8e4ff'),
      new THREE.Color('#f4f8ff'),
      new THREE.Color('#fff1d4'),
      new THREE.Color('#f4ca82'),
      new THREE.Color('#92c7ff'),
    ];

    for (let i = 0; i < starCount; i++) {
      const r = 16 + rand() * 68;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi) * 0.85;
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 10;

      const c = starPalette[Math.floor(rand() * starPalette.length)];
      const brightness = 0.65 + rand() * 0.35;
      starColors[i * 3] = c.r * brightness;
      starColors[i * 3 + 1] = c.g * brightness;
      starColors[i * 3 + 2] = c.b * brightness;

      starSizes[i] = rand() < 0.04 ? 1.85 + rand() * 1.45 : 0.6 + rand() * 1.05;
      starPhases[i] = rand();
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('aColor', new THREE.BufferAttribute(starColors, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));

    const starMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uScale: { value: 215.0 },
        uOpacity: { value: 0.9 },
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

    // ─── 5. Grand-Design Logarithmic Spiral Galaxy ─────────────────────
    const galaxyGroup = new THREE.Group();
    galaxyGroup.position.set(initialWide ? 2.65 : 0.0, initialWide ? 2.55 : 4.2, initialWide ? -5.8 : -9.0);
    galaxyGroup.rotation.x = 0.98;
    galaxyGroup.rotation.y = -0.26;
    galaxyGroup.rotation.z = -0.34;
    scene.add(galaxyGroup);

    const corePlaneGeo = new THREE.PlaneGeometry(18.5, 18.5);
    const corePlaneMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.56 },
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

    const cBulge = new THREE.Color('#fff1cf');
    const cWarmGold = new THREE.Color('#f2bc66');
    const cYoungBlue = new THREE.Color('#70beff');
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
        const elev = (rand() - 0.5) * (0.95 * Math.exp(-r * 0.65));
        x = Math.cos(a) * r;
        y = Math.sin(a) * r;
        z = elev;
        color.lerpColors(cBulge, cWarmGold, Math.min(1, r / 2.2));
        gSize[i] = 0.7 + rand() * 1.45;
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
        gSize[i] = rand() < 0.045 ? 1.7 + rand() * 1.4 : 0.5 + rand() * 1.15;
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
    }

    const galaxyGeo = new THREE.BufferGeometry();
    galaxyGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
    galaxyGeo.setAttribute('aColor', new THREE.BufferAttribute(gCol, 3));
    galaxyGeo.setAttribute('aSize', new THREE.BufferAttribute(gSize, 1));
    galaxyGeo.setAttribute('aPhase', new THREE.BufferAttribute(gPhase, 1));

    const galaxyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uScale: { value: 195.0 },
        uOpacity: { value: 0.88 },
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

    // ─── 6. Large-Scale Cosmic Web Filaments (peaks Stage VI) ──────────
    const webNodeCount = 62;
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
    const maxDist = 7.4;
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
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
    });
    const webLines = new THREE.LineSegments(webLineGeo, webLineMat);
    scene.add(webLines);
    disposables.push(webLineGeo, webLineMat);

    const webNodePos = new Float32Array(webNodeCount * 3);
    const webNodeCol = new Float32Array(webNodeCount * 3);
    const webNodeSize = new Float32Array(webNodeCount);
    const webNodePhase = new Float32Array(webNodeCount);
    webNodes.forEach((v, i) => {
      webNodePos[i * 3] = v.x;
      webNodePos[i * 3 + 1] = v.y;
      webNodePos[i * 3 + 2] = v.z;
      const c = i % 3 === 0 ? cWarmGold : cYoungBlue;
      webNodeCol[i * 3] = c.r;
      webNodeCol[i * 3 + 1] = c.g;
      webNodeCol[i * 3 + 2] = c.b;
      webNodeSize[i] = 1.6 + rand() * 1.6;
      webNodePhase[i] = rand();
    });
    const webNodeGeo = new THREE.BufferGeometry();
    webNodeGeo.setAttribute('position', new THREE.BufferAttribute(webNodePos, 3));
    webNodeGeo.setAttribute('aColor', new THREE.BufferAttribute(webNodeCol, 3));
    webNodeGeo.setAttribute('aSize', new THREE.BufferAttribute(webNodeSize, 1));
    webNodeGeo.setAttribute('aPhase', new THREE.BufferAttribute(webNodePhase, 1));
    const webNodeMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
        uScale: { value: 230.0 },
        uOpacity: { value: 0.5 },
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

    // ─── 7. Relativistic Warped Spacetime Fabric & GW Ripple Grid ──────
    const horizonGeo = new THREE.PlaneGeometry(56, 56, 76, 76);
    horizonGeo.rotateX(-Math.PI / 2);
    const horizonMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uStretch: { value: 0 },
        uOpacity: { value: 0.36 },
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

    // Pre-allocated epoch palette colors for zero-GC animation loop
    const colGoldCore = new THREE.Color('#fff4d6');
    const colQgpCore = new THREE.Color('#ffd3a8');
    const colBbnCore = new THREE.Color('#d8f0ff');
    const colAmberMid = new THREE.Color('#f4ae54');
    const colQgpMid = new THREE.Color('#e86c4e');
    const colBbnMid = new THREE.Color('#e0a652');
    const colCmbMid = new THREE.Color('#4eb4eb');
    const colOuterPlanck = new THREE.Color('#5a327d');
    const colOuterBbn = new THREE.Color('#1f4f85');
    const colGridGold = new THREE.Color('#f7cc75');
    const colGridQgp = new THREE.Color('#f08258');
    const colGridCmb = new THREE.Color('#64c8f5');
    const tmpA = new THREE.Color();
    const tmpB = new THREE.Color();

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
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    window.addEventListener('resize', handleResize);
    updateScrollTarget();

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let elapsed = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;

      const animateActive = motionRef.current && !prefersReduced;
      if (animateActive) {
        elapsed += dt;
      }

      pointer.x += (pointer.targetX - pointer.x) * (animateActive ? 0.048 : 0.14);
      pointer.y += (pointer.targetY - pointer.y) * (animateActive ? 0.048 : 0.14);
      scrollProgress += (targetScroll - scrollProgress) * 0.06;

      const isWide = window.innerWidth >= 1024;
      const heroX = isWide ? 2.65 : 0.0;
      const heroY = isWide ? 2.55 : 4.2;
      const heroZ = isWide ? -5.8 : -9.0;
      const s = scrollProgress;

      // Smooth epoch weight envelopes across scroll [0 -> 1]
      const wPlanck = smoothWindow(s, 0.0, 0.16);
      const wInflation = smoothWindow(s, 0.2, 0.12);
      const wQgp = smoothWindow(s, 0.35, 0.11);
      const wBbn = smoothWindow(s, 0.49, 0.11);
      const wCmb = smoothWindow(s, 0.64, 0.11);
      const wWeb = smoothWindow(s, 0.79, 0.12);
      const wPresent = smoothWindow(s, 0.96, 0.15);

      const mobileDim = isWide ? 1.0 : 0.56;
      const mobileBangDim = isWide ? 1.0 : 0.36;

      // ── Update Big Bang origin & expanding burst palette ──
      bigBangMat.uniforms.uTime.value = elapsed;
      bigBangMat.uniforms.uScroll.value = s;
      const bangOpacity =
        (wPlanck * 0.48 + wInflation * 0.36 + wQgp * 0.32 + wBbn * 0.24) * mobileBangDim;
      bigBangMat.uniforms.uOpacity.value = Math.min(0.54, bangOpacity);

      // Shift Big Bang colors: Planck (gold-white/violet) -> QGP (ember/orange) -> BBN (amber/cyan)
      const qgpBlend = Math.min(1, Math.max(0, (s - 0.22) / 0.18));
      const bbnBlend = Math.min(1, Math.max(0, (s - 0.38) / 0.18));
      tmpA.copy(colGoldCore).lerp(colQgpCore, qgpBlend).lerp(colBbnCore, bbnBlend);
      bigBangMat.uniforms.uColorCore.value.copy(tmpA);

      tmpB.copy(colAmberMid).lerp(colQgpMid, qgpBlend).lerp(colBbnMid, bbnBlend * 0.7).lerp(colCmbMid, wCmb * 0.6);
      bigBangMat.uniforms.uColorMid.value.copy(tmpB);
      bigBangMat.uniforms.uColorOuter.value.copy(colOuterPlanck).lerp(colOuterBbn, bbnBlend);

      const bangScale = THREE.MathUtils.lerp(0.84, 1.48, Math.min(1, s * 2.1));
      bigBangPlane.scale.setScalar(bangScale);
      bigBangPlane.position.set(
        THREE.MathUtils.lerp(isWide ? 3.1 : 0.0, 0.0, Math.min(1, s * 2.0)),
        THREE.MathUtils.lerp(isWide ? 2.85 : 5.4, 0.8, Math.min(1, s * 1.8)),
        -13.8
      );

      // Expanding particle shell blasts outward through Inflation -> QGP -> BBN -> cools away
      bangMat.uniforms.uTime.value = elapsed;
      bangMat.uniforms.uExpansion.value = 0.14 + Math.pow(Math.min(1, s * 1.45), 1.35) * 0.96;
      bangMat.uniforms.uOpacity.value =
        (wPlanck * 0.3 + wInflation * 0.34 + wQgp * 0.32 + wBbn * 0.26 + wWeb * 0.18) * mobileBangDim;
      bangMat.uniforms.uColorHot.value.copy(colGoldCore).lerp(colQgpMid, wQgp * 0.65);
      bangMat.uniforms.uColorCool.value.copy(colAmberMid).lerp(colCmbMid, Math.min(1, Math.max(0, (s - 0.38) / 0.25)));
      bangParticles.position.copy(bigBangPlane.position);
      bangParticles.position.z = -11.5;

      // CMB Sphere fades in around Stage V (Recombination & CMB)
      cmbMat.uniforms.uTime.value = elapsed;
      cmbMat.uniforms.uOpacity.value = Math.min(0.28, wCmb * 0.28);
      cmbSphere.rotation.y = elapsed * 0.03 + s * 0.5;

      // ── Update Stars, Galaxy & Cosmic Web ──
      starMat.uniforms.uTime.value = elapsed;
      galaxyMat.uniforms.uTime.value = elapsed;
      corePlaneMat.uniforms.uTime.value = elapsed;
      webNodeMat.uniforms.uTime.value = elapsed;
      horizonMat.uniforms.uTime.value = elapsed;
      nebulaUniforms.forEach((u) => {
        u.uTime.value = elapsed;
      });

      const galaxyOpacity =
        Math.min(1, 0.26 + wPlanck * 0.74 + wPresent * 0.42 + wWeb * 0.18) * mobileDim;
      galaxyMat.uniforms.uOpacity.value = 0.88 * galaxyOpacity;
      corePlaneMat.uniforms.uOpacity.value = 0.52 * galaxyOpacity;

      // Spacetime fabric stretches during Cosmic Inflation & shifts accent by epoch
      horizonMat.uniforms.uStretch.value = wInflation * 0.9;
      horizonMat.uniforms.uOpacity.value =
        THREE.MathUtils.lerp(0.36, 0.15, s) + wInflation * 0.08 + wPresent * 0.08;
      horizonMat.uniforms.uAccent.value
        .copy(colGridGold)
        .lerp(colGridQgp, wQgp * 0.75)
        .lerp(colGridCmb, wCmb * 0.85);

      // Cosmic web illuminates brightly in Stage VI (First Stars & Cosmic Web)
      webLineMat.opacity = 0.11 + wWeb * 0.24 + wPresent * 0.07;
      webNodeMat.uniforms.uOpacity.value = 0.4 + wWeb * 0.42 + wPresent * 0.15;

      // Smooth cosmological drift of galaxy & fabric
      galaxyGroup.position.x = THREE.MathUtils.lerp(heroX, isWide ? -3.4 : 0.0, Math.sin(s * Math.PI));
      galaxyGroup.position.y = THREE.MathUtils.lerp(heroY, 2.8, s * 0.72);
      galaxyGroup.position.z = THREE.MathUtils.lerp(heroZ, -13.5, s);
      galaxyGroup.scale.setScalar(THREE.MathUtils.lerp(isWide ? 1.02 : 0.82, 1.18, s));

      galaxyPoints.rotation.z = -elapsed * 0.065 - s * 1.1;
      corePlane.rotation.z = -elapsed * 0.055 - s * 0.85;
      galaxyGroup.rotation.x = 0.98 + pointer.y * 0.08 - s * 0.35;
      galaxyGroup.rotation.y = -0.26 + pointer.x * 0.1;

      horizonGrid.position.x = THREE.MathUtils.lerp(
        isWide ? 1.15 : 0,
        isWide ? -1.4 : 0,
        Math.sin(s * Math.PI)
      );
      horizonGrid.position.z = THREE.MathUtils.lerp(-3.5, -5.6, s);
      horizonGrid.position.y = THREE.MathUtils.lerp(-2.35, -3.5, Math.min(1, s * 1.35));
      horizonGrid.rotation.z = Math.sin(elapsed * 0.18) * 0.02 + pointer.x * 0.02;

      starField.rotation.y = elapsed * 0.012 + s * 0.38 + pointer.x * 0.04;
      starField.rotation.x = pointer.y * 0.03 + s * 0.14;
      webLines.rotation.y = elapsed * 0.008 + pointer.x * 0.035 + s * 0.22;
      webPoints.rotation.y = webLines.rotation.y;

      camera.position.x = pointer.x * 1.15 + Math.sin(s * Math.PI * 1.5) * 1.2;
      camera.position.y = THREE.MathUtils.lerp(2.2, 3.8, s) + pointer.y * 0.6;
      camera.position.z = THREE.MathUtils.lerp(13.8, 16.5, s);
      camera.lookAt(
        THREE.MathUtils.lerp(isWide ? 0.35 : 0, 0, Math.min(1, s * 2.5)),
        THREE.MathUtils.lerp(0.25, -0.25, s),
        -4.5
      );

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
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
