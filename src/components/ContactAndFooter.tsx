import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  Download,
  Eye,
  Mail,
  MapPin,
  Phone,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { EditableText } from './Editable';
import { SectionHeading } from './ParallaxUI';

interface ContactAndFooterProps {
  cvPreviewOpen: boolean;
  onOpenCvPreview: () => void;
  onCloseCvPreview: () => void;
}

export function ContactAndFooter({
  cvPreviewOpen,
  onOpenCvPreview,
  onCloseCvPreview,
}: ContactAndFooterProps) {
  const { data, isEditing, updateData } = usePortfolio();
  const { profile, headings } = data;

  const emails = profile.emails.length > 0 ? profile.emails : [profile.email];
  const phones = profile.phones.length > 0 ? profile.phones : [profile.phone];
  const primaryEmail = emails[0] ?? profile.email;
  const ccEmails = emails.slice(1).filter(Boolean);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [subject, setSubject] = useState('Research Collaboration Inquiry');
  const [message, setMessage] = useState('');

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800);
  };

  const handleMailSubmit = (e: FormEvent) => {
    e.preventDefault();
    const body = encodeURIComponent(
      `Hello ${profile.name},\n\n${message}\n\nBest regards,\n${senderName}${senderEmail ? `\n(${senderEmail})` : ''}`
    );
    const subj = encodeURIComponent(subject || 'Inquiry from Academic Portfolio');
    const ccPart = ccEmails.length > 0 ? `&cc=${encodeURIComponent(ccEmails.join(','))}` : '';
    window.location.href = `mailto:${primaryEmail}?subject=${subj}${ccPart}&body=${body}`;
  };

  const updateEmailAt = (idx: number, next: string) => {
    updateData((p) => {
      const list = [...(p.profile.emails.length > 0 ? p.profile.emails : [p.profile.email])];
      list[idx] = next;
      return {
        ...p,
        profile: { ...p.profile, emails: list, email: list[0] ?? p.profile.email },
      };
    });
  };

  const addEmail = () => {
    updateData((p) => {
      const list = [...(p.profile.emails.length > 0 ? p.profile.emails : [p.profile.email]), 'name@domain.edu'];
      return { ...p, profile: { ...p.profile, emails: list } };
    });
  };

  const removeEmailAt = (idx: number) => {
    updateData((p) => {
      const list = p.profile.emails.filter((_, i) => i !== idx);
      if (list.length === 0) return p;
      return { ...p, profile: { ...p.profile, emails: list, email: list[0] } };
    });
  };

  const updatePhoneAt = (idx: number, next: string) => {
    updateData((p) => {
      const list = [...(p.profile.phones.length > 0 ? p.profile.phones : [p.profile.phone])];
      list[idx] = next;
      return {
        ...p,
        profile: { ...p.profile, phones: list, phone: list[0] ?? p.profile.phone },
      };
    });
  };

  const addPhone = () => {
    updateData((p) => {
      const list = [...(p.profile.phones.length > 0 ? p.profile.phones : [p.profile.phone]), '+00 000 000 0000'];
      return { ...p, profile: { ...p.profile, phones: list } };
    });
  };

  const removePhoneAt = (idx: number) => {
    updateData((p) => {
      const list = p.profile.phones.filter((_, i) => i !== idx);
      if (list.length === 0) return p;
      return { ...p, profile: { ...p.profile, phones: list, phone: list[0] } };
    });
  };

  return (
    <>
      <section id="contact" className="relative py-24 sm:py-28 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="w-full lg:w-[58%] space-y-6">
            <SectionHeading
              eyebrow={
                <EditableText
                  value={headings.contactEyebrow}
                  onSave={(v) =>
                    updateData((p) => ({ ...p, headings: { ...p.headings, contactEyebrow: v } }))
                  }
                />
              }
              title={
                <EditableText
                  value={headings.contactTitle}
                  onSave={(v) =>
                    updateData((p) => ({ ...p, headings: { ...p.headings, contactTitle: v } }))
                  }
                />
              }
              italicAccent={
                <EditableText
                  value={headings.contactAccent}
                  onSave={(v) =>
                    updateData((p) => ({ ...p, headings: { ...p.headings, contactAccent: v } }))
                  }
                />
              }
              description={
                <EditableText
                  value={headings.contactDesc}
                  multiline
                  onSave={(v) =>
                    updateData((p) => ({ ...p, headings: { ...p.headings, contactDesc: v } }))
                  }
                />
              }
            />

            <div className="flex flex-col gap-5">
              {/* Highlighted CV Card */}
              <div className="cosmic-panel rounded-2xl p-6 sm:p-7 reticle-corner border-gold-400/25">
                <span className="telemetry-label">Curriculum Vitae · PDF</span>
                <h3 className="font-serif text-3xl text-starlight mt-1.5 leading-tight">
                  Download Complete <span className="italic gold-gradient-text">Academic CV</span>
                </h3>
                <p className="text-sm text-nebula mt-2 leading-relaxed">
                  Includes full affiliation details, all {data.publications.length} peer-reviewed publications with DOI links, grants, international conferences, and teaching record (4 pages, PDF).
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <a
                    href={profile.cvPdfUrl}
                    download={profile.cvFileName}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-semibold bg-gradient-to-r from-gold-300 to-gold-500 text-void hover:brightness-110 transition-all"
                  >
                    <Download className="w-4 h-4" />
                    Download CV
                  </a>
                  <button
                    type="button"
                    onClick={onOpenCvPreview}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-medium border border-white/15 text-starlight hover:border-gold-400/45 hover:text-gold-300 transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                    Inline Preview
                  </button>
                </div>
              </div>

              {/* Contact Info (Multiple Emails + Multiple Phones + Room 17007) */}
              <div className="cosmic-panel rounded-2xl p-6 space-y-5 flex-1">
                {/* Emails */}
                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-lg bg-gold-400/10 border border-gold-400/30 flex items-center justify-center text-gold-300 shrink-0 mt-0.5">
                    <Mail className="w-4 h-4" />
                  </span>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-nebula">
                        Email{emails.length > 1 ? 's' : ''}
                      </p>
                      {isEditing && (
                        <button
                          type="button"
                          onClick={addEmail}
                          className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded-full border border-gold-400/35 text-gold-300 hover:bg-gold-400/10"
                        >
                          <Plus className="w-3 h-3" /> Add Email
                        </button>
                      )}
                    </div>
                    {emails.map((em, idx) => {
                      const key = `email-${idx}`;
                      return (
                        <div key={key} className="flex items-center justify-between gap-2">
                          {isEditing ? (
                            <EditableText
                              value={em}
                              onSave={(v) => updateEmailAt(idx, v)}
                              className="text-sm font-medium text-starlight break-all flex-1"
                            />
                          ) : (
                            <a
                              href={`mailto:${em}`}
                              className="text-sm font-medium text-starlight hover:text-gold-300 transition-colors break-all"
                            >
                              {em}
                            </a>
                          )}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleCopy(key, em)}
                              className="p-1.5 rounded-lg border border-white/12 text-nebula hover:text-gold-300 hover:border-gold-400/35 transition-colors"
                              aria-label={`Copy ${em}`}
                              title="Copy email"
                            >
                              {copiedKey === key ? (
                                <Check className="w-3.5 h-3.5 text-teal-300" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            {isEditing && emails.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeEmailAt(idx)}
                                className="p-1.5 rounded-lg border border-rose-400/30 text-rose-300 hover:bg-rose-500/15"
                                aria-label="Remove email"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Phones */}
                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-lg bg-cosmos-500/10 border border-cosmos-400/30 flex items-center justify-center text-cosmos-300 shrink-0 mt-0.5">
                    <Phone className="w-4 h-4" />
                  </span>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-nebula">
                        Phone{phones.length > 1 ? 's' : ''}
                      </p>
                      {isEditing && (
                        <button
                          type="button"
                          onClick={addPhone}
                          className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded-full border border-cosmos-400/35 text-cosmos-300 hover:bg-cosmos-500/10"
                        >
                          <Plus className="w-3 h-3" /> Add Phone
                        </button>
                      )}
                    </div>
                    {phones.map((ph, idx) => {
                      const key = `phone-${idx}`;
                      return (
                        <div key={key} className="flex items-center justify-between gap-2">
                          {isEditing ? (
                            <EditableText
                              value={ph}
                              onSave={(v) => updatePhoneAt(idx, v)}
                              className="text-sm font-medium text-starlight flex-1"
                            />
                          ) : (
                            <a
                              href={`tel:${ph.replace(/\s+/g, '')}`}
                              className="text-sm font-medium text-starlight hover:text-cosmos-300 transition-colors"
                            >
                              {ph}
                            </a>
                          )}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleCopy(key, ph)}
                              className="p-1.5 rounded-lg border border-white/12 text-nebula hover:text-cosmos-300 hover:border-cosmos-400/35 transition-colors"
                              aria-label={`Copy ${ph}`}
                              title="Copy phone number"
                            >
                              {copiedKey === key ? (
                                <Check className="w-3.5 h-3.5 text-teal-300" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            {isEditing && phones.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removePhoneAt(idx)}
                                className="p-1.5 rounded-lg border border-rose-400/30 text-rose-300 hover:bg-rose-500/15"
                                aria-label="Remove phone"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Current Affiliation */}
                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/15 flex items-center justify-center text-starlight/85 shrink-0 mt-0.5">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <div className="space-y-0.5">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-nebula">
                      Current Affiliation
                    </p>
                    <p className="text-sm text-starlight leading-snug">
                      <EditableText
                        value={profile.department}
                        onSave={(v) =>
                          updateData((p) => ({ ...p, profile: { ...p.profile, department: v } }))
                        }
                      />
                      {', '}
                      <EditableText
                        value={profile.affiliation}
                        onSave={(v) =>
                          updateData((p) => ({ ...p, profile: { ...p.profile, affiliation: v } }))
                        }
                      />
                      {', '}
                      <EditableText
                        value={profile.location}
                        onSave={(v) =>
                          updateData((p) => ({ ...p, profile: { ...p.profile, location: v } }))
                        }
                      />
                    </p>
                  </div>
                </div>
              </div>

              {/* Mail Composer */}
              <div className="cosmic-panel rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <span className="telemetry-label">Direct Transmission</span>
                  <h3 className="font-serif text-3xl text-starlight mt-1">Send a Message</h3>
                  <p className="text-xs sm:text-sm text-nebula mt-1.5">
                    Composes a pre-addressed email in your default mail client to{' '}
                    <span className="font-mono text-gold-300">{primaryEmail}</span>
                    {ccEmails.length > 0 && (
                      <>
                        {' '}
                        (CC: <span className="font-mono text-cosmos-300">{ccEmails.join(', ')}</span>)
                      </>
                    )}
                    .
                  </p>

                  <form onSubmit={handleMailSubmit} className="mt-6 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label className="block">
                        <span className="font-mono text-[10.5px] uppercase tracking-wider text-nebula">
                          Your Name
                        </span>
                        <input
                          type="text"
                          required
                          value={senderName}
                          onChange={(e) => setSenderName(e.target.value)}
                          placeholder="Dr. / Prof. / Name"
                          className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl bg-void/70 border border-white/12 text-sm text-starlight placeholder:text-nebula/50 focus:outline-none focus:border-gold-400/50"
                        />
                      </label>
                      <label className="block">
                        <span className="font-mono text-[10.5px] uppercase tracking-wider text-nebula">
                          Your Email
                        </span>
                        <input
                          type="email"
                          value={senderEmail}
                          onChange={(e) => setSenderEmail(e.target.value)}
                          placeholder="you@university.edu"
                          className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl bg-void/70 border border-white/12 text-sm text-starlight placeholder:text-nebula/50 focus:outline-none focus:border-gold-400/50"
                        />
                      </label>
                    </div>

                    <label className="block">
                      <span className="font-mono text-[10.5px] uppercase tracking-wider text-nebula">
                        Subject
                      </span>
                      <input
                        type="text"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl bg-void/70 border border-white/12 text-sm text-starlight focus:outline-none focus:border-gold-400/50"
                      />
                    </label>

                    <label className="block">
                      <span className="font-mono text-[10.5px] uppercase tracking-wider text-nebula">
                        Message
                      </span>
                      <textarea
                        required
                        rows={4}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Write about a research collaboration, invited talk, dataset inquiry, or question..."
                        className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl bg-void/70 border border-white/12 text-sm text-starlight placeholder:text-nebula/50 focus:outline-none focus:border-gold-400/50 resize-none"
                      />
                    </label>

                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold bg-gradient-to-r from-cosmos-400 to-cosmos-500 text-void hover:brightness-110 transition-all shadow-[0_10px_32px_-12px_rgba(114,184,255,0.7)]"
                    >
                      <Send className="w-4 h-4" />
                      Open in Email Client
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stage VII Open Window — Second Sun Ignites Beside the Solar System */}
      <div
        id="interlude-suns"
        className="relative min-h-[48vh] px-4 sm:px-6 lg:px-8 flex items-center pointer-events-none select-none"
      >
        <div className="max-w-7xl mx-auto w-full">
          <div className="w-full lg:w-[52%] text-center lg:text-left pt-24 lg:pt-0">
            <p className="telemetry-label mb-2.5">Stage VII · 4.5 → 8 Billion Years</p>
            <p className="font-serif italic text-3xl sm:text-4xl text-starlight/90 leading-tight [text-shadow:0_4px_24px_rgba(3,5,11,0.92)]">
              A second sun ignites beside the first.
            </p>
            <p className="mt-2.5 text-sm text-nebula/90 [text-shadow:0_2px_12px_rgba(3,5,11,0.92)]">
              As cosmic time deepens, nearby stars begin gathering into a shared gravitational basin.
            </p>
          </div>
        </div>
      </div>

      {/* Stage VIII Open Finale — Many Suns Gather and Swirl Into a Galaxy */}
      <div
        id="interlude-finale"
        className="relative min-h-[58vh] px-4 sm:px-6 lg:px-8 flex items-center pointer-events-none select-none"
      >
        <div className="max-w-7xl mx-auto w-full">
          <div className="w-full lg:w-[52%] text-center lg:text-left pt-24 lg:pt-0">
            <p className="telemetry-label mb-3">Stage VIII · 13.8 Billion Years Later</p>
            <p className="font-serif italic text-3xl sm:text-5xl text-starlight/90 leading-tight [text-shadow:0_4px_28px_rgba(3,5,11,0.92)]">
              Many suns gather, swirling into a galaxy.
            </p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="relative border-t border-white/[0.08] pt-8 pb-24 sm:pb-20 px-4 sm:px-6 lg:px-8 bg-void/75 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-nebula">
          <div className="flex items-center gap-3">
            <span className="font-serif italic text-lg text-gold-300">{profile.name}</span>
            <span className="text-white/20">|</span>
            <span className="font-mono text-[10.5px]">{profile.department}, USTC</span>
          </div>
          <p className="font-mono text-[10.5px] text-nebula/80">
            © {new Date().getFullYear()} ·{' '}
            <EditableText
              value={headings.footerNote}
              onSave={(v) =>
                updateData((p) => ({ ...p, headings: { ...p.headings, footerNote: v } }))
              }
            />
          </p>
        </div>
      </footer>

      {/* Inline CV PDF Preview Modal */}
      <AnimatePresence>
        {cvPreviewOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCloseCvPreview}
            className="fixed inset-0 z-50 bg-void/88 backdrop-blur-lg flex items-center justify-center p-3 sm:p-6"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl h-[88vh] cosmic-panel rounded-2xl border border-gold-400/35 flex flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10 bg-obsidian/90">
                <div>
                  <span className="telemetry-label">Curriculum Vitae · PDF Preview</span>
                  <p className="text-sm font-medium text-starlight">{profile.name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={profile.cvPdfUrl}
                    download={profile.cvFileName}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-gold-400 text-void hover:bg-gold-300"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF
                  </a>
                  <button
                    type="button"
                    onClick={onCloseCvPreview}
                    className="p-2 rounded-full border border-white/15 text-nebula hover:text-starlight"
                    aria-label="Close CV preview"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <iframe
                src={profile.cvPdfUrl}
                title={`${profile.name} Curriculum Vitae`}
                className="w-full flex-1 bg-white"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
