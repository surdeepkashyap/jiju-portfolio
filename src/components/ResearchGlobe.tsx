import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLOBE_PINS } from '../data/cvData';
import type { GlobePin } from '../types/cv';

interface ResearchGlobeProps {
  selectedPinId: string;
  onSelectPin: (pin: GlobePin) => void;
  motionEnabled: boolean;
}

// Simplified accurate continental outlines [lng, lat] for crisp dark-observatory globe rendering
const CONTINENTS: Array<Array<[number, number]>> = [
  // Europe & Eurasia (main landmass)
  [
    [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54], [10, 58], [5, 61], [10, 65],
    [20, 70], [32, 69], [42, 67], [58, 70], [72, 72], [95, 75], [125, 73], [150, 70], [175, 67],
    [168, 60], [155, 58], [141, 53], [135, 44], [129, 35], [121, 40], [118, 38], [122, 31],
    [119, 23], [109, 20], [109, 12], [103, 10], [100, 14], [103, 2], [100, 6], [96, 16], [90, 22],
    [85, 20], [80, 13], [77, 8], [72, 19], [68, 24], [61, 25], [56, 27], [49, 29], [43, 13],
    [39, 21], [34, 29], [35, 33], [36, 36], [28, 37], [26, 40], [22, 37], [16, 40], [12, 42],
    [8, 44], [3, 42], [-2, 36], [-9, 37],
  ],
  // Scandinavia peninsula refinement
  [[11, 58], [15, 56], [18, 60], [21, 65], [27, 68], [24, 61], [16, 56], [11, 58]],
  // UK & Ireland
  [[-5, 50], [1, 51], [0, 54], [-3, 58], [-6, 55], [-5, 50]],
  // Japan
  [[130, 31], [136, 34], [141, 36], [142, 41], [145, 44], [140, 42], [136, 36], [130, 33], [130, 31]],
  // Africa
  [
    [-17, 15], [-16, 22], [-10, 30], [-6, 35], [10, 37], [12, 33], [24, 32], [32, 31],
    [34, 27], [42, 12], [51, 12], [44, 2], [40, -10], [35, -24], [28, -33], [18, -34],
    [14, -22], [12, -6], [8, 4], [-5, 5], [-13, 9], [-17, 15],
  ],
  // Australia
  [
    [114, -22], [122, -18], [131, -12], [136, -15], [142, -11], [150, -22], [153, -28],
    [149, -37], [140, -37], [130, -32], [115, -34], [114, -22],
  ],
  // North America
  [
    [-165, 65], [-145, 70], [-120, 69], [-95, 68], [-80, 62], [-64, 58], [-55, 48],
    [-70, 42], [-76, 35], [-81, 25], [-90, 29], [-97, 26], [-95, 19], [-88, 16], [-80, 9],
    [-85, 10], [-95, 16], [-108, 24], [-117, 32], [-124, 42], [-128, 52], [-140, 60], [-162, 58], [-165, 65],
  ],
  // South America
  [
    [-78, 9], [-68, 11], [-58, 7], [-50, 0], [-36, -6], [-39, -15], [-43, -23],
    [-53, -34], [-65, -43], [-68, -55], [-74, -46], [-71, -30], [-72, -16], [-81, -5], [-78, 9],
  ],
];

function createGlobeTexture(): THREE.CanvasTexture {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Deep cosmic ocean base
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#070e1d');
  grad.addColorStop(0.5, '#050a16');
  grad.addColorStop(1, '#070e1d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle celestial graticule
  ctx.strokeStyle = 'rgba(114, 184, 255, 0.12)';
  ctx.lineWidth = 1;
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = ((90 - lat) / 180) * height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  for (let lng = -180; lng <= 180; lng += 15) {
    const x = ((lng + 180) / 360) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  // Equator highlight
  ctx.strokeStyle = 'rgba(240, 200, 120, 0.18)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, height / 2);
  ctx.lineTo(width, height / 2);
  ctx.stroke();

  const toXY = (lng: number, lat: number): [number, number] => [
    ((lng + 180) / 360) * width,
    ((90 - lat) / 180) * height,
  ];

  // Continents filled subtly + glowing shoreline stroke
  CONTINENTS.forEach((poly) => {
    ctx.beginPath();
    poly.forEach(([lng, lat], i) => {
      const [x, y] = toXY(lng, lat);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(130, 168, 224, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(165, 205, 255, 0.42)';
    ctx.lineWidth = 2.0;
    ctx.stroke();
  });

  // Subtle highlight glow around India & East Asia research corridor
  const [indX, indY] = toXY(78.5, 19);
  const rad1 = ctx.createRadialGradient(indX, indY, 2, indX, indY, 120);
  rad1.addColorStop(0, 'rgba(240, 200, 120, 0.22)');
  rad1.addColorStop(1, 'rgba(240, 200, 120, 0)');
  ctx.fillStyle = rad1;
  ctx.fillRect(0, 0, width, height);

  const [cnX, cnY] = toXY(117.2, 31.8);
  const rad2 = ctx.createRadialGradient(cnX, cnY, 2, cnX, cnY, 95);
  rad2.addColorStop(0, 'rgba(114, 184, 255, 0.22)');
  rad2.addColorStop(1, 'rgba(114, 184, 255, 0)');
  ctx.fillStyle = rad2;
  ctx.fillRect(0, 0, width, height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function latLngToVec3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

const ATMOSPHERE_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ATMOSPHERE_FRAG = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    float ndv = dot(normalize(vNormal), normalize(vViewPos));
    // On a BackSide shell slightly larger than the planet, ndv is ~0 at the outer limb
    // and negative toward the planet surface, so abs(ndv) smoothly fades to 0 at the outer edge.
    float rim = clamp(abs(ndv) * 1.9, 0.0, 1.0);
    float glow = pow(rim, 3.6);
    vec3 col = mix(vec3(0.28, 0.62, 1.0), vec3(0.95, 0.78, 0.44), smoothstep(0.55, 1.0, rim) * 0.45);
    gl_FragColor = vec4(col, glow * 0.58);
  }
`;

export function ResearchGlobe({
  selectedPinId,
  onSelectPin,
  motionEnabled,
}: ResearchGlobeProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef(selectedPinId);
  const motionRef = useRef(motionEnabled);
  const [projectedPins, setProjectedPins] = useState<
    Array<{ pin: GlobePin; x: number; y: number; visible: boolean }>
  >([]);
  const targetRotRef = useRef({ y: -1.15, x: 0.45 });

  useEffect(() => {
    selectedRef.current = selectedPinId;
    const found = GLOBE_PINS.find((p) => p.id === selectedPinId);
    if (found) {
      // Smoothly rotate globe to face the selected pin
      const phi = (found.lng + 90) * (Math.PI / 180);
      targetRotRef.current.y = -phi;
      targetRotRef.current.x = THREE.MathUtils.clamp(found.lat * (Math.PI / 180) * 0.75, -0.55, 0.95);
    }
  }, [selectedPinId]);

  useEffect(() => {
    motionRef.current = motionEnabled;
  }, [motionEnabled]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 440;
    const height = container.clientHeight || 420;
    const radius = 1.62;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 40);
    camera.position.set(0, 0, 4.9);

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // Default angle centered gracefully over Eurasia (India, China, Europe, Africa, SE Asia)
    const initialPin = GLOBE_PINS[0];
    globeGroup.rotation.y = -((initialPin.lng - 25 + 90) * (Math.PI / 180));
    globeGroup.rotation.x = 0.44;
    targetRotRef.current = { y: globeGroup.rotation.y, x: globeGroup.rotation.x };

    const disposables: Array<{ dispose: () => void }> = [];

    // Main Globe Sphere
    const texture = createGlobeTexture();
    const sphereGeo = new THREE.SphereGeometry(radius, 64, 64);
    const sphereMat = new THREE.MeshBasicMaterial({ map: texture });
    const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
    globeGroup.add(sphereMesh);
    disposables.push(texture, sphereGeo, sphereMat);

    // Atmospheric Fresnel Glow
    const atmoGeo = new THREE.SphereGeometry(radius * 1.14, 48, 48);
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: ATMOSPHERE_VERT,
      fragmentShader: ATMOSPHERE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    scene.add(atmoMesh);
    disposables.push(atmoGeo, atmoMat);

    // Outer orbital ring for cosmological feel
    const orbitGeo = new THREE.TorusGeometry(radius * 1.24, 0.004, 8, 128);
    const orbitMat = new THREE.MeshBasicMaterial({
      color: 0xf0c878,
      transparent: true,
      opacity: 0.25,
    });
    const orbitRing = new THREE.Mesh(orbitGeo, orbitMat);
    orbitRing.rotation.x = Math.PI * 0.41;
    orbitRing.rotation.y = 0.28;
    scene.add(orbitRing);
    disposables.push(orbitGeo, orbitMat);

    // Great-circle geodesic flight arcs radiating from Hyderabad (India hub)
    const origin = latLngToVec3(17.385, 78.4867, radius);
    const arcTargets = GLOBE_PINS.filter(
      (p) => p.kind === 'current' || p.kind === 'international'
    );

    const pulseDots: Array<{ curve: THREE.QuadraticBezierCurve3; mesh: THREE.Mesh; offset: number }> = [];

    arcTargets.forEach((target, idx) => {
      const dest = latLngToVec3(target.lat, target.lng, radius);
      const mid = origin.clone().add(dest).multiplyScalar(0.5);
      const dist = origin.distanceTo(dest);
      mid.normalize().multiplyScalar(radius + Math.min(0.68, dist * 0.32));

      const curve = new THREE.QuadraticBezierCurve3(origin, mid, dest);
      const pts = curve.getPoints(48);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const isCurrent = target.kind === 'current';
      const lineMat = new THREE.LineBasicMaterial({
        color: isCurrent ? 0xf5d08a : 0x72b8ff,
        transparent: true,
        opacity: isCurrent ? 0.72 : 0.45,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      globeGroup.add(line);
      disposables.push(lineGeo, lineMat);

      // Travelling photon packet along geodesic
      const packetGeo = new THREE.SphereGeometry(isCurrent ? 0.028 : 0.02, 10, 10);
      const packetMat = new THREE.MeshBasicMaterial({
        color: isCurrent ? 0xfff3d4 : 0x9ed1ff,
      });
      const packet = new THREE.Mesh(packetGeo, packetMat);
      globeGroup.add(packet);
      disposables.push(packetGeo, packetMat);
      pulseDots.push({ curve, mesh: packet, offset: idx * 0.17 });
    });

    // Pin dot meshes on globe surface
    const pinVectors = new Map<string, THREE.Vector3>();
    GLOBE_PINS.forEach((pin) => {
      const v = latLngToVec3(pin.lat, pin.lng, radius + 0.018);
      pinVectors.set(pin.id, v);
      const dotColor =
        pin.kind === 'current'
          ? 0xf5d08a
          : pin.kind === 'international'
          ? 0x72b8ff
          : pin.kind === 'academic'
          ? 0xffe4ad
          : 0x98b4dc;
      const dotGeo = new THREE.SphereGeometry(pin.kind === 'current' ? 0.04 : 0.028, 12, 12);
      const dotMat = new THREE.MeshBasicMaterial({ color: dotColor });
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.position.copy(v);
      globeGroup.add(dot);
      disposables.push(dotGeo, dotMat);
    });

    // Drag rotation interaction
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;

    const onDown = (e: PointerEvent) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetRotRef.current.y += dx * 0.008;
      targetRotRef.current.x = THREE.MathUtils.clamp(
        targetRotRef.current.x + dy * 0.006,
        -0.8,
        1.1
      );
    };
    const onUp = () => {
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      const w = container.clientWidth || 440;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const tempWorld = new THREE.Vector3();
    const tempNdc = new THREE.Vector3();
    let raf = 0;
    let t = 0;
    let lastTs = performance.now();
    let frameSkip = 0;

    const loop = (now: number) => {
      const dt = Math.min((now - lastTs) * 0.001, 0.05);
      lastTs = now;
      if (motionRef.current) {
        t += dt;
        if (!isDragging) {
          targetRotRef.current.y += dt * 0.035;
        }
      }

      globeGroup.rotation.y += (targetRotRef.current.y - globeGroup.rotation.y) * 0.08;
      globeGroup.rotation.x += (targetRotRef.current.x - globeGroup.rotation.x) * 0.08;
      orbitRing.rotation.z = t * 0.08;

      pulseDots.forEach(({ curve, mesh, offset }) => {
        const u = (t * 0.24 + offset) % 1;
        curve.getPoint(u, mesh.position);
      });

      renderer.render(scene, camera);

      // Update projected pin buttons every 2 frames for silky performance
      frameSkip = (frameSkip + 1) % 2;
      if (frameSkip === 0) {
        const w = container.clientWidth || 440;
        const h = container.clientHeight || 420;
        const camDir = camera.position.clone().normalize();
        const nextPins = GLOBE_PINS.map((pin) => {
          const local = pinVectors.get(pin.id)!;
          tempWorld.copy(local).applyEuler(globeGroup.rotation);
          const dotFacing = tempWorld.clone().normalize().dot(camDir);
          tempNdc.copy(tempWorld).project(camera);
          return {
            pin,
            x: (tempNdc.x * 0.5 + 0.5) * w,
            y: (-tempNdc.y * 0.5 + 0.5) * h,
            visible: dotFacing > 0.14,
          };
        });
        setProjectedPins(nextPins);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    };
  }, []);

  const activePin = GLOBE_PINS.find((p) => p.id === selectedPinId) ?? GLOBE_PINS[0];

  return (
    <div className="relative flex flex-col items-center">
      <div
        ref={mountRef}
        className="relative w-full h-[360px] sm:h-[420px] select-none touch-none"
        aria-label="Interactive 3D globe of Dr. Sai Swagat Mishra's global research presence"
      >
        {projectedPins.map(({ pin, x, y, visible }) => {
          if (!visible) return null;
          const isSelected = pin.id === selectedPinId;
          const isCurrent = pin.kind === 'current';
          const isIntl = pin.kind === 'international';
          return (
            <button
              key={pin.id}
              type="button"
              onClick={() => onSelectPin(pin)}
              style={{ transform: `translate(${x}px, ${y}px) translate(-50%, -50%)` }}
              className={`absolute left-0 top-0 group focus:outline-none z-10`}
              title={`${pin.city}, ${pin.country} — ${pin.title}`}
              aria-label={`${pin.city}, ${pin.country}: ${pin.title}`}
            >
              <span
                className={`block rounded-full transition-all duration-200 ${
                  isSelected
                    ? 'w-4 h-4 ring-4 ring-gold-400/35 bg-gold-300 shadow-[0_0_16px_rgba(240,200,120,0.95)]'
                    : isCurrent
                    ? 'w-3 h-3 bg-gold-400 ring-2 ring-gold-400/30 hover:scale-125'
                    : isIntl
                    ? 'w-2.5 h-2.5 bg-cosmos-400 ring-2 ring-cosmos-400/30 hover:scale-125'
                    : 'w-2 h-2 bg-starlight/80 hover:scale-125'
                }`}
              />
              {(isSelected || isCurrent) && (
                <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-6 whitespace-nowrap font-mono text-[9.5px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-obsidian/90 text-gold-300 border border-gold-400/30 shadow">
                  {pin.city}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Pin Readout Bar */}
      <div className="w-full cosmic-panel rounded-xl px-4 py-3.5 mt-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                activePin.kind === 'current'
                  ? 'bg-gold-400'
                  : activePin.kind === 'international'
                  ? 'bg-cosmos-400'
                  : 'bg-starlight/80'
              }`}
            />
            <span className="font-mono text-[11px] uppercase tracking-widest text-gold-300">
              {activePin.city}, {activePin.country}
            </span>
            <span className="text-[11px] font-mono text-nebula/80">· {activePin.date}</span>
          </div>
          <p className="text-sm font-medium text-starlight mt-0.5">{activePin.title}</p>
          <p className="text-xs text-nebula">{activePin.subtitle}</p>
        </div>
        <span className="font-mono text-[10px] tracking-widest uppercase text-nebula/70">
          Drag globe to orbit
        </span>
      </div>

      {/* Quick location chips */}
      <div className="w-full flex flex-wrap gap-1.5 mt-3 justify-center">
        {GLOBE_PINS.filter((p) =>
          ['current', 'international', 'academic'].includes(p.kind)
        ).map((pin) => {
          const active = pin.id === selectedPinId;
          return (
            <button
              key={pin.id}
              type="button"
              onClick={() => onSelectPin(pin)}
              className={`font-mono text-[10.5px] px-2.5 py-1 rounded-full border transition-all ${
                active
                  ? 'border-gold-400/60 bg-gold-400/15 text-gold-300'
                  : 'border-white/10 bg-white/[0.03] text-nebula hover:border-white/25 hover:text-starlight'
              }`}
            >
              {pin.city}
            </button>
          );
        })}
      </div>
    </div>
  );
}
