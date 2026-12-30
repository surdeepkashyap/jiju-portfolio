import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Globe2, MapPin, Mic2, Sparkles } from 'lucide-react';
import { GLOBE_PINS, INTERNATIONAL_EVENTS, OTHER_EVENTS, TALKS } from '../data/cvData';
import type { GlobePin } from '../types/cv';
import { SectionHeading } from './ParallaxUI';
import { ResearchGlobe } from './ResearchGlobe';

interface GlobalPresenceSectionProps {
  motionEnabled: boolean;
}

type TabKey = 'talks' | 'international' | 'other';

export function GlobalPresenceSection({ motionEnabled }: GlobalPresenceSectionProps) {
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
    <section id="global" className="relative py-24 sm:py-32 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <SectionHeading
          eyebrow="05 · Global Footprint"
          title="International Events,"
          italicAccent="Talks & Lectures"
          description="Explore an interactive 3D orbit of collaborations, postdoctoral research, and in-person presentations across China, India, Italy, Norway, Egypt, Thailand, and Vietnam."
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Interactive 3D Globe */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <ResearchGlobe
              selectedPinId={selectedPinId}
              onSelectPin={handleSelectPin}
              motionEnabled={motionEnabled}
            />
          </div>

          {/* Right Column: Tabbed Talks & Conferences */}
          <div className="lg:col-span-7">
            <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-full border border-white/12 bg-obsidian/70 backdrop-blur-md mb-6">
              {[
                { key: 'talks' as const, label: `Talks & Posters (${TALKS.length})`, Icon: Mic2 },
                {
                  key: 'international' as const,
                  label: `International (${INTERNATIONAL_EVENTS.length})`,
                  Icon: Globe2,
                },
                {
                  key: 'other' as const,
                  label: `Other Events (${OTHER_EVENTS.length})`,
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
                  {TALKS.map((talk) => (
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
                        <span className="font-mono text-[11px] text-gold-300">{talk.year}</span>
                      </div>
                      <h3 className="text-base font-medium text-starlight leading-snug">
                        “{talk.title}”
                      </h3>
                      <p className="text-xs sm:text-sm text-nebula mt-1.5">{talk.event}</p>
                      <p className="inline-flex items-center gap-1.5 text-xs text-cosmos-300/90 mt-2">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>{talk.venue}</span>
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
                  {INTERNATIONAL_EVENTS.map((ev) => {
                    const isFocused = selectedPinId === GLOBE_PINS.find((p) => p.city === ev.city)?.id;
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => focusCity(ev.city)}
                        className={`w-full text-left cosmic-panel cosmic-panel-hover rounded-2xl p-5 transition-all ${
                          isFocused ? 'border-gold-400/55 ring-1 ring-gold-400/30' : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <span className="font-mono text-[10.5px] uppercase tracking-wider text-cosmos-300">
                            {ev.city}, {ev.country}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-gold-300">
                            <Calendar className="w-3 h-3" /> {ev.dates}
                          </span>
                        </div>
                        <h3 className="text-base font-medium text-starlight leading-snug">
                          {ev.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-nebula mt-1.5">{ev.venue}</p>
                      </button>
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
                  {OTHER_EVENTS.map((ev) => (
                    <article
                      key={ev.id}
                      className="cosmic-panel cosmic-panel-hover rounded-2xl p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border border-white/15 bg-white/[0.03] text-nebula">
                          {ev.inPerson ? 'In-Person' : 'Workshop / Webinar'}
                        </span>
                        <span className="font-mono text-[11px] text-gold-300">{ev.year}</span>
                      </div>
                      <h3 className="text-base font-medium text-starlight leading-snug">
                        {ev.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-nebula mt-1">{ev.venue}</p>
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
