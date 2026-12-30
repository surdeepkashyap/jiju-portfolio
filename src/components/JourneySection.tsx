import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Award, Briefcase, GraduationCap, MapPin, Plane } from 'lucide-react';
import { TIMELINE } from '../data/cvData';
import type { TimelineEntry } from '../types/cv';
import { SectionHeading } from './ParallaxUI';

const ICON_MAP: Record<TimelineEntry['category'], typeof Briefcase> = {
  appointment: Briefcase,
  education: GraduationCap,
  visit: Plane,
  membership: Award,
};

const LABEL_MAP: Record<TimelineEntry['category'], string> = {
  appointment: 'Position',
  education: 'Education',
  visit: 'Academic Visit',
  membership: 'Membership',
};

export function JourneySection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 75%', 'end 65%'],
  });
  const spineScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section id="journey" className="relative py-24 sm:py-32 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <SectionHeading
          eyebrow="04 · Trajectory"
          title="Work Experience"
          italicAccent="& Education"
          description="From foundational mathematics in Odisha and doctoral cosmology at BITS Pilani Hyderabad to postdoctoral research at USTC, Hefei."
        />

        <div ref={containerRef} className="relative max-w-4xl mx-auto">
          {/* Background vertical cosmic rail */}
          <div className="absolute left-5 md:left-1/2 md:-translate-x-px top-0 bottom-0 w-px bg-white/10" />
          {/* Scroll-animated luminous spine */}
          <motion.div
            style={{ scaleY: spineScale }}
            className="absolute left-5 md:left-1/2 md:-translate-x-px top-0 bottom-0 w-[2px] origin-top bg-gradient-to-b from-gold-300 via-cosmos-400 to-gold-400 shadow-[0_0_16px_rgba(240,200,120,0.65)]"
          />

          <div className="space-y-8 sm:space-y-10">
            {TIMELINE.map((item, idx) => {
              const Icon = ICON_MAP[item.category];
              const isLeft = idx % 2 === 0;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 26 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.6, delay: 0.05 }}
                  className={`relative flex flex-col md:flex-row items-start md:items-center ${
                    isLeft ? 'md:flex-row' : 'md:flex-row-reverse'
                  }`}
                >
                  {/* Node Beacon */}
                  <div className="absolute left-5 md:left-1/2 -translate-x-1/2 top-6 md:top-1/2 md:-translate-y-1/2 z-10 w-10 h-10 rounded-full border border-gold-400/50 bg-obsidian flex items-center justify-center shadow-[0_0_24px_rgba(240,200,120,0.28)]">
                    <Icon className="w-4 h-4 text-gold-300" />
                  </div>

                  {/* Card */}
                  <div
                    className={`w-full md:w-[calc(50%-2.25rem)] pl-14 md:pl-0 ${
                      isLeft ? 'md:pr-2' : 'md:pl-2'
                    }`}
                  >
                    <div className="cosmic-panel cosmic-panel-hover rounded-2xl p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <span className="font-mono text-[10px] tracking-[0.18em] uppercase px-2.5 py-0.5 rounded-full border border-cosmos-400/30 bg-cosmos-500/10 text-cosmos-300">
                          {LABEL_MAP[item.category]}
                        </span>
                        <span className="font-mono text-[11px] text-gold-300">
                          {item.period}
                        </span>
                      </div>
                      <h3 className="font-serif text-2xl text-starlight leading-snug">
                        {item.role}
                      </h3>
                      <p className="text-sm font-medium text-starlight/90 mt-1">
                        {item.institution}
                      </p>
                      <p className="inline-flex items-center gap-1.5 text-xs text-nebula mt-1.5">
                        <MapPin className="w-3.5 h-3.5 text-gold-400/80 shrink-0" />
                        <span>{item.location}</span>
                      </p>
                      {item.details && (
                        <p className="text-xs sm:text-sm text-nebula/90 leading-relaxed mt-3 pt-3 border-t border-white/[0.06]">
                          {item.details}
                        </p>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
