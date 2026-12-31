import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  ExternalLink,
  LayoutGrid,
  List,
  Search,
  X,
} from 'lucide-react';
import { buildBibTex, JOURNAL_DISTRIBUTION, PROFILE, PUBLICATIONS } from '../data/cvData';
import type { Publication, PublicationTopic } from '../types/cv';
import { SectionHeading } from './ParallaxUI';

interface PublicationsSectionProps {
  selectedTopic: PublicationTopic | 'All';
  onTopicChange: (topic: PublicationTopic | 'All') => void;
}

const ALL_TOPICS: Array<PublicationTopic | 'All'> = [
  'All',
  'Teleparallel / f(T)',
  'Symmetric Teleparallel / f(Q)',
  'Cosmography',
  'Cosmological Tensions',
  'Dark Energy / VCDM',
  'BBN & Baryogenesis',
  'Gravitational Waves',
  'Modified Gravity & Theory',
];

const YEARS = ['All', 2026, 2025, 2024, 2023] as const;

export function PublicationsSection({
  selectedTopic,
  onTopicChange,
}: PublicationsSectionProps) {
  const [query, setQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<'All' | number>('All');
  const [selectedQuartile, setSelectedQuartile] = useState<'All' | 'Q1' | 'Q2'>('All');
  const [selectedJournal, setSelectedJournal] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [bibtexPub, setBibtexPub] = useState<Publication | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PUBLICATIONS.filter((p) => {
      if (selectedYear !== 'All' && p.year !== selectedYear) return false;
      if (selectedQuartile !== 'All' && p.quartile !== selectedQuartile) return false;
      if (selectedJournal !== 'All' && p.journalShort !== selectedJournal) return false;
      if (selectedTopic !== 'All' && !p.topics.includes(selectedTopic)) return false;
      if (q) {
        const hay = `${p.title} ${p.authors.join(' ')} ${p.journal} ${p.journalShort} ${p.doi}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [query, selectedYear, selectedQuartile, selectedJournal, selectedTopic]);

  const maxJournalCount = Math.max(...JOURNAL_DISTRIBUTION.map((j) => j.count));

  const copyBibTex = (pub: Publication) => {
    navigator.clipboard.writeText(buildBibTex(pub));
    setCopiedId(pub.id);
    setTimeout(() => setCopiedId((curr) => (curr === pub.id ? null : curr)), 1800);
  };

  const resetFilters = () => {
    setQuery('');
    setSelectedYear('All');
    setSelectedQuartile('All');
    setSelectedJournal('All');
    onTopicChange('All');
  };

  const hasActiveFilters =
    query.trim() !== '' ||
    selectedYear !== 'All' ||
    selectedQuartile !== 'All' ||
    selectedJournal !== 'All' ||
    selectedTopic !== 'All';

  return (
    <section id="publications" className="relative py-24 sm:py-28 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="w-full lg:w-[58%]">
        <SectionHeading
          eyebrow="03 · Peer-Reviewed Archive"
          title="Selected & Complete"
          italicAccent="Publications"
          description="28 peer-reviewed articles (27 Q1 and 1 Q2), ordered by journal quality and impact as presented in the curriculum vitae. Every entry includes direct DOI access and BibTeX export."
        />

        {/* Journal Distribution Bar Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65 }}
          className="cosmic-panel rounded-2xl p-5 sm:p-6 mb-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <span className="telemetry-label">Journal Distribution (Click bar to filter)</span>
            <span className="font-mono text-[11px] text-nebula">
              27 Q1 · 1 Q2 · Total: <strong className="text-starlight">28</strong>
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-3">
            {JOURNAL_DISTRIBUTION.map((j) => {
              const active = selectedJournal === j.short;
              return (
                <button
                  key={j.short}
                  type="button"
                  onClick={() => setSelectedJournal((curr) => (curr === j.short ? 'All' : j.short))}
                  title={`${j.full} (${j.count})`}
                  className={`text-left group focus:outline-none p-1.5 rounded-lg transition-colors ${
                    active ? 'bg-gold-400/12' : 'hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span
                      className={`font-mono truncate pr-2 ${
                        active ? 'text-gold-300 font-semibold' : 'text-starlight/85 group-hover:text-starlight'
                      }`}
                    >
                      {j.short}
                    </span>
                    <span className="font-mono text-[11px] text-nebula">{j.count}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        active
                          ? 'bg-gold-300'
                          : j.q1
                          ? 'bg-gradient-to-r from-cosmos-400 to-gold-400/90'
                          : 'bg-nebula/60'
                      }`}
                      style={{ width: `${(j.count / maxJournalCount) * 100}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Controls Panel */}
        <div className="cosmic-panel rounded-2xl p-4 sm:p-5 mb-8 space-y-4">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1 max-w-xl">
              <Search className="w-4 h-4 text-nebula absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, co-author, journal, or DOI..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-void/70 border border-white/12 text-sm text-starlight placeholder:text-nebula/60 focus:outline-none focus:border-gold-400/50 transition-colors"
              />
            </div>

            {/* Right Controls: Quartile + Year + View Mode */}
            <div className="flex flex-wrap items-center gap-2">
              {(['All', 'Q1', 'Q2'] as const).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setSelectedQuartile(q)}
                  className={`font-mono text-xs px-3 py-1.5 rounded-full border transition-all ${
                    selectedQuartile === q
                      ? 'border-gold-400/60 bg-gold-400/15 text-gold-300'
                      : 'border-white/10 text-nebula hover:text-starlight'
                  }`}
                >
                  {q}
                </button>
              ))}

              <span className="h-5 w-px bg-white/10 mx-1 hidden sm:block" />

              <select
                value={selectedYear}
                onChange={(e) =>
                  setSelectedYear(e.target.value === 'All' ? 'All' : Number(e.target.value))
                }
                aria-label="Filter publications by year"
                className="font-mono text-xs px-3 py-1.5 rounded-full bg-void/80 border border-white/12 text-starlight focus:outline-none focus:border-gold-400/50"
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y === 'All' ? 'All Years' : y}
                  </option>
                ))}
              </select>

              <div className="inline-flex items-center rounded-full border border-white/12 bg-void/60 p-0.5 ml-auto">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  className={`p-1.5 rounded-full transition-colors ${
                    viewMode === 'list' ? 'bg-gold-400/20 text-gold-300' : 'text-nebula hover:text-starlight'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  className={`p-1.5 rounded-full transition-colors ${
                    viewMode === 'grid' ? 'bg-gold-400/20 text-gold-300' : 'text-nebula hover:text-starlight'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Topic Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {ALL_TOPICS.map((topic) => {
              const active = selectedTopic === topic;
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => onTopicChange(topic)}
                  className={`font-mono text-[10.5px] px-3 py-1 rounded-full border transition-all ${
                    active
                      ? 'border-cosmos-400/60 bg-cosmos-500/20 text-cosmos-300'
                      : 'border-white/10 bg-white/[0.02] text-nebula hover:border-white/25 hover:text-starlight'
                  }`}
                >
                  {topic}
                </button>
              );
            })}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-mono text-[10.5px] px-3 py-1 rounded-full text-gold-300 hover:bg-gold-400/10 inline-flex items-center gap-1 ml-auto"
              >
                <X className="w-3 h-3" /> Reset
              </button>
            )}
          </div>

          <p className="font-mono text-[11px] text-nebula">
            Showing <strong className="text-starlight">{filtered.length}</strong> of{' '}
            {PUBLICATIONS.length} publications
            {selectedJournal !== 'All' && (
              <span className="text-gold-300"> · Journal: {selectedJournal}</span>
            )}
          </p>
        </div>

        {/* Publications Output */}
        {filtered.length === 0 ? (
          <div className="cosmic-panel rounded-2xl p-12 text-center">
            <p className="font-serif text-2xl text-starlight">No publications match these filters.</p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 font-mono text-xs px-4 py-2 rounded-full border border-gold-400/40 text-gold-300 hover:bg-gold-400/10"
            >
              Show all 28 publications
            </button>
          </div>
        ) : (
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
                : 'flex flex-col gap-3'
            }
          >
            <AnimatePresence mode="popLayout">
              {filtered.map((pub) => {
                const isCopied = copiedId === pub.id;
                return (
                  <motion.article
                    key={pub.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.28 }}
                    className="cosmic-panel cosmic-panel-hover rounded-2xl p-5 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10.5px] text-nebula/80">
                            #{String(pub.id).padStart(2, '0')}
                          </span>
                          <span
                            className={`font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                              pub.quartile === 'Q1'
                                ? 'border-teal-400/35 bg-teal-400/10 text-teal-300'
                                : 'border-cosmos-400/35 bg-cosmos-400/10 text-cosmos-300'
                            }`}
                          >
                            {pub.quartile}
                          </span>
                          <span className="font-mono text-[11px] text-gold-300">{pub.year}</span>
                          {pub.status && (
                            <span className="font-mono text-[10px] px-2 py-0.5 rounded-full border border-gold-400/40 bg-gold-400/10 text-gold-300">
                              {pub.status}
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[11px] text-nebula">
                          {pub.journal}
                        </span>
                      </div>

                      <h3 className="text-base sm:text-[17px] font-medium text-starlight leading-snug">
                        {pub.title}
                      </h3>

                      <p className="mt-1.5 text-xs sm:text-sm text-nebula leading-relaxed">
                        {pub.authors.map((author, idx) => {
                          const isSelf = author === PROFILE.shortName;
                          return (
                            <span key={author + idx}>
                              {idx > 0 && ', '}
                              <span
                                className={
                                  isSelf
                                    ? 'text-gold-300 font-medium underline decoration-gold-400/40 underline-offset-4'
                                    : ''
                                }
                              >
                                {author}
                              </span>
                            </span>
                          );
                        })}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/[0.06]">
                      <div className="flex flex-wrap gap-1.5">
                        {pub.topics.map((t) => (
                          <span
                            key={t}
                            className="font-mono text-[9.5px] px-2 py-0.5 rounded bg-white/[0.04] text-nebula/90"
                          >
                            {t}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => copyBibTex(pub)}
                          className="inline-flex items-center gap-1 font-mono text-[11px] px-2.5 py-1 rounded-full border border-white/12 text-nebula hover:text-starlight hover:border-white/30 transition-colors"
                          title="Copy BibTeX citation"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3 h-3 text-teal-300" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> BibTeX
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setBibtexPub(pub)}
                          className="font-mono text-[11px] px-2.5 py-1 rounded-full border border-white/12 text-nebula hover:text-gold-300 hover:border-gold-400/35 transition-colors"
                        >
                          Cite
                        </button>
                        <a
                          href={`https://doi.org/${pub.doi}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[11px] px-3 py-1 rounded-full border border-cosmos-400/35 bg-cosmos-500/10 text-cosmos-300 hover:bg-cosmos-500/20 hover:border-cosmos-300/60 transition-all"
                        >
                          DOI <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )}
        </div>
      </div>

      {/* BibTeX Citation Modal */}
      <AnimatePresence>
        {bibtexPub && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-void/80 backdrop-blur-md p-4"
            onClick={() => setBibtexPub(null)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl cosmic-panel rounded-2xl p-6 border border-gold-400/35"
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <span className="telemetry-label">BibTeX Citation</span>
                  <h4 className="font-serif text-2xl text-starlight mt-1 leading-snug">
                    {bibtexPub.title}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setBibtexPub(null)}
                  className="p-2 rounded-full border border-white/15 text-nebula hover:text-starlight"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <pre className="p-4 rounded-xl bg-void/90 border border-white/10 font-mono text-xs text-cosmos-300 overflow-x-auto leading-relaxed">
                {buildBibTex(bibtexPub)}
              </pre>
              <div className="mt-4 flex items-center justify-end gap-3">
                <a
                  href={`https://doi.org/${bibtexPub.doi}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-nebula hover:text-starlight"
                >
                  Open doi.org/{bibtexPub.doi} <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => copyBibTex(bibtexPub)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-gold-400 text-void hover:bg-gold-300 transition-colors"
                >
                  {copiedId === bibtexPub.id ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy BibTeX
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
