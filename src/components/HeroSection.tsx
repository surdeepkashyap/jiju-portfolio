import { useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowDownRight,
  BookOpen,
  Download,
  ExternalLink,
  Eye,
  MapPin,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { EditableText } from './Editable';
import { AnimatedCounter } from './ParallaxUI';

interface HeroSectionProps {
  onOpenCvPreview: () => void;
}

export function HeroSection({ onOpenCvPreview }: HeroSectionProps) {
  const { data, isEditing, updateData } = usePortfolio();
  const { profile, metrics, profileLinks, publications } = data;

  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const textParallaxY = useTransform(scrollYProgress, [0, 1], [0, 48]);

  // Subtle 3D tilt on compact editorial portrait
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const handlePortraitMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 10, ry: px * 10 });
  };
  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative min-h-screen flex flex-col justify-center pt-28 pb-16 sm:pt-32 sm:pb-20 px-4 sm:px-6 lg:px-8 overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto w-full">
        {/* ALL Hero content lives cleanly on the LEFT side; RIGHT sky is 100% open for Big Bang! */}
        <motion.div
          style={{ y: textParallaxY }}
          className="w-full lg:w-[58%] flex flex-col items-start rounded-3xl bg-void/35 lg:bg-transparent backdrop-blur-[2px] lg:backdrop-blur-none p-4 -m-4 lg:p-0 lg:m-0 [text-shadow:0_2px_20px_rgba(3,5,11,0.92)]"
        >
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="inline-flex flex-wrap items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-gold-400/30 bg-obsidian/70 backdrop-blur-md mb-6"
          >
            <span className="w-2 h-2 rounded-full bg-gold-400 animate-pulse" />
            <EditableText
              value={profile.heroBadge}
              onSave={(v) => updateData((p) => ({ ...p, profile: { ...p.profile, heroBadge: v } }))}
              className="font-mono text-[10.5px] sm:text-[11px] tracking-[0.18em] uppercase text-gold-300"
            />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.08 }}
            className="font-serif text-[2.2rem] sm:text-[3.45rem] md:text-[4rem] lg:text-[3.6rem] xl:text-[4.35rem] leading-[1.04] tracking-tight text-starlight whitespace-nowrap"
          >
            <EditableText
              value={profile.name}
              onSave={(v) => updateData((p) => ({ ...p, profile: { ...p.profile, name: v } }))}
            />
          </motion.h1>

          {/* Compact Editorial Portrait + Intro Row */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.16 }}
            className="mt-6 flex flex-col sm:flex-row items-start sm:items-center gap-5 w-full"
          >
            <div
              onMouseMove={handlePortraitMove}
              onMouseLeave={resetTilt}
              className="relative w-32 sm:w-36 aspect-[4/5] shrink-0"
              style={{ perspective: 900 }}
            >
              <div
                className="pointer-events-none -inset-1.5 absolute rounded-2xl blur-lg opacity-55"
                style={{
                  background:
                    'radial-gradient(circle at 30% 20%, rgba(240,200,120,0.42), transparent 60%), radial-gradient(circle at 80% 80%, rgba(114,184,255,0.34), transparent 65%)',
                }}
              />
              <motion.div
                animate={{ rotateX: tilt.rx, rotateY: tilt.ry }}
                transition={{ type: 'spring', stiffness: 180, damping: 20 }}
                className="relative w-full h-full rounded-2xl overflow-hidden border border-gold-400/45 bg-obsidian shadow-[0_20px_50px_-14px_rgba(0,0,0,0.9)]"
              >
                <img
                  src={profile.photoUrl}
                  alt={`${profile.name} — ${profile.heroTagline}`}
                  className="w-full h-full object-cover object-top"
                />
              </motion.div>
            </div>

            <div className="space-y-3 min-w-0">
              <EditableText
                as="p"
                value={profile.heroTagline}
                onSave={(v) =>
                  updateData((p) => ({ ...p, profile: { ...p.profile, heroTagline: v } }))
                }
                className="text-xl sm:text-2xl text-starlight font-light tracking-wide leading-snug"
              />
              <div className="flex items-start gap-2 text-xs sm:text-[13px] text-nebula font-mono leading-relaxed">
                <MapPin className="w-3.5 h-3.5 text-gold-400 shrink-0 mt-1" />
                <div className="flex flex-col">
                  <EditableText
                    value={profile.officeLine1}
                    onSave={(v) =>
                      updateData((p) => ({ ...p, profile: { ...p.profile, officeLine1: v } }))
                    }
                  />
                  <EditableText
                    value={profile.officeLine2}
                    onSave={(v) =>
                      updateData((p) => ({ ...p, profile: { ...p.profile, officeLine2: v } }))
                    }
                  />
                </div>
              </div>
            </div>
          </motion.div>

          {/* Primary CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.28 }}
            className="mt-7 flex flex-wrap items-center gap-3"
          >
            <a
              href={profile.cvPdfUrl}
              download={profile.cvFileName}
              className="group inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold bg-gradient-to-r from-gold-300 via-gold-400 to-gold-500 text-void shadow-[0_10px_40px_-10px_rgba(240,200,120,0.65)] hover:shadow-[0_12px_48px_-8px_rgba(240,200,120,0.85)] transition-all hover:-translate-y-0.5"
            >
              <Download className="w-4 h-4 transition-transform group-hover:translate-y-0.5" />
              Download CV (PDF)
            </a>

            <button
              type="button"
              onClick={onOpenCvPreview}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-medium border border-white/15 bg-obsidian/70 backdrop-blur-md text-starlight hover:border-gold-400/50 hover:text-gold-300 transition-all"
            >
              <Eye className="w-4 h-4" />
              Preview CV
            </button>

            <a
              href="#publications"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-medium border border-cosmos-400/30 bg-cosmos-500/10 text-cosmos-300 hover:bg-cosmos-500/20 hover:border-cosmos-300/60 transition-all"
            >
              <BookOpen className="w-4 h-4" />
              {publications.length} Publications
              <ArrowDownRight className="w-4 h-4" />
            </a>
          </motion.div>

          {/* Academic Profiles Bar */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.36 }}
            className="mt-6 flex flex-wrap gap-2"
          >
            {profileLinks.map((link) => (
              <a
                key={link.id}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/12 bg-obsidian/65 backdrop-blur-sm text-xs text-nebula hover:text-starlight hover:border-gold-400/45 transition-all"
                title={`${link.label}: ${link.value}`}
              >
                <span className="font-mono text-[10px] font-bold text-gold-300 bg-gold-400/10 px-1.5 py-0.5 rounded">
                  {link.badge}
                </span>
                <span>{link.label}</span>
                <ExternalLink className="w-3 h-3 opacity-50 group-hover:opacity-100 group-hover:text-gold-300 transition-opacity" />
              </a>
            ))}
          </motion.div>

          {/* Metrics Ribbon on LEFT */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.44 }}
            className="mt-9 w-full grid grid-cols-2 sm:grid-cols-4 gap-3"
          >
            {metrics.map((m) => (
              <div
                key={m.id}
                className="cosmic-panel cosmic-panel-hover rounded-2xl p-4 reticle-corner"
              >
                <p className="font-serif text-3xl sm:text-4xl gold-gradient-text leading-none">
                  {isEditing ? (
                    <EditableText
                      value={m.value}
                      onSave={(v) => {
                        const prefix = v.startsWith('~') ? '~' : undefined;
                        const num = parseInt(v.replace(/[^0-9]/g, ''), 10);
                        updateData((p) => ({
                          ...p,
                          metrics: p.metrics.map((x) =>
                            x.id === m.id
                              ? {
                                  ...x,
                                  value: v,
                                  prefix,
                                  numericTarget: Number.isNaN(num) ? x.numericTarget : num,
                                }
                              : x
                          ),
                        }));
                      }}
                      className="text-gold-300"
                    />
                  ) : (
                    <AnimatedCounter target={m.numericTarget} prefix={m.prefix} />
                  )}
                </p>
                <EditableText
                  as="p"
                  value={m.label}
                  onSave={(v) =>
                    updateData((p) => ({
                      ...p,
                      metrics: p.metrics.map((x) => (x.id === m.id ? { ...x, label: v } : x)),
                    }))
                  }
                  className="mt-1.5 text-xs font-medium text-starlight"
                />
                <EditableText
                  as="p"
                  value={m.sublabel}
                  onSave={(v) =>
                    updateData((p) => ({
                      ...p,
                      metrics: p.metrics.map((x) => (x.id === m.id ? { ...x, sublabel: v } : x)),
                    }))
                  }
                  className="font-mono text-[9.5px] tracking-wider uppercase text-nebula/85 mt-0.5"
                />
              </div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
