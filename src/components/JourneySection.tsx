import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Award, Briefcase, GraduationCap, MapPin, Plane, Trash2 } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import type { TimelineEntry } from '../types/cv';
import { EditableText } from './Editable';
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
  const { data, isEditing, updateData } = usePortfolio();
  const { timeline, headings } = data;

  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 75%', 'end 65%'],
  });
  const spineScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  const updateEntry = (id: string, patch: Partial<TimelineEntry>) => {
    updateData((p) => ({
      ...p,
      timeline: p.timeline.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  return (
    <section id="journey" className="relative py-24 sm:py-28 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="w-full lg:w-[58%]">
          <SectionHeading
            eyebrow={
              <EditableText
                value={headings.journeyEyebrow}
                onSave={(v) =>
                  updateData((p) => ({ ...p, headings: { ...p.headings, journeyEyebrow: v } }))
                }
              />
            }
            title={
              <EditableText
                value={headings.journeyTitle}
                onSave={(v) =>
                  updateData((p) => ({ ...p, headings: { ...p.headings, journeyTitle: v } }))
                }
              />
            }
            italicAccent={
              <EditableText
                value={headings.journeyAccent}
                onSave={(v) =>
                  updateData((p) => ({ ...p, headings: { ...p.headings, journeyAccent: v } }))
                }
              />
            }
            description={
              <EditableText
                value={headings.journeyDesc}
                multiline
                onSave={(v) =>
                  updateData((p) => ({ ...p, headings: { ...p.headings, journeyDesc: v } }))
                }
              />
            }
          />

          {/* Clean single-rail left-aligned timeline so the right sky stays 100% unobstructed */}
          <div ref={containerRef} className="relative pl-12 sm:pl-14">
            <div className="absolute left-5 top-0 bottom-0 w-px bg-white/10" />
            <motion.div
              style={{ scaleY: spineScale }}
              className="absolute left-5 top-0 bottom-0 w-[2px] origin-top bg-gradient-to-b from-gold-300 via-cosmos-400 to-gold-400 shadow-[0_0_16px_rgba(240,200,120,0.65)]"
            />

            <div className="space-y-6">
              {timeline.map((item) => {
                const Icon = ICON_MAP[item.category];
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.5 }}
                    className="relative"
                  >
                    <div className="absolute -left-[2.9rem] sm:-left-[3.35rem] top-5 z-10 w-10 h-10 rounded-full border border-gold-400/50 bg-obsidian flex items-center justify-center shadow-[0_0_24px_rgba(240,200,120,0.28)]">
                      <Icon className="w-4 h-4 text-gold-300" />
                    </div>

                    <div className="cosmic-panel cosmic-panel-hover rounded-2xl p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-[10px] tracking-[0.18em] uppercase px-2.5 py-0.5 rounded-full border border-cosmos-400/30 bg-cosmos-500/10 text-cosmos-300">
                          {LABEL_MAP[item.category]}
                        </span>
                        <div className="flex items-center gap-2">
                          <EditableText
                            value={item.period}
                            onSave={(v) => updateEntry(item.id, { period: v })}
                            className="font-mono text-[11px] text-gold-300"
                          />
                          {isEditing && (
                            <button
                              type="button"
                              onClick={() =>
                                updateData((p) => ({
                                  ...p,
                                  timeline: p.timeline.filter((t) => t.id !== item.id),
                                }))
                              }
                              className="p-1 rounded-md border border-rose-400/30 text-rose-300 hover:bg-rose-500/15"
                              title="Delete timeline entry"
                              aria-label="Delete timeline entry"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <EditableText
                        as="h3"
                        value={item.role}
                        onSave={(v) => updateEntry(item.id, { role: v })}
                        className="font-serif text-2xl text-starlight leading-snug block"
                      />
                      <EditableText
                        as="p"
                        value={item.institution}
                        onSave={(v) => updateEntry(item.id, { institution: v })}
                        className="text-sm font-medium text-starlight/90 mt-0.5 block"
                      />
                      <p className="inline-flex items-center gap-1.5 text-xs text-nebula mt-1">
                        <MapPin className="w-3.5 h-3.5 text-gold-400/80 shrink-0" />
                        <EditableText
                          value={item.location}
                          onSave={(v) => updateEntry(item.id, { location: v })}
                        />
                      </p>
                      {(item.details || isEditing) && (
                        <EditableText
                          as="p"
                          value={item.details ?? ''}
                          multiline
                          onSave={(v) => updateEntry(item.id, { details: v || undefined })}
                          placeholder="Add optional details..."
                          className="text-xs sm:text-sm text-nebula/90 leading-relaxed mt-3 pt-3 border-t border-white/[0.06] block"
                        />
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
