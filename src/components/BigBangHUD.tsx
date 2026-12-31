import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { COSMIC_EPOCHS, getEpochAtProgress } from '../data/cosmicEpochs';

export function BigBangHUD() {
  const [progress, setProgress] = useState(0);
  const [epochIdx, setEpochIdx] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const update = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setProgress(Math.min(1, Math.max(0, window.scrollY / maxScroll)));
    };
    const onEpoch = (e: Event) => {
      const idx = (e as CustomEvent<number>).detail;
      if (typeof idx === 'number') setEpochIdx(idx);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    window.addEventListener('cosmos-epoch', onEpoch);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('cosmos-epoch', onEpoch);
    };
  }, []);

  const epoch = epochIdx !== null ? COSMIC_EPOCHS[epochIdx] ?? getEpochAtProgress(progress) : getEpochAtProgress(progress);

  const jumpToEpoch = (targetSectionId: string, scrollStart: number) => {
    const el = document.getElementById(targetSectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo({ top: scrollStart * maxScroll, behavior: 'smooth' });
    }
    setExpanded(false);
  };

  return (
    <div className="fixed left-3 bottom-3 sm:left-5 sm:bottom-5 z-30 max-w-[calc(100vw-1.5rem)]">
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="mb-2 w-[290px] sm:w-[320px] rounded-2xl cosmic-panel p-3.5 border border-gold-400/25 shadow-2xl"
          >
            <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-gold-300/90 mb-2.5">
              Scroll Timeline · 8 Cosmic Epochs
            </p>
            <div className="space-y-1">
              {COSMIC_EPOCHS.map((item) => {
                const isActive = item.id === epoch.id;
                const isPast = progress >= item.scrollEnd;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => jumpToEpoch(item.targetSectionId, item.scrollStart)}
                    className={`w-full text-left px-2.5 py-2 rounded-xl flex items-start gap-2.5 transition-colors ${
                      isActive
                        ? 'bg-white/[0.08] border border-gold-400/35'
                        : 'hover:bg-white/[0.04] border border-transparent'
                    }`}
                  >
                    <span
                      className="mt-1.5 w-2 h-2 rounded-full shrink-0 transition-transform"
                      style={{
                        backgroundColor: isActive || isPast ? item.accentHex : 'rgba(255,255,255,0.2)',
                        boxShadow: isActive ? `0 0 10px ${item.accentHex}` : 'none',
                        transform: isActive ? 'scale(1.2)' : 'scale(1)',
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-medium truncate ${
                            isActive ? 'text-starlight' : 'text-nebula'
                          }`}
                        >
                          {item.roman}. {item.name}
                        </span>
                      </div>
                      <p className="font-mono text-[9.5px] text-nebula/80 mt-0.5">
                        {item.time} · T {item.temp}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Live Epoch Pill */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="group flex items-center gap-2.5 rounded-full cosmic-panel px-3 py-2 border border-white/15 hover:border-gold-400/45 transition-all shadow-[0_12px_32px_-8px_rgba(0,0,0,0.8)]"
        aria-expanded={expanded}
        aria-label="Toggle Big Bang cosmic timeline"
      >
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0 transition-colors duration-500"
          style={{
            backgroundColor: epoch.accentHex,
            boxShadow: `0 0 12px ${epoch.accentHex}`,
          }}
        />
        <div className="text-left leading-tight">
          <div className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] uppercase">
            <span style={{ color: epoch.accentHex }}>
              Stage {epoch.roman}/VIII
            </span>
            <span className="text-white/25 hidden sm:inline">·</span>
            <span className="text-starlight font-medium hidden sm:inline">{epoch.name}</span>
            <span className="text-starlight font-medium sm:hidden">{epoch.shortName}</span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <div className="w-20 sm:w-28 h-[3px] rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-150"
                style={{
                  width: `${Math.max(4, Math.round(progress * 100))}%`,
                  background: `linear-gradient(90deg, #fff0c4, ${epoch.accentHex})`,
                }}
              />
            </div>
            <span className="font-mono text-[9.5px] text-nebula/90 whitespace-nowrap">
              {epoch.time}
            </span>
          </div>
        </div>
        <span className="text-nebula group-hover:text-gold-300 transition-colors pl-0.5">
          {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </span>
      </button>
    </div>
  );
}
