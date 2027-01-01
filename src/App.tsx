import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { AboutAndResearch } from './components/AboutAndResearch';
import { AwardsAndTeachingSection } from './components/AwardsAndTeachingSection';
import { BigBangHUD } from './components/BigBangHUD';
import { ContactAndFooter } from './components/ContactAndFooter';
import { CosmosCanvas } from './components/CosmosCanvas';
import { DevPortal } from './components/DevPortal';
import { GlobalPresenceSection } from './components/GlobalPresenceSection';
import { HeroSection } from './components/HeroSection';
import { JourneySection } from './components/JourneySection';
import { Navbar } from './components/Navbar';
import { ScrollTelemetryHUD } from './components/ParallaxUI';
import { ProjectsSection } from './components/ProjectsSection';
import { PublicationsSection } from './components/PublicationsSection';
import { PortfolioProvider } from './context/PortfolioContext';
import type { PublicationTopic } from './types/cv';

const SECTION_IDS = [
  'hero',
  'about',
  'research',
  'projects',
  'publications',
  'journey',
  'global',
  'awards',
  'teaching',
  'contact',
];

export function App() {
  const [activeSection, setActiveSection] = useState('hero');
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [selectedTopic, setSelectedTopic] = useState<PublicationTopic | 'All'>('All');
  const [cvPreviewOpen, setCvPreviewOpen] = useState(false);

  // Scroll-spy observer for Navbar and Redshift HUD
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0.1, 0.25, 0.5] }
    );

    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  // Close CV modal on Escape
  useEffect(() => {
    if (!cvPreviewOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCvPreviewOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cvPreviewOpen]);

  const handleSelectTopicFilter = (topic: PublicationTopic) => {
    setSelectedTopic(topic);
    const el = document.getElementById('publications');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <PortfolioProvider>
      <MotionConfig reducedMotion="user">
        <div className="relative min-h-screen text-starlight">
          <CosmosCanvas motionEnabled={motionEnabled} />
          <Navbar
            activeSection={activeSection}
            motionEnabled={motionEnabled}
            onToggleMotion={() => setMotionEnabled((v) => !v)}
          />
          <ScrollTelemetryHUD activeSection={activeSection} />
          <BigBangHUD />

          <main className="relative z-10">
            <HeroSection onOpenCvPreview={() => setCvPreviewOpen(true)} />
            <AboutAndResearch onSelectTopicFilter={handleSelectTopicFilter} />
            <ProjectsSection />
            <PublicationsSection
              selectedTopic={selectedTopic}
              onTopicChange={setSelectedTopic}
            />

            {/* Open Sky Split Window: Stage IV — Planetary Dust Ring (Left caption, Right animation!) */}
            <section
              id="interlude-fusion"
              className="relative min-h-[54vh] px-4 sm:px-6 lg:px-8 flex items-center pointer-events-none select-none"
            >
              <div className="max-w-7xl mx-auto w-full">
                <div className="w-full lg:w-[54%] text-center lg:text-left pt-36 lg:pt-0">
                  <p className="telemetry-label mb-2">Stage IV · 100 → 250 Myr</p>
                  <p className="font-serif italic text-3xl sm:text-4xl text-starlight/90 leading-tight [text-shadow:0_4px_24px_rgba(3,5,11,0.95)]">
                    A swirling proto-planetary dust ring gathers in the void.
                  </p>
                  <p className="mt-3 text-sm text-nebula/90 [text-shadow:0_2px_12px_rgba(3,5,11,0.95)]">
                    Next, gravity compresses the center until a golden Sun ignites, followed by newborn planets and moons.
                  </p>
                </div>
              </div>
            </section>

            <JourneySection />
            <GlobalPresenceSection motionEnabled={motionEnabled} />
            <AwardsAndTeachingSection />
            <ContactAndFooter
              cvPreviewOpen={cvPreviewOpen}
              onOpenCvPreview={() => setCvPreviewOpen(true)}
              onCloseCvPreview={() => setCvPreviewOpen(false)}
            />
          </main>

          {/* Hidden developer login & editor toolbar (only activated via /dev URL) */}
          <DevPortal />
        </div>
      </MotionConfig>
    </PortfolioProvider>
  );
}

export default App;
