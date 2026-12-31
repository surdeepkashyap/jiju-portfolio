import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { AboutAndResearch } from './components/AboutAndResearch';
import { AwardsAndTeachingSection } from './components/AwardsAndTeachingSection';
import { BigBangHUD } from './components/BigBangHUD';
import { ContactAndFooter } from './components/ContactAndFooter';
import { CosmosCanvas } from './components/CosmosCanvas';
import { GlobalPresenceSection } from './components/GlobalPresenceSection';
import { HeroSection } from './components/HeroSection';
import { JourneySection } from './components/JourneySection';
import { Navbar } from './components/Navbar';
import { ScrollTelemetryHUD } from './components/ParallaxUI';
import { PublicationsSection } from './components/PublicationsSection';
import type { PublicationTopic } from './types/cv';

const SECTION_IDS = [
  'hero',
  'about',
  'research',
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
          <PublicationsSection
            selectedTopic={selectedTopic}
            onTopicChange={setSelectedTopic}
          />
          <JourneySection />
          <GlobalPresenceSection motionEnabled={motionEnabled} />
          <AwardsAndTeachingSection />
          <ContactAndFooter
            cvPreviewOpen={cvPreviewOpen}
            onOpenCvPreview={() => setCvPreviewOpen(true)}
            onCloseCvPreview={() => setCvPreviewOpen(false)}
          />
        </main>
      </div>
    </MotionConfig>
  );
}

export default App;
