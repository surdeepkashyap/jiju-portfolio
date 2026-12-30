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
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vColor = aColor;
    float twinkle = 0.68 + 0.32 * sin(uTime * (0.95 + mod(aPhase, 1.8)) + aPhase * 6.2831);
    vTwinkle = twinkle;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(
      aSize * uPixelRatio * (210.0 / max(-mvPosition.z, 3.0)) * (0.85 + 0.25 * twinkle),
      1.0,
      7.5
    );
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.0, d);
    float glow = pow(core, 2.0);
    float spike = max(
      exp(-abs(uv.y) * 28.0) * exp(-abs(uv.x) * 4.5),
      exp(-abs(uv.x) * 28.0) * exp(-abs(uv.y) * 4.5)
    ) * 0.28;
    float alpha = clamp((glow * 0.95 + smoothstep(0.18, 0.0, d) * 0.85 + spike) * vTwinkle, 0.0, 1.0);
    gl_FragColor = vec4(vColor, alpha);
  }
`;

const ACCRETION_VERTEX_SHADER = /* glsl */ `
  varying vec3 vPos;
  void main() {
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ACCRETION_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uInnerR;
  uniform float uOuterR;
  varying vec3 vPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p *= 2.04;
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 p = vPos.xy;
    float r = length(p);
    float normR = clamp((r - uInnerR) / max(uOuterR - uInnerR, 0.001), 0.0, 1.0);

    float angle = atan(p.y, p.x);
    float swirl = angle + 4.8 / (normR + 0.34) - uTime * (0.5 - normR * 0.22);
    float n1 = fbm(vec2(normR * 7.2 - uTime * 0.14, sin(swirl) * 2.3 + cos(swirl) * 2.3));
    float n2 = fbm(vec2(normR * 13.5, swirl * 1.4));
    float bands = 0.58 + 0.42 * sin(normR * 18.0 + n1 * 4.5 - uTime * 0.55);

    float density = mix(n1, n2, 0.45) * bands;
    // Smooth feathering reaching exactly 0.0 well before the outer ring geometry edge
    float edgeFade = smoothstep(0.0, 0.12, normR) * pow(1.0 - smoothstep(0.32, 0.96, normR), 1.8);
    float innerHeat = pow(1.0 - normR, 2.3);
    float doppler = 0.72 + 0.4 * smoothstep(-0.9, 0.9, -p.x / max(r, 0.01));

    vec3 hotCore = vec3(1.0, 0.94, 0.80);
    vec3 warmGold = vec3(0.95, 0.70, 0.32);
    vec3 deepAmber = vec3(0.58, 0.27, 0.10);
    vec3 cosmicBlue = vec3(0.24, 0.52, 0.92);

    vec3 col = mix(warmGold, hotCore, innerHeat * 0.82);
    col = mix(col, deepAmber, smoothstep(0.30, 0.78, normR));
    col = mix(col, cosmicBlue, smoothstep(0.62, 0.98, normR) * 0.55);

    float intensity = (0.48 + density * 0.95 + innerHeat * 1.05) * edgeFade * doppler;
    float alpha = clamp(intensity * 0.82, 0.0, 0.88) * uOpacity;
    gl_FragColor = vec4(col * (0.85 + innerHeat * 0.55), alpha);
  }
`;

const PHOTON_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PHOTON_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    float ndv = abs(dot(normalize(vNormal), normalize(vViewPos)));
    // Soft luminous ring near the event horizon that feathers smoothly to zero
    float ring = pow(1.0 - ndv, 4.2) * smoothstep(0.0, 0.18, ndv);
    float innerGlow = pow(1.0 - ndv, 2.2) * 0.24 * smoothstep(0.0, 0.25, ndv);
    vec3 col = mix(vec3(0.42, 0.72, 1.0), vec3(1.0, 0.86, 0.56), smoothstep(0.55, 0.92, 1.0 - ndv));
    gl_FragColor = vec4(col, clamp((ring * 1.5 + innerGlow) * uOpacity, 0.0, 0.95));
  }
`;

const SPACETIME_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying float vDist;
  varying float vWave;
  void main() {
    vec3 pos = position;
    float d = length(pos.xz);
    float funnel = -2.85 / (0.82 + d * d * 0.1);
    float angle = atan(pos.z, pos.x);
    float gw = 0.28 * cos(2.0 * angle) * sin(d * 0.8 - uTime * 1.1) * smoothstep(2.0, 6.5, d) * exp(-d * 0.042);
    pos.y += funnel + gw;
    vDist = d;
    vWave = gw;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const SPACETIME_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;
  varying float vDist;
  varying float vWave;
  void main() {
    float fade = smoothstep(24.0, 4.0, vDist) * smoothstep(1.1, 2.8, vDist);
    float pulse = 0.5 + 0.5 * clamp(vWave * 4.0, -1.0, 1.0);
    vec3 col = mix(vec3(0.30, 0.60, 0.98), vec3(0.96, 0.79, 0.44), smoothstep(8.5, 2.2, vDist) * 0.82 + pulse * 0.22);
    gl_FragColor = vec4(col, clamp(fade * uOpacity, 0.0, 0.9));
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
    float falloff = smoothstep(1.0, 0.05, length(centered));
    float n = fbm(vUv * 3.4 + vec2(uTime * 0.018, -uTime * 0.012));
    vec3 col = mix(uColorA, uColorB, n);
    float alpha = falloff * falloff * smoothstep(0.28, 0.85, n) * uAlpha;
    gl_FragColor = vec4(col, alpha);
  }
`;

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
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x03050b, 0.011);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 160);
    camera.position.set(0, 1.9, 12.2);

    const disposables: Array<{ dispose: () => void }> = [];

    // ─── 1. Soft Volumetric Deep-Field Nebula Planes ───────────────────
    const nebulaConfigs = [
      { pos: [-7.5, 4.2, -26], scale: [34, 20, 1], rotZ: 0.35, colA: '#16386e', colB: '#3a6db8', alpha: 0.34 },
      { pos: [6.8, -1.8, -24], scale: [30, 18, 1], rotZ: -0.22, colA: '#5e3716', colB: '#c28435', alpha: 0.24 },
      { pos: [0, 2.0, -34], scale: [46, 24, 1], rotZ: 0.14, colA: '#1c2052', colB: '#2a5a96', alpha: 0.28 },
    ];
    const nebulaUniforms: Array<{ uTime: { value: number } }> = [];
    nebulaConfigs.forEach((cfg) => {
      const geo = new THREE.PlaneGeometry(1, 1);
      const u = {
        uTime: { value: Math.random() * 10 },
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

    // ─── 2. Spectral Deep-Field Starfield + Milky Way Band ────────────
    const starCount = 3800;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const starSizes = new Float32Array(starCount);
    const starPhases = new Float32Array(starCount);

    const palette = [
      new THREE.Color('#c8e4ff'), // O/B blue-white
      new THREE.Color('#f4f8ff'), // A crisp white
      new THREE.Color('#fff2d4'), // F/G pale gold
      new THREE.Color('#f5ca7a'), // K warm amber
      new THREE.Color('#80c0ff'), // cyan young star
    ];

    for (let i = 0; i < starCount; i++) {
      const isBand = i < 1400;
      const r = isBand ? 14 + Math.random() * 44 : 12 + Math.random() * 58;
      const theta = Math.random() * Math.PI * 2;
      if (isBand) {
        // Diagonal galactic plane cluster
        const x = Math.cos(theta) * r;
        const z = Math.sin(theta) * r - 12;
        const y = (Math.random() - 0.5) * 6.5 + x * 0.28;
        starPositions[i * 3] = x;
        starPositions[i * 3 + 1] = y;
        starPositions[i * 3 + 2] = z;
      } else {
        const phi = Math.acos(2 * Math.random() - 1);
        starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        starPositions[i * 3 + 1] = r * Math.cos(phi) * 0.85;
        starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 8;
      }

      const c = palette[Math.floor(Math.random() * palette.length)];
      const brightness = 0.72 + Math.random() * 0.28;
      starColors[i * 3] = c.r * brightness;
      starColors[i * 3 + 1] = c.g * brightness;
      starColors[i * 3 + 2] = c.b * brightness;

      starSizes[i] =
        Math.random() < 0.06 ? 2.1 + Math.random() * 2.2 : 0.7 + Math.random() * 1.45;
      starPhases[i] = Math.random();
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

    // ─── 3. Relativistic Black Hole & Gravitational Lensing Core ──────
    const cosmicCore = new THREE.Group();
    const initialWide = width >= 1024;
    // Place core gracefully behind the open right-center sky away from Hero subtitle copy
    cosmicCore.position.set(initialWide ? 2.65 : 0.0, initialWide ? 1.15 : 1.7, -5.6);
    scene.add(cosmicCore);

    // Event Horizon shadow
    const horizonGeo = new THREE.SphereGeometry(1.38, 48, 48);
    const horizonMat = new THREE.MeshBasicMaterial({ color: 0x020308 });
    cosmicCore.add(new THREE.Mesh(horizonGeo, horizonMat));
    disposables.push(horizonGeo, horizonMat);

    // Photon Sphere Fresnel Rim (feathers cleanly to 0 at silhouette edge)
    const photonGeo = new THREE.SphereGeometry(1.78, 48, 48);
    const photonMat = new THREE.ShaderMaterial({
      uniforms: { uOpacity: { value: 0.9 } },
      vertexShader: PHOTON_VERTEX_SHADER,
      fragmentShader: PHOTON_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    cosmicCore.add(new THREE.Mesh(photonGeo, photonMat));
    disposables.push(photonGeo, photonMat);

    // Primary Tilted Accretion Disk
    const diskGeo = new THREE.RingGeometry(1.4, 5.4, 128, 32);
    const diskMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.85 },
        uInnerR: { value: 1.4 },
        uOuterR: { value: 5.4 },
      },
      vertexShader: ACCRETION_VERTEX_SHADER,
      fragmentShader: ACCRETION_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const diskMesh = new THREE.Mesh(diskGeo, diskMat);
    diskMesh.rotation.x = Math.PI * 0.42;
    diskMesh.rotation.y = -0.24;
    cosmicCore.add(diskMesh);
    disposables.push(diskGeo, diskMat);

    // Vertical Lensed Einstein Ring Arc (uses matching uInnerR/uOuterR so outer edge feathers to 0)
    const lensGeo = new THREE.RingGeometry(1.44, 3.05, 96, 12);
    const lensMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 1.7 },
        uOpacity: { value: 0.48 },
        uInnerR: { value: 1.44 },
        uOuterR: { value: 3.05 },
      },
      vertexShader: ACCRETION_VERTEX_SHADER,
      fragmentShader: ACCRETION_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const lensMesh = new THREE.Mesh(lensGeo, lensMat);
    lensMesh.rotation.z = 0.24;
    cosmicCore.add(lensMesh);
    disposables.push(lensGeo, lensMat);

    // Keplerian Accretion Particle Stream
    const orbitCount = 1450;
    const orbitPos = new Float32Array(orbitCount * 3);
    const orbitCol = new Float32Array(orbitCount * 3);
    const orbitSize = new Float32Array(orbitCount);
    const orbitPhase = new Float32Array(orbitCount);

    for (let i = 0; i < orbitCount; i++) {
      const r = 1.65 + Math.pow(Math.random(), 1.2) * 4.8;
      const a = Math.random() * Math.PI * 2;
      const spreadY = (Math.random() - 0.5) * (0.1 + (r - 1.5) * 0.09);
      orbitPos[i * 3] = Math.cos(a) * r;
      orbitPos[i * 3 + 1] = spreadY;
      orbitPos[i * 3 + 2] = Math.sin(a) * r;

      const t = (r - 1.65) / 4.8;
      const c = new THREE.Color().lerpColors(
        new THREE.Color('#ffebc2'),
        t < 0.62 ? new THREE.Color('#eaa244') : new THREE.Color('#70baff'),
        Math.min(1, t * 1.15)
      );
      orbitCol[i * 3] = c.r;
      orbitCol[i * 3 + 1] = c.g;
      orbitCol[i * 3 + 2] = c.b;
      orbitSize[i] = 0.65 + Math.random() * 1.45;
      orbitPhase[i] = Math.random();
    }
    const orbitGeo = new THREE.BufferGeometry();
    orbitGeo.setAttribute('position', new THREE.BufferAttribute(orbitPos, 3));
    orbitGeo.setAttribute('aColor', new THREE.BufferAttribute(orbitCol, 3));
    orbitGeo.setAttribute('aSize', new THREE.BufferAttribute(orbitSize, 1));
    orbitGeo.setAttribute('aPhase', new THREE.BufferAttribute(orbitPhase, 1));

    const orbitMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
      },
      vertexShader: STAR_VERTEX_SHADER,
      fragmentShader: STAR_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const orbitPoints = new THREE.Points(orbitGeo, orbitMat);
    orbitPoints.rotation.x = -0.14;
    orbitPoints.rotation.z = -0.22;
    cosmicCore.add(orbitPoints);
    disposables.push(orbitGeo, orbitMat);

    // Subtle Teleparallel Torsion Rings
    const ringGroup = new THREE.Group();
    [5.2, 6.45, 7.9].forEach((radius, idx) => {
      const geo = new THREE.TorusGeometry(radius, 0.015, 8, 128);
      const mat = new THREE.MeshBasicMaterial({
        color: idx % 2 === 0 ? 0xf2cb7c : 0x6cbaff,
        transparent: true,
        opacity: idx === 0 ? 0.24 : 0.14,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = Math.PI * 0.43 + idx * 0.24;
      mesh.rotation.y = idx * 0.5 - 0.25;
      ringGroup.add(mesh);
      disposables.push(geo, mat);
    });
    cosmicCore.add(ringGroup);

    // ─── 4. Warped Spacetime Curvature & GW Ripple Grid ───────────────
    const gridGeo = new THREE.PlaneGeometry(46, 46, 68, 68);
    gridGeo.rotateX(-Math.PI / 2);
    const gridMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.42 },
      },
      vertexShader: SPACETIME_VERTEX_SHADER,
      fragmentShader: SPACETIME_FRAGMENT_SHADER,
      wireframe: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const spacetimeGrid = new THREE.Mesh(gridGeo, gridMat);
    spacetimeGrid.position.set(initialWide ? 1.2 : 0, -2.35, -3.2);
    scene.add(spacetimeGrid);
    disposables.push(gridGeo, gridMat);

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
      orbitMat.uniforms.uPixelRatio.value = pr;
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

      pointer.x += (pointer.targetX - pointer.x) * (animateActive ? 0.05 : 0.14);
      pointer.y += (pointer.targetY - pointer.y) * (animateActive ? 0.05 : 0.14);
      scrollProgress += (targetScroll - scrollProgress) * 0.06;

      const isWide = window.innerWidth >= 1024;
      const heroX = isWide ? 2.65 : 0.0;
      const s = scrollProgress;

      starMat.uniforms.uTime.value = elapsed;
      orbitMat.uniforms.uTime.value = elapsed;
      diskMat.uniforms.uTime.value = elapsed;
      lensMat.uniforms.uTime.value = elapsed + 1.7;
      gridMat.uniforms.uTime.value = elapsed;
      nebulaUniforms.forEach((u) => {
        u.uTime.value = elapsed;
      });

      // Keep Hero dramatic while gracefully dimming the black hole behind dense reading sections
      const fadeForReading = THREE.MathUtils.lerp(1.0, 0.22, Math.min(1, Math.max(0, (s - 0.04) / 0.22)));
      const endLift = THREE.MathUtils.lerp(0.0, 0.18, Math.min(1, Math.max(0, (s - 0.84) / 0.16)));
      const coreOpacity = Math.min(1, fadeForReading + endLift);

      diskMat.uniforms.uOpacity.value = 0.85 * coreOpacity;
      lensMat.uniforms.uOpacity.value = 0.44 * coreOpacity;
      photonMat.uniforms.uOpacity.value = 0.88 * coreOpacity;
      gridMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(0.28, 0.1, s) + (s > 0.82 ? 0.06 : 0);

      cosmicCore.position.x = THREE.MathUtils.lerp(heroX, isWide ? -4.2 : 0.0, Math.sin(s * Math.PI));
      cosmicCore.position.y = THREE.MathUtils.lerp(isWide ? 1.15 : 1.7, 2.2, s * 0.7);
      cosmicCore.position.z = THREE.MathUtils.lerp(-5.6, -11.5, s);
      cosmicCore.scale.setScalar(THREE.MathUtils.lerp(isWide ? 1.0 : 0.65, 0.82, s));

      orbitPoints.rotation.y = elapsed * 0.18 + s * 1.45;
      ringGroup.rotation.y = -elapsed * 0.07 + s * 0.85;
      ringGroup.rotation.z = elapsed * 0.032;

      starField.rotation.y = elapsed * 0.014 + s * 0.42 + pointer.x * 0.045;
      starField.rotation.x = pointer.y * 0.03 + s * 0.18;

      spacetimeGrid.position.z = THREE.MathUtils.lerp(-3.2, -5.2, s);
      spacetimeGrid.position.y = THREE.MathUtils.lerp(-2.35, -3.4, Math.min(1, s * 1.4));
      spacetimeGrid.rotation.z = Math.sin(elapsed * 0.2) * 0.02 + pointer.x * 0.022;

      camera.position.x = pointer.x * 1.05 + Math.sin(s * Math.PI * 1.5) * 1.15;
      camera.position.y = THREE.MathUtils.lerp(1.9, 3.6, s) + pointer.y * 0.58;
      camera.position.z = THREE.MathUtils.lerp(12.2, 16.0, s);
      camera.lookAt(
        THREE.MathUtils.lerp(isWide ? 0.4 : 0, 0, Math.min(1, s * 2.5)),
        THREE.MathUtils.lerp(0.15, -0.35, s),
        -2.2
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
            'radial-gradient(circle at 52% 42%, transparent 32%, rgba(3, 5, 11, 0.44) 100%)',
        }}
      />
    </div>
  );
}
