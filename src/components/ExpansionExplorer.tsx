import { useMemo, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';

// Computes H(z) = H0 * sqrt(Om*(1+z)^3 + (1-Om)*(1+z)^(3*(1+w0))) for flat wCDM
function hubbleOfZ(z: number, h0: number, om: number, w0: number): number {
  const zp1 = 1 + z;
  const matter = om * Math.pow(zp1, 3);
  const de = (1 - om) * Math.pow(zp1, 3 * (1 + w0));
  return h0 * Math.sqrt(Math.max(0.0001, matter + de));
}

export function ExpansionExplorer() {
  const [h0, setH0] = useState(70.2);
  const [om, setOm] = useState(0.305);
  const [w0, setW0] = useState(-0.92);

  const zValues = useMemo(() => {
    const arr: number[] = [];
    for (let i = 0; i <= 50; i++) {
      arr.push((i / 50) * 2.4);
    }
    return arr;
  }, []);

  // SVG plot geometry
  const W = 520;
  const H = 220;
  const PAD_L = 48;
  const PAD_R = 16;
  const PAD_T = 18;
  const PAD_B = 34;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const yMin = 56;
  const yMax = 104;

  const xOf = (z: number) => PAD_L + (z / 2.4) * plotW;
  const yOf = (val: number) => PAD_T + plotH - ((val - yMin) / (yMax - yMin)) * plotH;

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

  const tensionDelta = Math.abs(h0 - 67.4);
  const shoesDelta = Math.abs(h0 - 73.04);
  const regime =
    w0 < -1.01 ? 'Phantom DE (w₀ < −1)' : w0 > -0.99 ? 'Quintessence-like (w₀ > −1)' : 'ΛCDM limit (w₀ ≈ −1)';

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
            Compare dynamical dark energy <span className="font-mono text-starlight/85">H(z)/(1+z)</span> against Planck ΛCDM and local SH₀ES.
          </p>
        </div>
        <button
          type="button"
          onClick={resetToPlanck}
          className="inline-flex items-center gap-1.5 font-mono text-[11px] px-3 py-1.5 rounded-full border border-white/15 bg-white/[0.03] text-nebula hover:text-gold-300 hover:border-gold-400/40 transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          Planck ΛCDM
        </button>
      </div>

      {/* SVG Plot */}
      <div className="w-full overflow-hidden rounded-xl bg-void/70 border border-white/[0.07] p-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Plot of H(z)/(1+z) expansion rate versus redshift z">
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
            x={PAD_L + plotW / 2}
            y={H - 4}
            textAnchor="middle"
            fill="#9aa8c4"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            Redshift (z)
          </text>
          <text
            transform={`rotate(-90 12 ${PAD_T + plotH / 2})`}
            x={12}
            y={PAD_T + plotH / 2}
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
            opacity="0.85"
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

          {/* Legend */}
          <g transform={`translate(${W - 185}, 24)`}>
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
