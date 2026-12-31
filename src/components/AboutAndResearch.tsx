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
      {/* ─── About & Research Highlights (strictly left rail; right sky open) ─ */}
      <section id="about" className="relative py-24 sm:py-28 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="w-full lg:w-[58%] space-y-5">
            <SectionHeading
              eyebrow="01 · Cosmic Profile"
              title="Bridging Geometry,"
              italicAccent="Data & the Dark Sector"
              description="A mathematical physicist probing alternative descriptions of gravity and observational cosmology from early-Universe nucleosynthesis to late-time acceleration."
            />

            <ParallaxLayer offset={14} className="space-y-5">
              <div className="cosmic-panel rounded-2xl p-6 sm:p-7 reticle-corner">
                {PROFILE.bioParagraphs.map((para, i) => (
                  <p
                    key={i}
                    className={`text-sm sm:text-base text-starlight/85 leading-[1.75] font-light ${
                      i > 0 ? 'mt-4' : ''
                    }`}
                  >
                    {para}
                  </p>
                ))}
                <div className="mt-5 pt-4 border-t border-white/[0.08] flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] text-nebula">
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {RESEARCH_HIGHLIGHTS.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.5, delay: idx * 0.05 }}
                    className="cosmic-panel cosmic-panel-hover rounded-2xl p-4 sm:p-5 flex gap-3 items-start"
                  >
                    <span className="font-mono text-[11px] text-gold-300 border border-gold-400/35 bg-gold-400/10 rounded-lg px-2 py-1 shrink-0">
                      {item.code}
                    </span>
                    <div>
                      <h3 className="text-sm font-medium text-starlight leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs text-nebula leading-relaxed mt-1">{item.detail}</p>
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
                      className="font-mono text-[10.5px] px-2.5 py-1 rounded-full border border-cosmos-400/25 bg-cosmos-500/10 text-cosmos-300"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              </div>
            </ParallaxLayer>
          </div>
        </div>
      </section>

      {/* ─── Research Pillars (left bullets · right sky open for Atoms) ───── */}
      <section id="research" className="relative py-24 sm:py-28 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="w-full lg:w-[58%] space-y-12">
            <div id="interlude-atoms">
              <SectionHeading
                eyebrow="02 · Research Pillars"
                title="Frontiers of"
                italicAccent="Modern Cosmology"
                description="Select any pillar to filter matching publications below, while two primordial atoms revolve and spiral toward fusion on the right."
              />

              <ul className="space-y-3">
                {RESEARCH_INTERESTS.map((pillar, idx) => {
                  const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                  return (
                    <motion.li
                      key={pillar.id}
                      initial={{ opacity: 0, x: -18 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.45, delay: idx * 0.05 }}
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

            {/* Interactive Friedmann Lab kept cleanly inside the left column */}
            <ParallaxLayer offset={14}>
              <ExpansionExplorer />
            </ParallaxLayer>
          </div>
        </div>
      </section>
    </>
  );
}
