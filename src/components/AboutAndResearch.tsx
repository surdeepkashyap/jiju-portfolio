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
      {/* ─── About & Research Highlights ─────────────────────────────── */}
      <section id="about" className="relative py-24 sm:py-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <SectionHeading
            eyebrow="01 · Cosmic Profile"
            title="Bridging Geometry,"
            italicAccent="Data & the Dark Sector"
            description="A mathematical physicist probing alternative descriptions of gravity and observational cosmology from early-Universe nucleosynthesis to late-time acceleration."
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Editorial Bio */}
            <ParallaxLayer offset={22} className="lg:col-span-6 space-y-5">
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

              {/* Observational Datasets & Methods */}
              <div className="cosmic-panel rounded-2xl p-5 sm:p-6">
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

            {/* 4 Research Highlights */}
            <ParallaxLayer offset={-20} className="lg:col-span-6 grid grid-cols-1 gap-4">
              {RESEARCH_HIGHLIGHTS.map((item, idx) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: 24 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.6, delay: idx * 0.08 }}
                  className="cosmic-panel cosmic-panel-hover rounded-2xl p-5 sm:p-6 flex gap-4 items-start"
                >
                  <span className="font-mono text-xs text-gold-300 border border-gold-400/35 bg-gold-400/10 rounded-lg px-2.5 py-1.5 shrink-0">
                    {item.code}
                  </span>
                  <div>
                    <h3 className="text-base sm:text-lg font-medium text-starlight leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-sm text-nebula leading-relaxed mt-1.5">{item.detail}</p>
                  </div>
                </motion.div>
              ))}
            </ParallaxLayer>
          </div>
        </div>
      </section>

      {/* ─── Research Interests & Interactive Friedmann Lab ──────────── */}
      <section id="research" className="relative py-24 sm:py-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <SectionHeading
            eyebrow="02 · Research Pillars"
            title="Frontiers of"
            italicAccent="Modern Cosmology"
            description="Select any pillar to filter the publication archive below, or explore how dark energy parameters reshape the cosmic expansion rate in real time."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-12">
            {RESEARCH_INTERESTS.map((pillar, idx) => {
              const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
              return (
                <motion.button
                  key={pillar.id}
                  type="button"
                  onClick={() => onSelectTopicFilter(pillar.filterTopic)}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.55, delay: idx * 0.06 }}
                  className="group text-left cosmic-panel cosmic-panel-hover rounded-2xl p-6 flex flex-col justify-between h-full focus:outline-none focus:ring-2 focus:ring-gold-400/50"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <span className="w-10 h-10 rounded-xl bg-gold-400/10 border border-gold-400/30 flex items-center justify-center text-gold-300 group-hover:bg-gold-400/20 transition-colors">
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="font-mono text-[10.5px] text-cosmos-300/90 bg-void/60 border border-cosmos-400/20 px-2.5 py-1 rounded-full">
                        {pillar.displayFormula}
                      </span>
                    </div>
                    <h3 className="font-serif text-2xl text-starlight group-hover:text-gold-300 transition-colors">
                      {pillar.title}
                    </h3>
                    <p className="text-sm text-nebula leading-relaxed mt-2">{pillar.description}</p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono text-gold-300/80 group-hover:text-gold-300">
                    <span>Filter related papers</span>
                    <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Interactive Friedmann Lab */}
          <ParallaxLayer offset={18}>
            <ExpansionExplorer />
          </ParallaxLayer>
        </div>
      </section>
    </>
  );
}
