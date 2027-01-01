import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Globe2, MapPin, Mic2, Sparkles, Trash2 } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { GLOBE_PINS } from '../data/cvData';
import type { GlobePin } from '../types/cv';
import { EditableText } from './Editable';
import { SectionHeading } from './ParallaxUI';
import { ResearchGlobe } from './ResearchGlobe';

interface GlobalPresenceSectionProps {
  motionEnabled: boolean;
}

type TabKey = 'talks' | 'international' | 'other';

export function GlobalPresenceSection({ motionEnabled }: GlobalPresenceSectionProps) {
  const { data, isEditing, updateData } = usePortfolio();
  const { talks, internationalEvents, otherEvents, headings } = data;

  const [selectedPinId, setSelectedPinId] = useState<string>('pin-hefei');
  const [activeTab, setActiveTab] = useState<TabKey>('talks');

  const handleSelectPin = (pin: GlobePin) => {
    setSelectedPinId(pin.id);
  };

  const focusCity = (city: string) => {
    const match = GLOBE_PINS.find((p) => p.city.toLowerCase() === city.toLowerCase());
    if (match) setSelectedPinId(match.id);
  };

  return (
    <section id="global" className="relative py-24 sm:py-28 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="w-full lg:w-[58%] space-y-8">
          <SectionHeading
            eyebrow={
              <EditableText
                value={headings.globalEyebrow}
                onSave={(v) =>
                  updateData((p) => ({ ...p, headings: { ...p.headings, globalEyebrow: v } }))
                }
              />
            }
            title={
              <EditableText
                value={headings.globalTitle}
                onSave={(v) =>
                  updateData((p) => ({ ...p, headings: { ...p.headings, globalTitle: v } }))
                }
              />
            }
            italicAccent={
              <EditableText
                value={headings.globalAccent}
                onSave={(v) =>
                  updateData((p) => ({ ...p, headings: { ...p.headings, globalAccent: v } }))
                }
              />
            }
            description={
              <EditableText
                value={headings.globalDesc}
                multiline
                onSave={(v) =>
                  updateData((p) => ({ ...p, headings: { ...p.headings, globalDesc: v } }))
                }
              />
            }
          />

          {/* Interactive 3D Globe */}
          <div>
            <ResearchGlobe
              selectedPinId={selectedPinId}
              onSelectPin={handleSelectPin}
              motionEnabled={motionEnabled}
            />
          </div>

          {/* Tabbed Talks & Conferences */}
          <div>
            <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-full border border-white/12 bg-obsidian/70 backdrop-blur-md mb-6">
              {[
                { key: 'talks' as const, label: `Talks & Posters (${talks.length})`, Icon: Mic2 },
                {
                  key: 'international' as const,
                  label: `International (${internationalEvents.length})`,
                  Icon: Globe2,
                },
                {
                  key: 'other' as const,
                  label: `Other Events (${otherEvents.length})`,
                  Icon: Sparkles,
                },
              ].map(({ key, label, Icon }) => {
                const active = activeTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={`relative inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium transition-colors ${
                      active ? 'text-void' : 'text-nebula hover:text-starlight'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="global-tab-pill"
                        className="absolute inset-0 rounded-full bg-gradient-to-r from-gold-300 to-gold-400"
                        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      />
                    )}
                    <Icon className="w-3.5 h-3.5 relative z-10" />
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              {activeTab === 'talks' && (
                <motion.div
                  key="talks"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.28 }}
                  className="space-y-3"
                >
                  <p className="inline-block font-mono text-[10.5px] uppercase tracking-[0.16em] text-starlight/85 bg-obsidian/75 border border-white/10 px-3 py-1 rounded-full backdrop-blur-sm mb-2">
                    Talk / Presentation [In-Person]
                  </p>
                  {talks.map((talk) => (
                    <article
                      key={talk.id}
                      className="cosmic-panel cosmic-panel-hover rounded-2xl p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <span
                          className={`font-mono text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                            talk.type === 'Invited Talk'
                              ? 'border-gold-400/45 bg-gold-400/12 text-gold-300'
                              : talk.type === 'Lecture'
                              ? 'border-cosmos-400/40 bg-cosmos-500/15 text-cosmos-300'
                              : 'border-white/15 bg-white/[0.04] text-starlight/85'
                          }`}
                        >
                          {talk.type}
                        </span>
                        <div className="flex items-center gap-2">
                          <EditableText
                            value={String(talk.year)}
                            onSave={(v) => {
                              const n = parseInt(v, 10);
                              if (!Number.isNaN(n)) {
                                updateData((p) => ({
                                  ...p,
                                  talks: p.talks.map((t) =>
                                    t.id === talk.id ? { ...t, year: n } : t
                                  ),
                                }));
                              }
                            }}
                            className="font-mono text-[11px] text-gold-300"
                          />
                          {isEditing && (
                            <button
                              type="button"
                              onClick={() =>
                                updateData((p) => ({
                                  ...p,
                                  talks: p.talks.filter((t) => t.id !== talk.id),
                                }))
                              }
                              className="p-1 rounded-md border border-rose-400/30 text-rose-300 hover:bg-rose-500/15"
                              title="Delete talk"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <h3 className="text-base font-medium text-starlight leading-snug">
                        “
                        <EditableText
                          value={talk.title}
                          onSave={(v) =>
                            updateData((p) => ({
                              ...p,
                              talks: p.talks.map((t) =>
                                t.id === talk.id ? { ...t, title: v } : t
                              ),
                            }))
                          }
                        />
                        ”
                      </h3>
                      <EditableText
                        as="p"
                        value={talk.event}
                        onSave={(v) =>
                          updateData((p) => ({
                            ...p,
                            talks: p.talks.map((t) =>
                              t.id === talk.id ? { ...t, event: v } : t
                            ),
                          }))
                        }
                        className="text-xs sm:text-sm text-nebula mt-1.5 block"
                      />
                      <p className="inline-flex items-center gap-1.5 text-xs text-cosmos-300/90 mt-2">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <EditableText
                          value={talk.venue}
                          onSave={(v) =>
                            updateData((p) => ({
                              ...p,
                              talks: p.talks.map((t) =>
                                t.id === talk.id ? { ...t, venue: v } : t
                              ),
                            }))
                          }
                        />
                      </p>
                    </article>
                  ))}
                </motion.div>
              )}

              {activeTab === 'international' && (
                <motion.div
                  key="international"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.28 }}
                  className="space-y-3"
                >
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-nebula mb-2">
                    Participation in International Events [In-Person] — Click card to orbit globe
                  </p>
                  {internationalEvents.map((ev) => {
                    const isFocused =
                      selectedPinId === GLOBE_PINS.find((p) => p.city === ev.city)?.id;
                    return (
                      <div
                        key={ev.id}
                        role={isEditing ? undefined : 'button'}
                        tabIndex={isEditing ? undefined : 0}
                        onClick={() => {
                          if (!isEditing) focusCity(ev.city);
                        }}
                        onKeyDown={(e) => {
                          if (!isEditing && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            focusCity(ev.city);
                          }
                        }}
                        className={`w-full text-left cosmic-panel cosmic-panel-hover rounded-2xl p-5 cursor-pointer transition-all ${
                          isFocused ? 'border-gold-400/55 ring-1 ring-gold-400/30' : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <span className="font-mono text-[10.5px] uppercase tracking-wider text-cosmos-300">
                            {ev.city}, {ev.country}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-gold-300">
                              <Calendar className="w-3 h-3" />{' '}
                              <EditableText
                                value={ev.dates}
                                onSave={(v) =>
                                  updateData((p) => ({
                                    ...p,
                                    internationalEvents: p.internationalEvents.map((x) =>
                                      x.id === ev.id ? { ...x, dates: v } : x
                                    ),
                                  }))
                                }
                              />
                            </span>
                            {isEditing && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateData((p) => ({
                                    ...p,
                                    internationalEvents: p.internationalEvents.filter(
                                      (x) => x.id !== ev.id
                                    ),
                                  }));
                                }}
                                className="p-1 rounded-md border border-rose-400/30 text-rose-300 hover:bg-rose-500/15"
                                title="Delete event"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <EditableText
                          as="h3"
                          value={ev.title}
                          onSave={(v) =>
                            updateData((p) => ({
                              ...p,
                              internationalEvents: p.internationalEvents.map((x) =>
                                x.id === ev.id ? { ...x, title: v } : x
                              ),
                            }))
                          }
                          className="text-base font-medium text-starlight leading-snug block"
                        />
                        <EditableText
                          as="p"
                          value={ev.venue}
                          onSave={(v) =>
                            updateData((p) => ({
                              ...p,
                              internationalEvents: p.internationalEvents.map((x) =>
                                x.id === ev.id ? { ...x, venue: v } : x
                              ),
                            }))
                          }
                          className="text-xs sm:text-sm text-nebula mt-1.5 block"
                        />
                      </div>
                    );
                  })}
                </motion.div>
              )}

              {activeTab === 'other' && (
                <motion.div
                  key="other"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.28 }}
                  className="space-y-3"
                >
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-nebula mb-2">
                    Workshops, Annual Conferences &amp; Webinars
                  </p>
                  {otherEvents.map((ev) => (
                    <article
                      key={ev.id}
                      className="cosmic-panel cosmic-panel-hover rounded-2xl p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border border-white/15 bg-white/[0.03] text-nebula">
                          {ev.inPerson ? 'In-Person' : 'Workshop / Webinar'}
                        </span>
                        <div className="flex items-center gap-2">
                          <EditableText
                            value={String(ev.year)}
                            onSave={(v) => {
                              const n = parseInt(v, 10);
                              if (!Number.isNaN(n)) {
                                updateData((p) => ({
                                  ...p,
                                  otherEvents: p.otherEvents.map((x) =>
                                    x.id === ev.id ? { ...x, year: n } : x
                                  ),
                                }));
                              }
                            }}
                            className="font-mono text-[11px] text-gold-300"
                          />
                          {isEditing && (
                            <button
                              type="button"
                              onClick={() =>
                                updateData((p) => ({
                                  ...p,
                                  otherEvents: p.otherEvents.filter((x) => x.id !== ev.id),
                                }))
                              }
                              className="p-1 rounded-md border border-rose-400/30 text-rose-300 hover:bg-rose-500/15"
                              title="Delete event"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <EditableText
                        as="h3"
                        value={ev.title}
                        onSave={(v) =>
                          updateData((p) => ({
                            ...p,
                            otherEvents: p.otherEvents.map((x) =>
                              x.id === ev.id ? { ...x, title: v } : x
                            ),
                          }))
                        }
                        className="text-base font-medium text-starlight leading-snug block"
                      />
                      <EditableText
                        as="p"
                        value={ev.venue}
                        onSave={(v) =>
                          updateData((p) => ({
                            ...p,
                            otherEvents: p.otherEvents.map((x) =>
                              x.id === ev.id ? { ...x, venue: v } : x
                            ),
                          }))
                        }
                        className="text-xs sm:text-sm text-nebula mt-1 block"
                      />
                    </article>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
