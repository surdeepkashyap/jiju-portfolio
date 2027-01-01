import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Menu, Pause, Play, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

interface NavbarProps {
  activeSection: string;
  motionEnabled: boolean;
  onToggleMotion: () => void;
}

const NAV_ITEMS = [
  { id: 'about', label: 'About' },
  { id: 'research', label: 'Research' },
  { id: 'publications', label: 'Publications' },
  { id: 'journey', label: 'Journey' },
  { id: 'global', label: 'Talks & Globe' },
  { id: 'awards', label: 'Awards' },
  { id: 'teaching', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
];

export function Navbar({ activeSection, motionEnabled, onToggleMotion }: NavbarProps) {
  const { data } = usePortfolio();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const displayName = data.profile.name.replace(/^Dr\.\s+/i, '');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'bg-void/80 backdrop-blur-xl border-b border-white/[0.08] py-2.5'
          : 'bg-transparent py-4'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Profile Portrait Avatar + Name */}
        <a
          href="#hero"
          className="group flex items-center gap-2.5 focus:outline-none shrink-0"
          aria-label="Back to top"
        >
          <span className="relative w-9 h-9 rounded-full overflow-hidden border border-gold-400/50 bg-obsidian shadow-[0_0_16px_-4px_rgba(240,200,120,0.45)] group-hover:border-gold-300 transition-colors shrink-0">
            <img
              src={data.profile.photoUrl}
              alt={data.profile.name}
              className="w-full h-full object-cover object-top"
            />
          </span>
          <div className="hidden sm:flex flex-col leading-none">
            <span className="font-serif text-lg tracking-tight text-starlight">
              {displayName}
            </span>
            <span className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-nebula/80 mt-0.5">
              Cosmology · USTC
            </span>
          </div>
        </a>

        {/* Desktop Links */}
        <nav className="hidden lg:flex items-center gap-1 bg-obsidian/55 backdrop-blur-md border border-white/[0.07] rounded-full px-2 py-1">
          {NAV_ITEMS.map((item) => {
            const active = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`relative px-3 py-1.5 rounded-full text-xs font-medium tracking-wide transition-colors ${
                  active ? 'text-gold-300' : 'text-nebula hover:text-starlight'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    className="absolute inset-0 rounded-full bg-gold-400/12 border border-gold-400/35"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleMotion}
            className="w-9 h-9 rounded-full flex items-center justify-center border border-white/12 bg-obsidian/65 text-nebula hover:text-gold-300 hover:border-gold-400/40 transition-colors"
            title={motionEnabled ? 'Pause cosmic 3D motion' : 'Resume cosmic 3D motion'}
            aria-label={motionEnabled ? 'Pause cosmic 3D motion' : 'Resume cosmic 3D motion'}
          >
            {motionEnabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <a
            href={data.profile.cvPdfUrl}
            download={data.profile.cvFileName}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-gradient-to-r from-gold-400 to-gold-500 text-void shadow-[0_0_24px_-6px_rgba(240,200,120,0.65)] hover:from-gold-300 hover:to-gold-400 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CV</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden w-9 h-9 rounded-full flex items-center justify-center border border-white/12 bg-obsidian/70 text-starlight"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
            className="lg:hidden mx-4 mt-2 rounded-2xl cosmic-panel p-4 flex flex-col gap-1"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setMobileOpen(false)}
                className={`px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  activeSection === item.id
                    ? 'bg-gold-400/15 text-gold-300'
                    : 'text-nebula hover:bg-white/5 hover:text-starlight'
                }`}
              >
                {item.label}
              </a>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
