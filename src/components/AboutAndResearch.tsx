import { motion } from 'framer-motion';
import { ArrowUpRight, Compass, Database, Globe2, Orbit, Sparkles, Waves } from 'lucide-react';
import { DATA_STACK, PROFILE, RESEARCH_HIGHLIGHTS, RESEARCH_INTERESTS } from '../data/cvData';
import type { PublicationTopic } from '../types/cv';
import { ExpansionExplorer } from './ExpansionExplorer';
import { ParallaxLayer, SectionHeading } from './ParallaxUI';

const PILLAR_ICONS = [Orbit, Compass, Sparkles, Globe2, Database, Waves];

interface AboutAndResearchProps {
  onSelectTopicFilter: (topic: PublicationTopic) => void;
}

export function AboutAndResearch({ onSelectTopicFilter }: AboutAndResearchProps) {
  return (
    <>
      {/* ─── About & Research Highlights (Left content · Right sky open) ─ */}
      <section id="about" className="relative py-24 sm:py-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Main Content on the LEFT */}
            <div className="lg:col-span-7 space-y-5">
              <SectionHeading
                eyebrow="01 · Cosmic Profile"
                title="Bridging Geometry,"
                italicAccent="Data & the Dark Sector"
                description="A mathematical physicist probing alternative descriptions of gravity and observational cosmology from early-Universe nucleosynthesis to late-time acceleration."
              />

              <ParallaxLayer offset={16} className="space-y-5">
                <div className="cosmic-panel rounded-2xl p-6 sm:p-8 reticle-corner">
                  {PROFILE.bioParagraphs.map((para, i) => (
                    <p
                      key={i}
                      className={`text-sm sm:text-base text-starlight/85 leading-[1.78] font-light ${
                        i > 0 ? 'mt-4' : ''
                      }`}
                    >
                      {para}
                    </p>
                  ))}
                  <div className="mt-6 pt-5 border-t border-white/[0.08] flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] text-nebula">
                    <span>
                      <strong className="text-gold-300 font-medium">Affiliation:</strong> USTC, Hefei
                    </span>
                    <span>
                      <strong className="text-gold-300 font-medium">Ph.D. Advisor:</strong>{' '}
                      {PROFILE.doctoralAdvisor}
                    </span>
                    <span>
                      <strong className="text-gold-300 font-medium">Membership:</strong> IAGRG
                    </span>
                  </div>
                </div>

                {/* 4 Research Highlights */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {RESEARCH_HIGHLIGHTS.map((item, idx) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: -18 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={{ duration: 0.55, delay: idx * 0.06 }}
                      className="cosmic-panel cosmic-panel-hover rounded-2xl p-5 flex gap-3.5 items-start"
                    >
                      <span className="font-mono text-[11px] text-gold-300 border border-gold-400/35 bg-gold-400/10 rounded-lg px-2 py-1 shrink-0">
                        {item.code}
                      </span>
                      <div>
                        <h3 className="text-sm sm:text-base font-medium text-starlight leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-xs text-nebula leading-relaxed mt-1.5">{item.detail}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Observational Datasets & Methods */}
                <div className="cosmic-panel rounded-2xl p-5">
                  <p className="telemetry-label mb-3">Observational Datasets &amp; Inference Stack</p>
                  <div className="flex flex-wrap gap-2">
                    {DATA_STACK.map((chip) => (
                      <span
                        key={chip}
                        className="font-mono text-[11px] px-3 py-1 rounded-full border border-cosmos-400/25 bg-cosmos-500/10 text-cosmos-300"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>
              </ParallaxLayer>
            </div>

            {/* Open Right-Side Sky Window for Stage II Inflation / Plasma / CMB */}
            <div className="hidden lg:flex lg:col-span-5 sticky top-32 min-h-[420px] flex-col items-center justify-end pb-6 pointer-events-none select-none">
              <div className="rounded-full bg-void/65 border border-white/10 px-4 py-1.5 backdrop-blur-sm text-center">
                <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-gold-300/90">
                  Stage II · Inflation &amp; Cooling Plasma →
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Research Pillars (Left bullets · Right open animation!) ───── */}
      <section id="research" className="relative py-24 sm:py-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-16">
            {/* LEFT: Clean Bullet-Point Research Pillars */}
            <div className="lg:col-span-6">
              <SectionHeading
                eyebrow="02 · Research Pillars"
                title="Frontiers of"
                italicAccent="Modern Cosmology"
                description="Select any pillar to filter matching publications below, while the two primordial atoms revolve and spiral toward fusion on the right."
              />

              <ul className="space-y-3">
                {RESEARCH_INTERESTS.map((pillar, idx) => {
                  const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                  return (
                    <motion.li
                      key={pillar.id}
                      initial={{ opacity: 0, x: -20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.5, delay: idx * 0.05 }}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectTopicFilter(pillar.filterTopic)}
                        className="w-full group text-left cosmic-panel cosmic-panel-hover rounded-2xl px-5 py-4 flex items-start gap-4 focus:outline-none focus:ring-2 focus:ring-gold-400/50"
                      >
                        <span className="w-9 h-9 rounded-xl bg-gold-400/10 border border-gold-400/30 flex items-center justify-center text-gold-300 shrink-0 mt-0.5 group-hover:bg-gold-400/20 transition-colors">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="font-serif text-xl sm:text-2xl text-starlight group-hover:text-gold-300 transition-colors leading-tight">
                              {pillar.title}
                            </h3>
                            <span className="font-mono text-[10px] text-cosmos-300/90 bg-void/65 border border-cosmos-400/20 px-2 py-0.5 rounded-full whitespace-nowrap">
                              {pillar.displayFormula}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-nebula leading-relaxed mt-1">
                            {pillar.description}
                          </p>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-gold-300/75 group-hover:text-gold-300 shrink-0 mt-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </button>
                    </motion.li>
                  );
                })}
              </ul>
            </div>

            {/* RIGHT: 100% Unobstructed Cosmic Animation Window (Two Atoms Spiraling & Fusing!) */}
            <div
              id="interlude-atoms"
              className="lg:col-span-6 lg:sticky lg:top-24 min-h-[340px] lg:min-h-[540px] flex flex-col items-center justify-end pb-8 text-center pointer-events-none select-none"
            >
              <p className="telemetry-label mb-2">Stage III · 380 kyr → 100 Myr</p>
              <p className="font-serif italic text-2xl sm:text-3xl text-starlight/90 max-w-md leading-tight [text-shadow:0_4px_24px_rgba(3,5,11,0.95)]">
                Two primordial atoms revolve and spiral toward fusion.
              </p>
            </div>
          </div>

          {/* Interactive Friedmann Lab kept cleanly on the left / balanced below */}
          <ParallaxLayer offset={16} className="lg:max-w-3xl">
            <ExpansionExplorer />
          </ParallaxLayer>
        </div>
      </section>
    </>
  );
}
