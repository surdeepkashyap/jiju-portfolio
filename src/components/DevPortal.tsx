import { useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CloudUpload,
  Download,
  Edit3,
  FolderPlus,
  Loader2,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import type { ProjectItem, Publication, PublicationTopic } from '../types/cv';

type AddModalType = null | 'project' | 'publication' | 'award' | 'talk' | 'timeline';

export function DevPortal() {
  const {
    isDevAuthenticated,
    isEditing,
    showDevLogin,
    lastSavedAt,
    saveState,
    saveError,
    hasUnpublishedChanges,
    setIsEditing,
    closeDevLogin,
    login,
    logout,
    updateData,
    publishChanges,
    resetToDefaults,
    exportJson,
    importJson,
  } = usePortfolio();

  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [checking, setChecking] = useState(false);

  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [addModal, setAddModal] = useState<AddModalType>(null);
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Add Project form
  const [projTitle, setProjTitle] = useState('');
  const [projPeriod, setProjPeriod] = useState('2026 – Present');
  const [projStatus, setProjStatus] = useState<ProjectItem['status']>('Ongoing');
  const [projSummary, setProjSummary] = useState('');
  const [projTags, setProjTags] = useState('');
  const [projLink, setProjLink] = useState('');

  // Add Publication form
  const [pubTitle, setPubTitle] = useState('');
  const [pubAuthors, setPubAuthors] = useState('S S Mishra');
  const [pubYear, setPubYear] = useState('2026');
  const [pubJournal, setPubJournal] = useState('The Astrophysical Journal');
  const [pubShort, setPubShort] = useState('ApJ');
  const [pubQuartile, setPubQuartile] = useState<'Q1' | 'Q2'>('Q1');
  const [pubDoi, setPubDoi] = useState('');
  const [pubTopic, setPubTopic] = useState<PublicationTopic>('Modified Gravity & Theory');

  // Add Award / Talk / Timeline simple forms
  const [simpleTitle, setSimpleTitle] = useState('');
  const [simpleMeta1, setSimpleMeta1] = useState('');
  const [simpleMeta2, setSimpleMeta2] = useState('');
  const [simpleYear, setSimpleYear] = useState('2026');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2400);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setChecking(true);
    setAuthError('');
    const result = await login(loginId, password);
    setChecking(false);
    if (!result.ok) {
      setAuthError(result.error ?? 'Invalid Login ID or password.');
    } else {
      setLoginId('');
      setPassword('');
      notify('Developer mode unlocked — changes publish live globally.');
    }
  };

  const handleAddProject = (e: FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim()) return;
    const item: ProjectItem = {
      id: `proj-${Date.now()}`,
      title: projTitle.trim(),
      period: projPeriod.trim() || '2026',
      status: projStatus,
      summary: projSummary.trim(),
      tags: projTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      link: projLink.trim() || undefined,
    };
    updateData((prev) => ({ ...prev, projects: [item, ...prev.projects] }));
    setProjTitle('');
    setProjSummary('');
    setProjTags('');
    setProjLink('');
    setAddModal(null);
    notify('Project added — click Publish to go live');
    setTimeout(() => {
      document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleAddPublication = (e: FormEvent) => {
    e.preventDefault();
    if (!pubTitle.trim()) return;
    updateData((prev) => {
      const nextId = prev.publications.reduce((m, p) => Math.max(m, p.id), 0) + 1;
      const pub: Publication = {
        id: nextId,
        title: pubTitle.trim(),
        authors: pubAuthors
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean),
        year: Number(pubYear) || 2026,
        journal: pubJournal.trim(),
        journalShort: pubShort.trim() || pubJournal.trim().slice(0, 8),
        quartile: pubQuartile,
        doi: pubDoi.trim().replace(/^https?:\/\/doi\.org\//i, ''),
        topics: [pubTopic],
      };
      return { ...prev, publications: [pub, ...prev.publications] };
    });
    setPubTitle('');
    setPubDoi('');
    setAddModal(null);
    notify('Publication added — click Publish to go live');
  };

  const handleAddSimple = (e: FormEvent) => {
    e.preventDefault();
    if (!simpleTitle.trim()) return;
    if (addModal === 'award') {
      updateData((prev) => ({
        ...prev,
        awards: [
          {
            id: `aw-${Date.now()}`,
            title: simpleTitle.trim(),
            year: simpleYear.trim() || '2026',
            category: 'grant',
            location: simpleMeta1.trim() || undefined,
          },
          ...prev.awards,
        ],
      }));
      notify('Award / grant added — click Publish to go live');
    } else if (addModal === 'talk') {
      updateData((prev) => ({
        ...prev,
        talks: [
          {
            id: `tk-${Date.now()}`,
            type: 'Presentation',
            title: simpleTitle.trim(),
            event: simpleMeta1.trim() || 'Academic Conference',
            venue: simpleMeta2.trim() || 'Venue',
            year: Number(simpleYear) || 2026,
          },
          ...prev.talks,
        ],
      }));
      notify('Talk added — click Publish to go live');
    } else if (addModal === 'timeline') {
      updateData((prev) => ({
        ...prev,
        timeline: [
          {
            id: `tl-${Date.now()}`,
            role: simpleTitle.trim(),
            institution: simpleMeta1.trim() || 'Institution',
            location: simpleMeta2.trim() || 'Location',
            period: simpleYear.trim() || '2026',
            category: 'appointment',
          },
          ...prev.timeline,
        ],
      }));
      notify('Timeline item added — click Publish to go live');
    }
    setSimpleTitle('');
    setSimpleMeta1('');
    setSimpleMeta2('');
    setAddModal(null);
  };

  const handleImportFile = (file: File | undefined) => {
    if (!file) return;
    file.text().then((txt) => {
      const res = importJson(txt);
      if (res.ok) notify('Portfolio JSON imported successfully');
      else notify(`Import failed: ${res.error}`);
    });
  };

  return (
    <>
      {/* Hidden /dev Login Modal — zero buttons anywhere on the public site! */}
      <AnimatePresence>
        {showDevLogin && !isDevAuthenticated && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-void/90 backdrop-blur-xl p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="w-full max-w-md cosmic-panel rounded-2xl p-6 sm:p-7 border border-gold-400/35"
            >
              <div className="flex items-start justify-between gap-3 mb-5">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-gold-400/12 border border-gold-400/35 flex items-center justify-center text-gold-300">
                    <Lock className="w-4 h-4" />
                  </span>
                  <div>
                    <span className="telemetry-label">Developer Access</span>
                    <h2 className="font-serif text-2xl text-starlight leading-tight">
                      Portfolio Editor Login
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeDevLogin}
                  className="p-2 rounded-full border border-white/15 text-nebula hover:text-starlight"
                  aria-label="Close developer login"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <label className="block">
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-nebula">
                    Login ID
                  </span>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder="Enter developer ID"
                    className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight focus:outline-none focus:border-gold-400/60"
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-nebula">
                    Password
                  </span>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight focus:outline-none focus:border-gold-400/60"
                  />
                </label>

                {authError && (
                  <p className="text-xs font-mono text-rose-300 bg-rose-500/10 border border-rose-400/30 rounded-lg px-3 py-2">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={checking}
                  className="w-full py-3 rounded-full text-sm font-semibold bg-gradient-to-r from-gold-300 via-gold-400 to-gold-500 text-void hover:brightness-110 transition-all disabled:opacity-60"
                >
                  {checking ? 'Verifying...' : 'Enter Developer Mode'}
                </button>
              </form>

              <p className="mt-4 text-[11px] text-nebula/80 leading-relaxed">
                Secured server-side on <strong className="text-starlight">Cloudflare Workers</strong>.
                Make edits as a draft, then click <strong className="text-starlight">Publish</strong> in the toolbar to update the live site for every visitor.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Dev Editor Toolbar (ONLY shown after logging in via /dev) */}
      {isDevAuthenticated && (
        <div className="fixed right-3 bottom-3 sm:right-5 sm:bottom-5 z-50 flex flex-col items-end gap-2">
          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="font-mono text-[11px] px-3 py-1.5 rounded-full bg-obsidian/95 border border-gold-400/40 text-gold-300 shadow-lg flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                {toast}
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {addMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                className="cosmic-panel rounded-2xl p-2 border border-gold-400/30 flex flex-col gap-1 min-w-[200px]"
              >
                {[
                  { key: 'project' as const, label: 'New Project' },
                  { key: 'publication' as const, label: 'New Publication' },
                  { key: 'timeline' as const, label: 'New Position / Degree' },
                  { key: 'award' as const, label: 'New Award / Grant' },
                  { key: 'talk' as const, label: 'New Talk / Poster' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setAddMenuOpen(false);
                      setAddModal(opt.key);
                    }}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-starlight hover:bg-gold-400/15 hover:text-gold-300 text-left transition-colors"
                  >
                    <FolderPlus className="w-3.5 h-3.5 text-gold-300" />
                    {opt.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="cosmic-panel rounded-full p-1.5 border border-gold-400/40 flex flex-wrap items-center gap-1 shadow-[0_14px_40px_-8px_rgba(0,0,0,0.9)]">
            <button
              type="button"
              onClick={() => setIsEditing(!isEditing)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all ${
                isEditing
                  ? 'bg-gradient-to-r from-gold-300 to-gold-500 text-void'
                  : 'bg-white/[0.06] text-starlight hover:bg-white/12'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              {isEditing ? 'Editing On' : 'Edit Site'}
            </button>

            <button
              type="button"
              onClick={() => setAddMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-full text-xs font-medium bg-cosmos-500/15 border border-cosmos-400/35 text-cosmos-300 hover:bg-cosmos-500/25"
              title="Add new project, paper, award, talk, or position"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>

            <button
              type="button"
              disabled={saveState === 'saving'}
              onClick={async () => {
                // Allow any focused contentEditable field to blur and flush its edit first
                if (document.activeElement instanceof HTMLElement) {
                  document.activeElement.blur();
                }
                const res = await publishChanges();
                if (res.ok) notify('All changes published live!');
                else notify(res.error ?? 'Publish failed');
              }}
              className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all disabled:opacity-60 ${
                hasUnpublishedChanges
                  ? 'bg-gradient-to-r from-teal-300 to-emerald-400 text-void shadow-[0_0_20px_-4px_rgba(45,212,191,0.75)] hover:brightness-110'
                  : 'bg-white/[0.06] border border-white/15 text-starlight/85 hover:bg-white/12'
              }`}
              title={
                hasUnpublishedChanges
                  ? 'Publish all draft changes live for every visitor'
                  : 'All changes are currently live (click to republish)'
              }
            >
              {saveState === 'saving' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Publishing...
                </>
              ) : hasUnpublishedChanges ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-void animate-pulse" />
                  <CloudUpload className="w-3.5 h-3.5" />
                  Publish
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 text-teal-300" />
                  Published
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                exportJson();
                notify('Exported portfolio-data.json');
              }}
              className="p-2 rounded-full text-nebula hover:text-gold-300 hover:bg-white/10"
              title="Export edited portfolio data as JSON"
              aria-label="Export JSON"
            >
              <Download className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2 rounded-full text-nebula hover:text-cosmos-300 hover:bg-white/10"
              title="Import saved portfolio JSON"
              aria-label="Import JSON"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => handleImportFile(e.target.files?.[0])}
            />

            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset the live website for all visitors back to the original CV defaults?')) {
                  void resetToDefaults();
                  notify('Reset live site to original CV defaults');
                }
              }}
              className="p-2 rounded-full text-nebula hover:text-rose-300 hover:bg-white/10"
              title="Reset to default CV"
              aria-label="Reset to defaults"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                void logout();
                notify('Signed out of developer mode');
              }}
              className="p-2 rounded-full text-nebula hover:text-starlight hover:bg-white/10"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>

          {saveState === 'error' && saveError ? (
            <span className="font-mono text-[9.5px] text-rose-300 pr-2">{saveError}</span>
          ) : saveState === 'saving' ? (
            <span className="font-mono text-[9.5px] text-cosmos-300 pr-2">
              Publishing to Cloudflare...
            </span>
          ) : hasUnpublishedChanges ? (
            <span className="font-mono text-[9.5px] text-teal-300 pr-2">
              Unpublished changes · Click Publish to go live
            </span>
          ) : lastSavedAt ? (
            <span className="font-mono text-[9.5px] text-gold-300/80 pr-2">
              Published live · {lastSavedAt}
            </span>
          ) : null}
        </div>
      )}

      {/* Add Item Modals */}
      <AnimatePresence>
        {addModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAddModal(null)}
            className="fixed inset-0 z-[85] flex items-center justify-center bg-void/85 backdrop-blur-md p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg cosmic-panel rounded-2xl p-6 border border-gold-400/35"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-serif text-2xl text-starlight">
                  {addModal === 'project'
                    ? 'Add New Project'
                    : addModal === 'publication'
                    ? 'Add New Publication'
                    : addModal === 'award'
                    ? 'Add Award / Grant'
                    : addModal === 'talk'
                    ? 'Add Talk / Poster'
                    : 'Add Work / Education Item'}
                </h3>
                <button
                  type="button"
                  onClick={() => setAddModal(null)}
                  className="p-1.5 rounded-full border border-white/15 text-nebula hover:text-starlight"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {addModal === 'project' && (
                <form onSubmit={handleAddProject} className="space-y-3">
                  <input
                    required
                    value={projTitle}
                    onChange={(e) => setProjTitle(e.target.value)}
                    placeholder="Project title"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      value={projPeriod}
                      onChange={(e) => setProjPeriod(e.target.value)}
                      placeholder="Period (e.g. 2026 – Present)"
                      className="px-3.5 py-2.5 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight"
                    />
                    <select
                      value={projStatus}
                      onChange={(e) => setProjStatus(e.target.value as ProjectItem['status'])}
                      className="px-3.5 py-2.5 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight"
                    >
                      <option value="Ongoing">Ongoing</option>
                      <option value="Completed">Completed</option>
                      <option value="Preprint">Preprint</option>
                      <option value="Codebase">Codebase</option>
                    </select>
                  </div>
                  <textarea
                    required
                    rows={3}
                    value={projSummary}
                    onChange={(e) => setProjSummary(e.target.value)}
                    placeholder="Short description of what you worked on..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight resize-none"
                  />
                  <input
                    value={projTags}
                    onChange={(e) => setProjTags(e.target.value)}
                    placeholder="Tags (comma-separated, e.g. DESI DR2, Python, f(Q))"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight"
                  />
                  <input
                    value={projLink}
                    onChange={(e) => setProjLink(e.target.value)}
                    placeholder="Optional URL (GitHub / arXiv / website)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-full text-sm font-semibold bg-gold-400 text-void hover:bg-gold-300"
                  >
                    Add Project
                  </button>
                </form>
              )}

              {addModal === 'publication' && (
                <form onSubmit={handleAddPublication} className="space-y-3">
                  <input
                    required
                    value={pubTitle}
                    onChange={(e) => setPubTitle(e.target.value)}
                    placeholder="Paper title"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight"
                  />
                  <input
                    required
                    value={pubAuthors}
                    onChange={(e) => setPubAuthors(e.target.value)}
                    placeholder="Authors (comma-separated)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      value={pubYear}
                      onChange={(e) => setPubYear(e.target.value)}
                      placeholder="Year"
                      className="px-3 py-2 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight"
                    />
                    <input
                      value={pubShort}
                      onChange={(e) => setPubShort(e.target.value)}
                      placeholder="Short (ApJ)"
                      className="px-3 py-2 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight"
                    />
                    <select
                      value={pubQuartile}
                      onChange={(e) => setPubQuartile(e.target.value as 'Q1' | 'Q2')}
                      className="px-3 py-2 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight"
                    >
                      <option value="Q1">Q1</option>
                      <option value="Q2">Q2</option>
                    </select>
                  </div>
                  <input
                    value={pubJournal}
                    onChange={(e) => setPubJournal(e.target.value)}
                    placeholder="Full journal name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight"
                  />
                  <input
                    value={pubDoi}
                    onChange={(e) => setPubDoi(e.target.value)}
                    placeholder="DOI (e.g. 10.1093/mnras/...)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight"
                  />
                  <select
                    value={pubTopic}
                    onChange={(e) => setPubTopic(e.target.value as PublicationTopic)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight"
                  >
                    <option value="Teleparallel / f(T)">Teleparallel / f(T)</option>
                    <option value="Symmetric Teleparallel / f(Q)">Symmetric Teleparallel / f(Q)</option>
                    <option value="Cosmography">Cosmography</option>
                    <option value="Cosmological Tensions">Cosmological Tensions</option>
                    <option value="Dark Energy / VCDM">Dark Energy / VCDM</option>
                    <option value="BBN & Baryogenesis">BBN & Baryogenesis</option>
                    <option value="Gravitational Waves">Gravitational Waves</option>
                    <option value="Modified Gravity & Theory">Modified Gravity & Theory</option>
                  </select>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-full text-sm font-semibold bg-gold-400 text-void hover:bg-gold-300"
                  >
                    Add Publication
                  </button>
                </form>
              )}

              {(addModal === 'award' || addModal === 'talk' || addModal === 'timeline') && (
                <form onSubmit={handleAddSimple} className="space-y-3">
                  <input
                    required
                    value={simpleTitle}
                    onChange={(e) => setSimpleTitle(e.target.value)}
                    placeholder={
                      addModal === 'award'
                        ? 'Award / grant title'
                        : addModal === 'talk'
                        ? 'Talk or poster title'
                        : 'Role / degree title'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight"
                  />
                  <input
                    value={simpleMeta1}
                    onChange={(e) => setSimpleMeta1(e.target.value)}
                    placeholder={
                      addModal === 'award'
                        ? 'Destination / location (optional)'
                        : addModal === 'talk'
                        ? 'Conference / event name'
                        : 'Institution name'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight"
                  />
                  {addModal !== 'award' && (
                    <input
                      value={simpleMeta2}
                      onChange={(e) => setSimpleMeta2(e.target.value)}
                      placeholder={addModal === 'talk' ? 'Venue / city' : 'Location'}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight"
                    />
                  )}
                  <input
                    value={simpleYear}
                    onChange={(e) => setSimpleYear(e.target.value)}
                    placeholder={addModal === 'timeline' ? 'Period (e.g. 2026 – 2028)' : 'Year'}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-void/80 border border-white/15 text-sm text-starlight"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-full text-sm font-semibold bg-gold-400 text-void hover:bg-gold-300"
                  >
                    Add Item
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
