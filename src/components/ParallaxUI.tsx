import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useInView, useScroll, useSpring, useTransform } from 'framer-motion';

interface SectionHeadingProps {
  eyebrow: ReactNode;
  title: ReactNode;
  italicAccent?: ReactNode;
  description?: ReactNode;
  align?: 'left' | 'center';
}

export function SectionHeading({
  eyebrow,
  title,
  italicAccent,
  description,
  align = 'left',
}: SectionHeadingProps) {
  const alignClass = align === 'center' ? 'text-center mx-auto items-center' : 'text-left items-start';

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className={`flex flex-col max-w-3xl mb-12 md:mb-16 ${alignClass}`}
    >
      <div className="inline-flex items-center gap-3 mb-4">
        <span className="h-px w-8 bg-gradient-to-r from-gold-400/90 to-transparent" />
        <span className="telemetry-label">{eyebrow}</span>
        {align === 'center' && (
          <span className="h-px w-8 bg-gradient-to-l from-gold-400/90 to-transparent" />
        )}
      </div>
      <h2 className="font-serif text-4xl sm:text-5xl md:text-6xl font-normal tracking-tight text-starlight leading-[1.06]">
        {title}{' '}
        {italicAccent && <span className="italic gold-gradient-text">{italicAccent}</span>}
      </h2>
      {description && (
        <p className="mt-4 text-base sm:text-lg text-nebula leading-relaxed font-light">
          {description}
        </p>
      )}
    </motion.div>
  );
}

interface ParallaxLayerProps {
  children: ReactNode;
  offset?: number;
  className?: string;
}

export function ParallaxLayer({ children, offset = 36, className = '' }: ParallaxLayerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset]);

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y }}>{children}</motion.div>
    </div>
  );
}

interface AnimatedCounterProps {
  target: number;
  prefix?: string;
  suffix?: string;
}

export function AnimatedCounter({ target, prefix = '', suffix = '' }: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    let raf = 0;
    const start = performance.now();
    const duration = 1150;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isInView, target]);

  return (
    <span ref={ref}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}

const SECTIONS = [
  { id: 'hero', label: 'Origin', z: '0.00' },
  { id: 'about', label: 'Profile', z: '0.18' },
  { id: 'research', label: 'Pillars', z: '0.52' },
  { id: 'publications', label: 'Papers', z: '1.24' },
  { id: 'journey', label: 'Journey', z: '2.10' },
  { id: 'global', label: 'Global', z: '4.60' },
  { id: 'awards', label: 'Awards', z: '12.4' },
  { id: 'teaching', label: 'Skills', z: '38.0' },
  { id: 'contact', label: 'Contact', z: '1100' },
];

export function ScrollTelemetryHUD({ activeSection }: { activeSection: string }) {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });
  const [redshiftLabel, setRedshiftLabel] = useState('0.000');

  useEffect(() => {
    return smoothProgress.on('change', (v) => {
      // Exponential redshift curve from z = 0 (today) toward z = 1100 (CMB surface)
      const z = v < 0.02 ? 0 : Math.pow(10, v * 3.04) - 1;
      setRedshiftLabel(z < 10 ? z.toFixed(3) : z < 100 ? z.toFixed(1) : Math.round(z).toString());
    });
  }, [smoothProgress]);

  return (
    <aside
      aria-label="Section telemetry navigation"
      className="fixed right-4 top-1/2 -translate-y-1/2 z-30 hidden 2xl:flex flex-col items-end gap-3 pointer-events-none"
    >
      <div className="font-mono text-[10px] tracking-[0.18em] text-gold-300/80 uppercase bg-obsidian/70 px-2 py-1 rounded border border-gold-400/20 backdrop-blur-sm">
        z = {redshiftLabel}
      </div>
      <div className="relative flex flex-col gap-2.5 pr-1 pointer-events-auto">
        <div className="absolute right-[5px] top-1 bottom-1 w-px bg-white/10" />
        <motion.div
          className="absolute right-[5px] top-1 bottom-1 w-px bg-gradient-to-b from-gold-400 via-cosmos-400 to-gold-300 origin-top"
          style={{ scaleY: smoothProgress }}
        />
        {SECTIONS.map((sec) => {
          const isActive = activeSection === sec.id;
          return (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              className="group flex items-center justify-end gap-2.5 text-right focus:outline-none"
              aria-label={`Jump to ${sec.label}`}
            >
              <span
                className={`font-mono text-[10px] tracking-widest uppercase transition-all duration-200 ${
                  isActive
                    ? 'text-gold-300 opacity-100 translate-x-0'
                    : 'text-nebula/70 opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0'
                }`}
              >
                {sec.label}
              </span>
              <span
                className={`relative z-10 block rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-2.5 h-2.5 bg-gold-400 shadow-[0_0_12px_rgba(240,200,120,0.9)]'
                    : 'w-1.5 h-1.5 mr-[2px] bg-white/30 group-hover:bg-gold-300'
                }`}
              />
            </a>
          );
        })}
      </div>
    </aside>
  );
}
