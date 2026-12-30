import { useMemo, useRef, useState, type MouseEvent } from 'react';
import { Crosshair, RotateCcw, Sparkles, Trash2, X } from 'lucide-react';

// Computes H(z) = H0 * sqrt(Om*(1+z)^3 + (1-Om)*(1+z)^(3*(1+w0))) for flat wCDM
function hubbleOfZ(z: number, h0: number, om: number, w0: number): number {
  const zp1 = 1 + z;
  const matter = om * Math.pow(zp1, 3);
  const de = (1 - om) * Math.pow(zp1, 3 * (1 + w0));
  return h0 * Math.sqrt(Math.max(0.0001, matter + de));
}

function decelerationQ(z: number, om: number, w0: number): number {
  const zp1 = 1 + z;
  const matter = om * Math.pow(zp1, 3);
  const de = (1 - om) * Math.pow(zp1, 3 * (1 + w0));
  const e2 = Math.max(0.0001, matter + de);
  return 0.5 * (matter + de * (1 + 3 * w0)) / e2;
}

interface PlanePoint {
  z: number;
  planeY: number;
}

interface PinnedPoint extends PlanePoint {
  id: number;
}

// SVG plot geometry
const W = 560;
const H = 250;
const PAD_L = 52;
const PAD_R = 18;
const PAD_T = 22;
const PAD_B = 38;
const PLOT_W = W - PAD_L - PAD_R;
const PLOT_H = H - PAD_T - PAD_B;
const Z_MIN = 0;
const Z_MAX = 2.4;
const Y_MIN = 56;
const Y_MAX = 104;

const PRESET_REDSHIFTS = [0.0, 0.51, 0.93, 1.49, 2.0, 2.33];

const xOf = (z: number) => PAD_L + ((z - Z_MIN) / (Z_MAX - Z_MIN)) * PLOT_W;
const yOf = (val: number) => PAD_T + PLOT_H - ((val - Y_MIN) / (Y_MAX - Y_MIN)) * PLOT_H;

export function ExpansionExplorer() {
  const [h0, setH0] = useState(70.2);
  const [om, setOm] = useState(0.305);
  const [w0, setW0] = useState(-0.92);
  const [hoverPoint, setHoverPoint] = useState<PlanePoint | null>(null);
  const [pinnedPoints, setPinnedPoints] = useState<PinnedPoint[]>([]);
  const [activePinId, setActivePinId] = useState<number | null>(null);
  const nextIdRef = useRef(1);
  const svgRef = useRef<SVGSVGElement>(null);

  const zValues = useMemo(() => {
    const arr: number[] = [];
    for (let i = 0; i <= 60; i++) {
      arr.push((i / 60) * Z_MAX);
    }
    return arr;
  }, []);

  const lcdmPath = useMemo(() => {
    return zValues
      .map((z, idx) => {
        const yVal = hubbleOfZ(z, 67.4, 0.315, -1.0) / (1 + z);
        return `${idx === 0 ? 'M' : 'L'} ${xOf(z).toFixed(1)} ${yOf(yVal).toFixed(1)}`;
      })
      .join(' ');
  }, [zValues]);

  const modelPath = useMemo(() => {
    return zValues
      .map((z, idx) => {
        const yVal = hubbleOfZ(z, h0, om, w0) / (1 + z);
        return `${idx === 0 ? 'M' : 'L'} ${xOf(z).toFixed(1)} ${yOf(yVal).toFixed(1)}`;
      })
      .join(' ');
  }, [zValues, h0, om, w0]);

  const resetToPlanck = () => {
    setH0(67.4);
    setOm(0.315);
    setW0(-1.0);
  };

  // Convert pointer coordinates cleanly into SVG data space (z, H(z)/(1+z))
  const getPlanePoint = (e: MouseEvent<SVGSVGElement>): PlanePoint | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const svgX = ((e.clientX - rect.left) / rect.width) * W;
    const svgY = ((e.clientY - rect.top) / rect.height) * H;
    if (svgX < PAD_L || svgX > W - PAD_R || svgY < PAD_T || svgY > H - PAD_B) {
      return null;
    }
    const z = Z_MIN + ((svgX - PAD_L) / PLOT_W) * (Z_MAX - Z_MIN);
    const planeY = Y_MIN + ((PAD_T + PLOT_H - svgY) / PLOT_H) * (Y_MAX - Y_MIN);
    return {
      z: Math.min(Z_MAX, Math.max(Z_MIN, z)),
      planeY: Math.min(Y_MAX, Math.max(Y_MIN, planeY)),
    };
  };

  const handleSvgMouseMove = (e: MouseEvent<SVGSVGElement>) => {
    setHoverPoint(getPlanePoint(e));
  };

  const handleSvgMouseLeave = () => {
    setHoverPoint(null);
  };

  const addPin = (pt: PlanePoint) => {
    const id = nextIdRef.current++;
    setPinnedPoints((prev) => {
      const next = [...prev, { ...pt, id }];
      return next.length > 5 ? next.slice(next.length - 5) : next;
    });
    setActivePinId(id);
  };

  const handleSvgClick = (e: MouseEvent<SVGSVGElement>) => {
    const pt = getPlanePoint(e);
    if (!pt) return;
    addPin(pt);
  };

  const handlePresetZ = (zVal: number) => {
    const modelY = hubbleOfZ(zVal, h0, om, w0) / (1 + zVal);
    addPin({ z: zVal, planeY: Math.min(Y_MAX, Math.max(Y_MIN, modelY)) });
  };

  const removePin = (id: number) => {
    setPinnedPoints((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (activePinId === id) {
        setActivePinId(next.length ? next[next.length - 1].id : null);
      }
      return next;
    });
  };

  const clearPins = () => {
    setPinnedPoints([]);
    setActivePinId(null);
  };

  // Focus readout: prioritize live hover, otherwise active pinned point
  const activePinned =
    pinnedPoints.find((p) => p.id === activePinId) ??
    pinnedPoints[pinnedPoints.length - 1] ??
    null;
  const readoutPt = hoverPoint ?? activePinned;

  const evalAt = (z: number) => {
    const hModel = hubbleOfZ(z, h0, om, w0);
    const hLcdm = hubbleOfZ(z, 67.4, 0.315, -1.0);
    const yModel = hModel / (1 + z);
    const yLcdm = hLcdm / (1 + z);
    const q = decelerationQ(z, om, w0);
    const delta = hModel - hLcdm;
    const pct = (delta / hLcdm) * 100;
    return { hModel, hLcdm, yModel, yLcdm, q, delta, pct, a: 1 / (1 + z) };
  };

  const hoverEval = hoverPoint ? evalAt(hoverPoint.z) : null;
  const readoutEval = readoutPt ? evalAt(readoutPt.z) : null;

  const tensionDelta = Math.abs(h0 - 67.4);
  const shoesDelta = Math.abs(h0 - 73.04);
  const regime =
    w0 < -1.01
      ? 'Phantom DE (w₀ < −1)'
      : w0 > -0.99
      ? 'Quintessence-like (w₀ > −1)'
      : 'ΛCDM limit (w₀ ≈ −1)';

  // Tooltip SVG positioning (flip left when near right edge)
  const tooltipW = 204;
  const tooltipH = 74;
  const hoverSvgX = hoverPoint ? xOf(hoverPoint.z) : 0;
  const hoverSvgY = hoverPoint ? yOf(hoverPoint.planeY) : 0;
  const tooltipX =
    hoverSvgX + tooltipW + 14 > W - PAD_R ? hoverSvgX - tooltipW - 10 : hoverSvgX + 10;
  const tooltipY = Math.max(
    PAD_T + 4,
    Math.min(H - PAD_B - tooltipH - 4, hoverSvgY - tooltipH / 2)
  );

  return (
    <div className="cosmic-panel rounded-2xl p-5 sm:p-6 reticle-corner">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <div className="inline-flex items-center gap-2 font-mono text-[10.5px] tracking-[0.18em] uppercase text-gold-300 mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            Interactive Friedmann Lab
          </div>
          <h3 className="font-serif text-2xl sm:text-3xl text-starlight leading-tight">
            Expansion History &amp; <span className="italic gold-gradient-text">H₀ Tension</span> Explorer
          </h3>
          <p className="text-xs text-nebula mt-1">
            Hover anywhere for live coordinates or <strong className="text-starlight/90">click any point on the plane</strong> to pin exact{' '}
            <span className="font-mono text-starlight/85">H(z)</span> values (up to 5 pins).
          </p>
        </div>
        <div className="flex items-center gap-2">
          {pinnedPoints.length > 0 && (
            <button
              type="button"
              onClick={clearPins}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] px-3 py-1.5 rounded-full border border-white/15 bg-white/[0.03] text-nebula hover:text-gold-300 hover:border-gold-400/40 transition-colors"
            >
              <Trash2 className="w-3 h-3" />
              Clear Pins ({pinnedPoints.length})
            </button>
          )}
          <button
            type="button"
            onClick={resetToPlanck}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] px-3 py-1.5 rounded-full border border-white/15 bg-white/[0.03] text-nebula hover:text-gold-300 hover:border-gold-400/40 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Planck ΛCDM
          </button>
        </div>
      </div>

      {/* Live Coordinate Telemetry Strip */}
      <div className="mb-3 rounded-xl border border-white/[0.08] bg-void/65 px-3.5 py-2 flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 font-mono text-[10.5px]">
        <div className="inline-flex items-center gap-2 text-nebula">
          <Crosshair className="w-3.5 h-3.5 text-gold-300 shrink-0" />
          {readoutPt && readoutEval ? (
            <span className="text-starlight/90">
              {hoverPoint ? 'CURSOR' : 'PINNED'}:{' '}
              <span className="text-gold-300">z = {readoutPt.z.toFixed(3)}</span> ·{' '}
              <span className="text-cosmos-300">y = {readoutPt.planeY.toFixed(2)}</span> ·{' '}
              <span className="text-nebula">a = {readoutEval.a.toFixed(3)}</span>
            </span>
          ) : (
            <span>Move cursor over the graph or click any point to inspect coordinates</span>
          )}
        </div>
        {readoutEval && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10.5px]">
            <span className="text-gold-300">
              H<sub>wCDM</sub>: <strong>{readoutEval.hModel.toFixed(1)}</strong>
            </span>
            <span className="text-cosmos-300">
              H<sub>ΛCDM</sub>: <strong>{readoutEval.hLcdm.toFixed(1)}</strong>
            </span>
            <span className="text-nebula">
              q(z): <strong className="text-starlight">{readoutEval.q.toFixed(2)}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Interactive SVG Plot */}
      <div className="w-full overflow-hidden rounded-xl bg-void/75 border border-white/[0.08] p-2">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto cursor-crosshair select-none touch-manipulation"
          role="img"
          aria-label="Interactive plot of H(z)/(1+z) expansion rate versus redshift z. Hover to inspect coordinates and click to pin points."
          onMouseMove={handleSvgMouseMove}
          onMouseLeave={handleSvgMouseLeave}
          onClick={handleSvgClick}
        >
          {/* Plot area subtle highlight */}
          <rect
            x={PAD_L}
            y={PAD_T}
            width={PLOT_W}
            height={PLOT_H}
            fill="rgba(114, 184, 255, 0.015)"
          />

          {/* SH0ES local band at z=0 */}
          <rect
            x={PAD_L - 4}
            y={yOf(74.08)}
            width={10}
            height={yOf(72.0) - yOf(74.08)}
            fill="rgba(240, 200, 120, 0.38)"
            stroke="rgba(240, 200, 120, 0.75)"
            strokeWidth="0.8"
            rx={2}
          />
          <text
            x={PAD_L + 11}
            y={yOf(73.1) + 3}
            fill="#f5d08a"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
            opacity="0.92"
          >
            SH₀ES (73.0 ± 1.0)
          </text>

          {/* Grid lines */}
          {[60, 70, 80, 90, 100].map((tick) => (
            <g key={tick}>
              <line
                x1={PAD_L}
                y1={yOf(tick)}
                x2={W - PAD_R}
                y2={yOf(tick)}
                stroke="rgba(154,184,232,0.12)"
                strokeDasharray="3 4"
              />
              <text
                x={PAD_L - 8}
                y={yOf(tick) + 3.5}
                textAnchor="end"
                fill="#8da0c4"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {tick}
              </text>
            </g>
          ))}
          {[0, 0.6, 1.2, 1.8, 2.4].map((zt) => (
            <g key={zt}>
              <line
                x1={xOf(zt)}
                y1={PAD_T}
                x2={xOf(zt)}
                y2={H - PAD_B}
                stroke="rgba(154,184,232,0.08)"
              />
              <text
                x={xOf(zt)}
                y={H - PAD_B + 15}
                textAnchor="middle"
                fill="#8da0c4"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {zt.toFixed(1)}
              </text>
            </g>
          ))}
          <text
            x={PAD_L + PLOT_W / 2}
            y={H - 6}
            textAnchor="middle"
            fill="#9aa8c4"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            Redshift (z)
          </text>
          <text
            transform={`rotate(-90 14 ${PAD_T + PLOT_H / 2})`}
            x={14}
            y={PAD_T + PLOT_H / 2}
            textAnchor="middle"
            fill="#9aa8c4"
            fontSize="9.5"
            fontFamily="JetBrains Mono, monospace"
          >
            H(z)/(1+z) [km/s/Mpc]
          </text>

          {/* Fiducial Planck LCDM Curve */}
          <path
            d={lcdmPath}
            fill="none"
            stroke="#72b8ff"
            strokeWidth="2"
            strokeDasharray="5 4"
            opacity="0.88"
          />

          {/* Interactive wCDM Curve */}
          <path
            d={modelPath}
            fill="none"
            stroke="#f0c878"
            strokeWidth="2.6"
            strokeLinecap="round"
          />

          {/* Local point markers at z = 0 */}
          <circle cx={PAD_L} cy={yOf(67.4)} r={3.5} fill="#72b8ff" />
          <circle cx={PAD_L} cy={yOf(h0)} r={4.5} fill="#f0c878" stroke="#03050b" strokeWidth="1.5" />

          {/* Pinned Points */}
          {pinnedPoints.map((pin, idx) => {
            const ev = evalAt(pin.z);
            const isActive = activePinned?.id === pin.id;
            const px = xOf(pin.z);
            const pyClick = yOf(pin.planeY);
            const pyModel = yOf(Math.min(Y_MAX, Math.max(Y_MIN, ev.yModel)));
            const pyLcdm = yOf(Math.min(Y_MAX, Math.max(Y_MIN, ev.yLcdm)));
            return (
              <g
                key={pin.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePinId(pin.id);
                }}
                className="cursor-pointer"
              >
                <line
                  x1={px}
                  y1={PAD_T}
                  x2={px}
                  y2={H - PAD_B}
                  stroke={isActive ? 'rgba(240, 200, 120, 0.45)' : 'rgba(240, 200, 120, 0.18)'}
                  strokeWidth={isActive ? 1.2 : 0.8}
                  strokeDasharray="2 3"
                />
                {/* Clicked plane marker if user clicked away from curve */}
                {Math.abs(pyClick - pyModel) > 6 && (
                  <g>
                    <line
                      x1={px - 5}
                      y1={pyClick}
                      x2={px + 5}
                      y2={pyClick}
                      stroke="rgba(238, 243, 251, 0.65)"
                      strokeWidth="1"
                    />
                    <line
                      x1={px}
                      y1={pyClick - 5}
                      x2={px}
                      y2={pyClick + 5}
                      stroke="rgba(238, 243, 251, 0.65)"
                      strokeWidth="1"
                    />
                  </g>
                )}
                <circle
                  cx={px}
                  cy={pyLcdm}
                  r={isActive ? 4.5 : 3.2}
                  fill="#72b8ff"
                  stroke="#03050b"
                  strokeWidth="1.2"
                />
                <circle
                  cx={px}
                  cy={pyModel}
                  r={isActive ? 6.5 : 4.5}
                  fill="none"
                  stroke="#fae0aa"
                  strokeWidth={isActive ? 1.4 : 0.9}
                  opacity={isActive ? 0.95 : 0.6}
                />
                <circle
                  cx={px}
                  cy={pyModel}
                  r={isActive ? 3.8 : 2.8}
                  fill="#f0c878"
                  stroke="#03050b"
                  strokeWidth="1.2"
                />
                <text
                  x={px}
                  y={PAD_T + 11}
                  textAnchor="middle"
                  fill={isActive ? '#fae0aa' : '#9aa8c4'}
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight={isActive ? '700' : '400'}
                >
                  P{idx + 1}
                </text>
              </g>
            );
          })}

          {/* Hover Crosshair & Live Tooltip */}
          {hoverPoint && hoverEval && (
            <g className="pointer-events-none">
              {/* Vertical & Horizontal Crosshairs */}
              <line
                x1={hoverSvgX}
                y1={PAD_T}
                x2={hoverSvgX}
                y2={H - PAD_B}
                stroke="rgba(238, 243, 251, 0.35)"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <line
                x1={PAD_L}
                y1={hoverSvgY}
                x2={W - PAD_R}
                y2={hoverSvgY}
                stroke="rgba(238, 243, 251, 0.18)"
                strokeWidth="0.9"
                strokeDasharray="3 4"
              />

              {/* Live curve intersection dots */}
              <circle
                cx={hoverSvgX}
                cy={yOf(Math.min(Y_MAX, Math.max(Y_MIN, hoverEval.yLcdm)))}
                r={4}
                fill="#72b8ff"
                stroke="#03050b"
                strokeWidth="1.4"
              />
              <circle
                cx={hoverSvgX}
                cy={yOf(Math.min(Y_MAX, Math.max(Y_MIN, hoverEval.yModel)))}
                r={4.5}
                fill="#f0c878"
                stroke="#03050b"
                strokeWidth="1.4"
              />
              {/* Cursor dot on plane */}
              <circle
                cx={hoverSvgX}
                cy={hoverSvgY}
                r={2.5}
                fill="#eef3fb"
                opacity="0.8"
              />

              {/* Floating Tooltip Box */}
              <g transform={`translate(${tooltipX}, ${tooltipY})`}>
                <rect
                  width={tooltipW}
                  height={tooltipH}
                  rx={8}
                  fill="rgba(5, 9, 20, 0.94)"
                  stroke="rgba(240, 200, 120, 0.45)"
                  strokeWidth="1"
                />
                <text
                  x={10}
                  y={16}
                  fill="#fae0aa"
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                >
                  z = {hoverPoint.z.toFixed(3)} · y = {hoverPoint.planeY.toFixed(1)}
                </text>
                <text
                  x={10}
                  y={31}
                  fill="#f0c878"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  wCDM: {hoverEval.yModel.toFixed(2)} (H={hoverEval.hModel.toFixed(1)})
                </text>
                <text
                  x={10}
                  y={45}
                  fill="#72b8ff"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  ΛCDM: {hoverEval.yLcdm.toFixed(2)} (H={hoverEval.hLcdm.toFixed(1)})
                </text>
                <text
                  x={10}
                  y={60}
                  fill="#9aa8c4"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Δ={hoverEval.delta >= 0 ? '+' : ''}
                  {hoverEval.delta.toFixed(1)} ({hoverEval.pct >= 0 ? '+' : ''}
                  {hoverEval.pct.toFixed(1)}%) · Click to pin
                </text>
              </g>
            </g>
          )}

          {/* Legend */}
          <g transform={`translate(${W - 188}, 24)`}>
            <line x1={0} y1={0} x2={16} y2={0} stroke="#f0c878" strokeWidth="2.5" />
            <text x={22} y={3.5} fill="#eef3fb" fontSize="10" fontFamily="JetBrains Mono, monospace">
              Your wCDM model
            </text>
            <line x1={0} y1={15} x2={16} y2={15} stroke="#72b8ff" strokeWidth="2" strokeDasharray="4 3" />
            <text x={22} y={18.5} fill="#9aa8c4" fontSize="10" fontFamily="JetBrains Mono, monospace">
              Planck ΛCDM (67.4)
            </text>
          </g>
        </svg>
      </div>

      {/* Quick Preset Redshift Pin Chips */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-[10px] uppercase tracking-wider text-nebula/80 mr-1">
          Quick pin z:
        </span>
        {PRESET_REDSHIFTS.map((zp) => (
          <button
            key={zp}
            type="button"
            onClick={() => handlePresetZ(zp)}
            className="font-mono text-[10.5px] px-2.5 py-0.5 rounded-full border border-white/12 bg-white/[0.03] text-nebula hover:border-gold-400/50 hover:text-gold-300 transition-colors"
          >
            z = {zp.toFixed(zp === 0 ? 0 : 2)}
          </button>
        ))}
      </div>

      {/* Pinned Points Readout Table */}
      {pinnedPoints.length > 0 && (
        <div className="mt-4 rounded-xl border border-gold-400/20 bg-void/70 overflow-x-auto">
          <table className="w-full text-left font-mono text-[11px] min-w-[520px]">
            <thead>
              <tr className="border-b border-white/[0.08] text-nebula/90">
                <th className="py-2 px-3">Pin</th>
                <th className="py-2 px-2">z</th>
                <th className="py-2 px-2">Plane y</th>
                <th className="py-2 px-2 text-gold-300">wCDM H/(1+z)</th>
                <th className="py-2 px-2 text-cosmos-300">ΛCDM H/(1+z)</th>
                <th className="py-2 px-2">Raw H(z)</th>
                <th className="py-2 px-2">q(z)</th>
                <th className="py-2 px-2 text-right">Remove</th>
              </tr>
            </thead>
            <tbody>
              {pinnedPoints.map((pin, idx) => {
                const ev = evalAt(pin.z);
                const isActive = activePinned?.id === pin.id;
                return (
                  <tr
                    key={pin.id}
                    onClick={() => setActivePinId(pin.id)}
                    className={`border-b border-white/[0.05] last:border-b-0 cursor-pointer transition-colors ${
                      isActive ? 'bg-gold-400/10' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <td className="py-2 px-3 text-gold-300 font-semibold">P{idx + 1}</td>
                    <td className="py-2 px-2 text-starlight">{pin.z.toFixed(3)}</td>
                    <td className="py-2 px-2 text-nebula">{pin.planeY.toFixed(2)}</td>
                    <td className="py-2 px-2 text-gold-300">{ev.yModel.toFixed(2)}</td>
                    <td className="py-2 px-2 text-cosmos-300">{ev.yLcdm.toFixed(2)}</td>
                    <td className="py-2 px-2 text-starlight/90">{ev.hModel.toFixed(1)}</td>
                    <td className="py-2 px-2 text-nebula">{ev.q.toFixed(2)}</td>
                    <td className="py-2 px-2 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removePin(pin.id);
                        }}
                        aria-label={`Remove pin P${idx + 1}`}
                        className="p-1 rounded hover:bg-white/10 text-nebula hover:text-gold-300 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
        <label className="block">
          <div className="flex justify-between font-mono text-[11px] mb-1.5">
            <span className="text-nebula">H₀ [km/s/Mpc]</span>
            <span className="text-gold-300 font-semibold">{h0.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min="64"
            max="76"
            step="0.2"
            value={h0}
            onChange={(e) => setH0(parseFloat(e.target.value))}
            className="w-full cosmos-slider"
          />
        </label>

        <label className="block">
          <div className="flex justify-between font-mono text-[11px] mb-1.5">
            <span className="text-nebula">Ωₘ (Matter)</span>
            <span className="text-gold-300 font-semibold">{om.toFixed(3)}</span>
          </div>
          <input
            type="range"
            min="0.20"
            max="0.40"
            step="0.005"
            value={om}
            onChange={(e) => setOm(parseFloat(e.target.value))}
            className="w-full cosmos-slider"
          />
        </label>

        <label className="block">
          <div className="flex justify-between font-mono text-[11px] mb-1.5">
            <span className="text-nebula">w₀ (Dark Energy)</span>
            <span className="text-gold-300 font-semibold">{w0.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min="-1.40"
            max="-0.60"
            step="0.02"
            value={w0}
            onChange={(e) => setW0(parseFloat(e.target.value))}
            className="w-full cosmos-slider"
          />
        </label>
      </div>

      {/* Diagnostic footer */}
      <div className="mt-4 pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px]">
        <span className="text-cosmos-300">{regime}</span>
        <span className="text-nebula">
          ΔPlanck: <strong className="text-starlight">{tensionDelta.toFixed(1)}</strong> · ΔSH₀ES:{' '}
          <strong className="text-starlight">{shoesDelta.toFixed(1)}</strong> km/s/Mpc
        </span>
      </div>
    </div>
  );
}
