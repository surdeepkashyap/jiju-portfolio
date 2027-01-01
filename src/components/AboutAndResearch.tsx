import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Compass,
  Database,
  Globe2,
  Orbit,
  Plus,
  Sparkles,
  Trash2,
  Waves,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import type { PublicationTopic } from '../types/cv';
import { EditableText } from './Editable';
import { ExpansionExplorer } from './ExpansionExplorer';
import { ParallaxLayer, SectionHeading } from './ParallaxUI';

const PILLAR_ICONS = [Orbit, Compass, Sparkles, Globe2, Database, Waves];

interface AboutAndResearchProps {
  onSelectTopicFilter: (topic: PublicationTopic) => void;
}

export function AboutAndResearch({ onSelectTopicFilter }: AboutAndResearchProps) {
  const { data, isEditing, updateData } = usePortfolio();
  const { profile, headings, highlights, interests, dataStack } = data;

  return (
    <>
      {/* ─── About & Research Highlights (strictly left rail; right sky open) ─ */}
      <section id="about" className="relative py-24 sm:py-28 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="w-full lg:w-[58%] space-y-5">
            <SectionHeading
              eyebrow={
                <EditableText
                  value={headings.aboutEyebrow}
                  onSave={(v) =>
                    updateData((p) => ({ ...p, headings: { ...p.headings, aboutEyebrow: v } }))
                  }
                />
              }
              title={
                <EditableText
                  value={headings.aboutTitle}
                  onSave={(v) =>
                    updateData((p) => ({ ...p, headings: { ...p.headings, aboutTitle: v } }))
                  }
                />
              }
              italicAccent={
                <EditableText
                  value={headings.aboutAccent}
                  onSave={(v) =>
                    updateData((p) => ({ ...p, headings: { ...p.headings, aboutAccent: v } }))
                  }
                />
              }
              description={
                <EditableText
                  value={headings.aboutDesc}
                  multiline
                  onSave={(v) =>
                    updateData((p) => ({ ...p, headings: { ...p.headings, aboutDesc: v } }))
                  }
                />
              }
            />

            <ParallaxLayer offset={14} className="space-y-5">
              <div className="cosmic-panel rounded-2xl p-6 sm:p-7 reticle-corner">
                {profile.bioParagraphs.map((para, i) => (
                  <div key={i} className={`relative group ${i > 0 ? 'mt-4' : ''}`}>
                    <EditableText
                      as="p"
                      value={para}
                      multiline
                      onSave={(v) =>
                        updateData((p) => {
                          const list = [...p.profile.bioParagraphs];
                          list[i] = v;
                          return { ...p, profile: { ...p.profile, bioParagraphs: list } };
                        })
                      }
                      className="text-sm sm:text-base text-starlight/85 leading-[1.75] font-light block w-full"
                    />
                    {isEditing && profile.bioParagraphs.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateData((p) => ({
                            ...p,
                            profile: {
                              ...p.profile,
                              bioParagraphs: p.profile.bioParagraphs.filter((_, idx) => idx !== i),
                            },
                          }))
                        }
                        className="absolute -right-2 -top-2 p-1 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-300"
                        title="Remove paragraph"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}

                {isEditing && (
                  <button
                    type="button"
                    onClick={() =>
                      updateData((p) => ({
                        ...p,
                        profile: {
                          ...p.profile,
                          bioParagraphs: [...p.profile.bioParagraphs, 'New bio paragraph...'],
                        },
                      }))
                    }
                    className="mt-4 inline-flex items-center gap-1 font-mono text-[10.5px] px-3 py-1 rounded-full border border-gold-400/35 text-gold-300 hover:bg-gold-400/10"
                  >
                    <Plus className="w-3 h-3" /> Add Paragraph
                  </button>
                )}

                <div className="mt-5 pt-4 border-t border-white/[0.08] flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] text-nebula">
                  <span>
                    <strong className="text-gold-300 font-medium">Affiliation:</strong>{' '}
                    <EditableText
                      value={profile.location}
                      onSave={(v) =>
                        updateData((p) => ({ ...p, profile: { ...p.profile, location: v } }))
                      }
                    />
                  </span>
                  <span>
                    <strong className="text-gold-300 font-medium">Ph.D. Advisor:</strong>{' '}
                    <EditableText
                      value={profile.doctoralAdvisor}
                      onSave={(v) =>
                        updateData((p) => ({
                          ...p,
                          profile: { ...p.profile, doctoralAdvisor: v },
                        }))
                      }
                    />
                  </span>
                  <span>
                    <strong className="text-gold-300 font-medium">Membership:</strong> IAGRG
                  </span>
                </div>
              </div>

              {/* 4 Research Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {highlights.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.5, delay: idx * 0.05 }}
                    className="relative cosmic-panel cosmic-panel-hover rounded-2xl p-4 sm:p-5 flex gap-3 items-start"
                  >
                    <span className="font-mono text-[11px] text-gold-300 border border-gold-400/35 bg-gold-400/10 rounded-lg px-2 py-1 shrink-0">
                      {item.code}
                    </span>
                    <div className="flex-1 min-w-0">
                      <EditableText
                        as="h3"
                        value={item.title}
                        onSave={(v) =>
                          updateData((p) => ({
                            ...p,
                            highlights: p.highlights.map((h) =>
                              h.id === item.id ? { ...h, title: v } : h
                            ),
                          }))
                        }
                        className="text-sm font-medium text-starlight leading-snug"
                      />
                      <EditableText
                        as="p"
                        value={item.detail}
                        multiline
                        onSave={(v) =>
                          updateData((p) => ({
                            ...p,
                            highlights: p.highlights.map((h) =>
                              h.id === item.id ? { ...h, detail: v } : h
                            ),
                          }))
                        }
                        className="text-xs text-nebula leading-relaxed mt-1"
                      />
                    </div>
                    {isEditing && (
                      <button
                        type="button"
                        onClick={() =>
                          updateData((p) => ({
                            ...p,
                            highlights: p.highlights.filter((h) => h.id !== item.id),
                          }))
                        }
                        className="p-1 rounded-md text-rose-300 hover:bg-rose-500/15"
                        title="Delete highlight"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </motion.div>
                ))}
              </div>

              {/* Observational Datasets & Methods */}
              <div className="cosmic-panel rounded-2xl p-5">
                <p className="telemetry-label mb-3">Observational Datasets &amp; Inference Stack</p>
                {isEditing ? (
                  <EditableText
                    as="p"
                    value={dataStack.join(', ')}
                    multiline
                    onSave={(v) =>
                      updateData((p) => ({
                        ...p,
                        dataStack: v
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      }))
                    }
                    className="font-mono text-xs text-cosmos-300 leading-relaxed"
                    placeholder="Comma-separated datasets..."
                  />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {dataStack.map((chip) => (
                      <span
                        key={chip}
                        className="font-mono text-[10.5px] px-2.5 py-1 rounded-full border border-cosmos-400/25 bg-cosmos-500/10 text-cosmos-300"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                )}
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
                eyebrow={
                  <EditableText
                    value={headings.researchEyebrow}
                    onSave={(v) =>
                      updateData((p) => ({ ...p, headings: { ...p.headings, researchEyebrow: v } }))
                    }
                  />
                }
                title={
                  <EditableText
                    value={headings.researchTitle}
                    onSave={(v) =>
                      updateData((p) => ({ ...p, headings: { ...p.headings, researchTitle: v } }))
                    }
                  />
                }
                italicAccent={
                  <EditableText
                    value={headings.researchAccent}
                    onSave={(v) =>
                      updateData((p) => ({ ...p, headings: { ...p.headings, researchAccent: v } }))
                    }
                  />
                }
                description={
                  <EditableText
                    value={headings.researchDesc}
                    multiline
                    onSave={(v) =>
                      updateData((p) => ({ ...p, headings: { ...p.headings, researchDesc: v } }))
                    }
                  />
                }
              />

              <ul className="space-y-3">
                {interests.map((pillar, idx) => {
                  const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                  return (
                    <motion.li
                      key={pillar.id}
                      initial={{ opacity: 0, x: -18 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.45, delay: idx * 0.05 }}
                    >
                      <div
                        role={isEditing ? undefined : 'button'}
                        tabIndex={isEditing ? undefined : 0}
                        onClick={() => {
                          if (!isEditing) onSelectTopicFilter(pillar.filterTopic);
                        }}
                        onKeyDown={(e) => {
                          if (!isEditing && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            onSelectTopicFilter(pillar.filterTopic);
                          }
                        }}
                        className="w-full group text-left cosmic-panel cosmic-panel-hover rounded-2xl px-5 py-4 flex items-start gap-4 cursor-pointer focus:outline-none focus:ring-2 focus:ring-gold-400/50"
                      >
                        <span className="w-9 h-9 rounded-xl bg-gold-400/10 border border-gold-400/30 flex items-center justify-center text-gold-300 shrink-0 mt-0.5 group-hover:bg-gold-400/20 transition-colors">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <EditableText
                              as="h3"
                              value={pillar.title}
                              onSave={(v) =>
                                updateData((p) => ({
                                  ...p,
                                  interests: p.interests.map((r) =>
                                    r.id === pillar.id ? { ...r, title: v } : r
                                  ),
                                }))
                              }
                              className="font-serif text-xl sm:text-2xl text-starlight group-hover:text-gold-300 transition-colors leading-tight"
                            />
                            <EditableText
                              value={pillar.displayFormula}
                              onSave={(v) =>
                                updateData((p) => ({
                                  ...p,
                                  interests: p.interests.map((r) =>
                                    r.id === pillar.id ? { ...r, displayFormula: v } : r
                                  ),
                                }))
                              }
                              className="font-mono text-[10px] text-cosmos-300/90 bg-void/65 border border-cosmos-400/20 px-2 py-0.5 rounded-full whitespace-nowrap"
                            />
                          </div>
                          <EditableText
                            as="p"
                            value={pillar.description}
                            multiline
                            onSave={(v) =>
                              updateData((p) => ({
                                ...p,
                                interests: p.interests.map((r) =>
                                  r.id === pillar.id ? { ...r, description: v } : r
                                ),
                              }))
                            }
                            className="text-xs sm:text-sm text-nebula leading-relaxed mt-1"
                          />
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-gold-300/75 group-hover:text-gold-300 shrink-0 mt-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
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
