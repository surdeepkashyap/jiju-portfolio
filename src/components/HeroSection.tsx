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
import { METRICS, PROFILE, PROFILE_LINKS } from '../data/cvData';
import { AnimatedCounter } from './ParallaxUI';

interface HeroSectionProps {
  onOpenCvPreview: () => void;
}

export function HeroSection({ onOpenCvPreview }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const textParallaxY = useTransform(scrollYProgress, [0, 1], [0, 56]);
  const portraitParallaxY = useTransform(scrollYProgress, [0, 1], [0, -36]);

  // 3D magnetic tilt on portrait card
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const handlePortraitMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 11, ry: px * 11 });
  };
  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative min-h-screen flex flex-col justify-center pt-28 pb-16 sm:pt-32 sm:pb-20 px-4 sm:px-6 lg:px-8 overflow-x-clip"
    >
      <div
        className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center"
      >
        {/* Left Column: Editorial Identity */}
        <motion.div
          style={{ y: textParallaxY }}
          className="lg:col-span-7 flex flex-col items-start rounded-3xl bg-void/35 lg:bg-transparent backdrop-blur-[2px] lg:backdrop-blur-none p-4 -m-4 lg:p-0 lg:m-0 [text-shadow:0_2px_20px_rgba(3,5,11,0.92)]"
        >
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="inline-flex flex-wrap items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-gold-400/30 bg-obsidian/70 backdrop-blur-md mb-6"
          >
            <span className="w-2 h-2 rounded-full bg-gold-400 animate-pulse" />
            <span className="font-mono text-[10.5px] sm:text-[11px] tracking-[0.18em] uppercase text-gold-300">
              {PROFILE.title} · USTC Hefei
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.08 }}
            className="font-serif text-[2.2rem] sm:text-[3.45rem] md:text-[4rem] lg:text-[3.55rem] xl:text-[4.45rem] leading-[1.04] tracking-tight text-starlight whitespace-nowrap"
          >
            Dr. Sai Swagat Mishra
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.16 }}
            className="mt-5 text-base sm:text-xl text-starlight/85 font-light max-w-2xl leading-relaxed"
          >
            Exploring the geometry of the expanding Universe —{' '}
            <span className="text-cosmos-300">Modified Gravity</span>,{' '}
            <span className="text-gold-300">Dynamical Dark Energy</span>,{' '}
            <span className="text-cosmos-300">Cosmological Tensions</span>, Cosmography &amp;
            Gravitational Waves.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.24 }}
            className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-nebula font-mono"
          >
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-gold-400" />
              {PROFILE.department}, {PROFILE.affiliation}
            </span>
            <span className="hidden sm:inline text-white/20">|</span>
            <span>Advisor (Ph.D.): {PROFILE.doctoralAdvisor}</span>
          </motion.div>

          {/* Primary CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.32 }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <a
              href={PROFILE.cvPdfUrl}
              download={PROFILE.cvFileName}
              className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-sm font-semibold bg-gradient-to-r from-gold-300 via-gold-400 to-gold-500 text-void shadow-[0_10px_40px_-10px_rgba(240,200,120,0.65)] hover:shadow-[0_12px_48px_-8px_rgba(240,200,120,0.85)] transition-all hover:-translate-y-0.5"
            >
              <Download className="w-4 h-4 transition-transform group-hover:translate-y-0.5" />
              Download CV (PDF)
            </a>

            <button
              type="button"
              onClick={onOpenCvPreview}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full text-sm font-medium border border-white/15 bg-obsidian/70 backdrop-blur-md text-starlight hover:border-gold-400/50 hover:text-gold-300 transition-all"
            >
              <Eye className="w-4 h-4" />
              Preview CV
            </button>

            <a
              href="#publications"
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full text-sm font-medium border border-cosmos-400/30 bg-cosmos-500/10 text-cosmos-300 hover:bg-cosmos-500/20 hover:border-cosmos-300/60 transition-all"
            >
              <BookOpen className="w-4 h-4" />
              28 Publications
              <ArrowDownRight className="w-4 h-4" />
            </a>
          </motion.div>

          {/* Academic Profiles Bar */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.42 }}
            className="mt-8 flex flex-wrap gap-2"
          >
            {PROFILE_LINKS.map((link) => (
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
        </motion.div>

        {/* Right Column: 3D Tilting Gravitational Halo Portrait */}
        <motion.div
          style={{ y: portraitParallaxY }}
          className="lg:col-span-5 flex justify-center lg:justify-end"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onMouseMove={handlePortraitMove}
            onMouseLeave={resetTilt}
            className="relative w-[290px] sm:w-[340px] md:w-[370px] aspect-[4/5]"
            style={{ perspective: 1100 }}
          >
            {/* Outer slowly rotating orbital coordinate rings */}
            <div className="pointer-events-none absolute -inset-8 rounded-full border border-dashed border-gold-400/20 animate-spin-slow" />
            <div
              className="pointer-events-none absolute -inset-4 rounded-[2.2rem] border border-cosmos-400/20 rotate-3"
            />
            <div
              className="pointer-events-none absolute -inset-2 rounded-[2rem] blur-2xl opacity-55"
              style={{
                background:
                  'radial-gradient(circle at 30% 20%, rgba(240,200,120,0.34), transparent 55%), radial-gradient(circle at 75% 80%, rgba(114,184,255,0.28), transparent 60%)',
              }}
            />

            {/* Tilting Portrait Frame */}
            <motion.div
              animate={{ rotateX: tilt.rx, rotateY: tilt.ry }}
              transition={{ type: 'spring', stiffness: 180, damping: 20 }}
              className="relative w-full h-full rounded-[1.8rem] overflow-hidden border border-gold-400/35 bg-obsidian shadow-[0_32px_90px_-20px_rgba(0,0,0,0.9)]"
              style={{ transformStyle: 'preserve-3d' }}
            >
              <img
                src={PROFILE.photoUrl}
                alt="Dr. Sai Swagat Mishra — Postdoctoral Researcher in Theoretical Cosmology"
                className="w-full h-full object-cover object-top scale-[1.02]"
              />
              {/* Subtle observatory gradient overlay along bottom */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(3,5,11,0.06) 0%, transparent 45%, rgba(3,5,11,0.88) 100%)',
                }}
              />
              {/* Floating telemetry nameplate */}
              <div className="absolute bottom-4 inset-x-4 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono text-[9px] sm:text-[9.5px] uppercase tracking-[0.16em] text-gold-300/95 whitespace-nowrap">
                    ORCID · {PROFILE.orcid}
                  </p>
                  <p className="font-serif text-xl text-starlight leading-tight mt-0.5">
                    Hefei, China
                  </p>
                </div>
                <span className="shrink-0 whitespace-nowrap font-mono text-[10px] px-2.5 py-1 rounded-full bg-void/80 border border-gold-400/35 text-gold-300 backdrop-blur-md">
                  27 Q1
                </span>
              </div>
            </motion.div>

            {/* Floating mini credential badge */}
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:flex items-center gap-2 absolute -left-8 top-12 cosmic-panel px-3.5 py-2 rounded-xl"
            >
              <span className="w-2 h-2 rounded-full bg-cosmos-400 shadow-[0_0_10px_#72b8ff]" />
              <div className="leading-tight">
                <p className="font-mono text-[9.5px] uppercase tracking-wider text-cosmos-300">
                  DESI DR2 · GW
                </p>
                <p className="text-[11px] font-medium text-starlight">Bayesian &amp; SBI</p>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>

      {/* Metrics Ribbon */}
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, delay: 0.48 }}
        className="max-w-7xl mx-auto w-full mt-16 lg:mt-20 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        {METRICS.map((m) => (
          <div
            key={m.label}
            className="cosmic-panel cosmic-panel-hover rounded-2xl p-4 sm:p-5 reticle-corner"
          >
            <p className="font-serif text-4xl sm:text-5xl gold-gradient-text leading-none">
              <AnimatedCounter target={m.numericTarget} prefix={m.prefix} />
            </p>
            <p className="mt-2 text-xs sm:text-sm font-medium text-starlight">{m.label}</p>
            <p className="font-mono text-[10px] tracking-wider uppercase text-nebula/85 mt-0.5">
              {m.sublabel}
            </p>
          </div>
        ))}
      </motion.div>
    </section>
  );
}
