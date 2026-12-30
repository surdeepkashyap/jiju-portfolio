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

    // Subtle logarithmic two-arm luminous dust veil beneath the discrete spiral stars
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
  varying float vDist;
  varying float vWave;
  varying float vFunnel;
  void main() {
    vec3 pos = position;
    float d = length(pos.xz);
    // Deep relativistic gravity well funnel + propagating quadrupole gravitational waves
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
    vec3 brightGold = vec3(0.97, 0.80, 0.46);
    vec3 col = mix(deepCyan, brightGold, goldWeight);
    // Slightly boost brightness right along the gravity-well rim and GW wave crests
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
    scene.fog = new THREE.FogExp2(0x03050b, 0.0095);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 180);
    camera.position.set(0, 2.2, 13.8);

    const disposables: Array<{ dispose: () => void }> = [];
    const rand = seededRandom(137035); // fine-structure nod

    // ─── 1. Soft Volumetric Deep-Field Nebula Planes ───────────────────
    const nebulaConfigs = [
      { pos: [-9.0, 5.2, -30], scale: [38, 22, 1], rotZ: 0.28, colA: '#122c5c', colB: '#2d5da6', alpha: 0.28 },
      { pos: [8.5, -2.2, -28], scale: [34, 20, 1], rotZ: -0.22, colA: '#3d1f54', colB: '#7a458f', alpha: 0.18 },
      { pos: [2.0, 3.0, -38], scale: [50, 26, 1], rotZ: 0.12, colA: '#183258', colB: '#8e622b', alpha: 0.2 },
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

    // ─── 2. Deep-Field Twinkling Starfield ─────────────────────────────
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

    // ─── 3. Grand-Design Logarithmic Spiral Galaxy (Hero Centerpiece) ──
    const initialWide = width >= 1024;
    const galaxyGroup = new THREE.Group();
    galaxyGroup.position.set(initialWide ? 2.65 : 0.0, initialWide ? 2.55 : 4.2, initialWide ? -5.8 : -9.0);
    galaxyGroup.rotation.x = 0.98; // dramatic 3/4 tilt
    galaxyGroup.rotation.y = -0.26;
    galaxyGroup.rotation.z = -0.34;
    scene.add(galaxyGroup);

    // Soft glowing volumetric galactic plane & spiral haze
    const corePlaneGeo = new THREE.PlaneGeometry(18.5, 18.5);
    const corePlaneMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.72 },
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

    // 10,500 Spiral Galaxy Stars (Bulge + 2 Primary Arms + 2 Secondary Spurs + Outer Halo)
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
        // Dense warm elliptical galactic bulge
        const r = Math.pow(rand(), 2.2) * 2.35;
        const a = rand() * Math.PI * 2;
        const elev = (rand() - 0.5) * (0.95 * Math.exp(-r * 0.65));
        x = Math.cos(a) * r;
        y = Math.sin(a) * r;
        z = elev;
        color.lerpColors(cBulge, cWarmGold, Math.min(1, r / 2.2));
        gSize[i] = 0.7 + rand() * 1.45;
      } else if (role < 0.88) {
        // 2 primary logarithmic spiral arms + 2 softer secondary spurs
        const isPrimary = rand() < 0.72;
        const armIndex = isPrimary ? (i % 2) : (i % 2) + 0.5;
        const baseAngle = armIndex * Math.PI;
        const r = 0.55 + Math.pow(rand(), 1.38) * (isPrimary ? spiralRadius : spiralRadius * 0.84);
        const twist = Math.log(r + 0.6) * 2.55;
        const scatterScale = (0.14 + r * 0.085) * (isPrimary ? 1.0 : 1.35);
        // Box-Muller-ish Gaussian spread around spiral ridge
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
          // Subtle H-II star-forming rose knots
          color.copy(cH2Pink);
        } else if (t < 0.68) {
          color.lerpColors(cWarmGold, rand() < 0.55 ? cYoungBlue : cCyan, (t - 0.25) / 0.43);
        } else {
          color.lerpColors(cYoungBlue, cOuterViolet, (t - 0.68) / 0.32);
        }
        gSize[i] = rand() < 0.045 ? 1.7 + rand() * 1.4 : 0.5 + rand() * 1.15;
      } else {
        // Diffuse outer globular halo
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
        uOpacity: { value: 0.92 },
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

    // ─── 4. Large-Scale Cosmic Web Filaments (Dark-Matter Skeleton) ───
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
        const d = webNodes[i].distanceTo(webNodes[j]);
        if (d < maxDist) {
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
      color: 0x5f9ce6,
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

    // ─── 5. Relativistic Warped Spacetime Fabric & GW Ripple Grid ──────
    const horizonGeo = new THREE.PlaneGeometry(56, 56, 76, 76);
    horizonGeo.rotateX(-Math.PI / 2);
    const horizonMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.36 },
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

      starMat.uniforms.uTime.value = elapsed;
      galaxyMat.uniforms.uTime.value = elapsed;
      corePlaneMat.uniforms.uTime.value = elapsed;
      webNodeMat.uniforms.uTime.value = elapsed;
      horizonMat.uniforms.uTime.value = elapsed;
      nebulaUniforms.forEach((u) => {
        u.uTime.value = elapsed;
      });

      // Gently soften galaxy brightness once scrolled past Hero so text cards always dominate
      const mobileDim = isWide ? 1.0 : 0.62;
      const fadeForReading = THREE.MathUtils.lerp(1.0, 0.34, Math.min(1, Math.max(0, (s - 0.06) / 0.24)));
      const endLift = THREE.MathUtils.lerp(0.0, 0.18, Math.min(1, Math.max(0, (s - 0.82) / 0.18)));
      const galaxyOpacity = Math.min(1, fadeForReading + endLift) * mobileDim;

      galaxyMat.uniforms.uOpacity.value = 0.88 * galaxyOpacity;
      corePlaneMat.uniforms.uOpacity.value = 0.56 * galaxyOpacity;
      horizonMat.uniforms.uOpacity.value =
        THREE.MathUtils.lerp(0.36, 0.14, s) + (s > 0.82 ? 0.06 : 0);
      webLineMat.opacity = THREE.MathUtils.lerp(0.13, 0.22, Math.sin(s * Math.PI));
      webNodeMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(0.45, 0.68, Math.sin(s * Math.PI));

      // Gentle spacetime fabric drift & parallax tilt under the spiral galaxy
      horizonGrid.position.x = THREE.MathUtils.lerp(isWide ? 1.15 : 0, isWide ? -1.4 : 0, Math.sin(s * Math.PI));
      horizonGrid.position.z = THREE.MathUtils.lerp(-3.5, -5.6, s);
      horizonGrid.position.y = THREE.MathUtils.lerp(-2.35, -3.5, Math.min(1, s * 1.35));
      horizonGrid.rotation.z = Math.sin(elapsed * 0.18) * 0.02 + pointer.x * 0.02;

      // Smooth cosmological drift of the spiral galaxy across scroll
      galaxyGroup.position.x = THREE.MathUtils.lerp(heroX, isWide ? -3.4 : 0.0, Math.sin(s * Math.PI));
      galaxyGroup.position.y = THREE.MathUtils.lerp(heroY, 2.8, s * 0.72);
      galaxyGroup.position.z = THREE.MathUtils.lerp(heroZ, -13.5, s);
      galaxyGroup.scale.setScalar(THREE.MathUtils.lerp(isWide ? 1.02 : 0.82, 1.16, s));

      // Graceful spiral spin + subtle tilt response to mouse
      galaxyPoints.rotation.z = -elapsed * 0.065 - s * 1.1;
      corePlane.rotation.z = -elapsed * 0.055 - s * 0.85;
      galaxyGroup.rotation.x = 0.98 + pointer.y * 0.08 - s * 0.35;
      galaxyGroup.rotation.y = -0.26 + pointer.x * 0.1;

      // Starfield & cosmic web parallax drift
      starField.rotation.y = elapsed * 0.012 + s * 0.38 + pointer.x * 0.04;
      starField.rotation.x = pointer.y * 0.03 + s * 0.14;
      webLines.rotation.y = elapsed * 0.008 + pointer.x * 0.035 + s * 0.22;
      webPoints.rotation.y = webLines.rotation.y;

      // Subtle camera flight through the universe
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
