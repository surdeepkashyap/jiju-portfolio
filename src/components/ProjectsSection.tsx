import { ExternalLink, FolderGit2, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { usePortfolio } from '../context/PortfolioContext';
import type { ProjectItem } from '../types/cv';
import { EditableText } from './Editable';
import { SectionHeading } from './ParallaxUI';

const STATUS_STYLE: Record<ProjectItem['status'], string> = {
  Ongoing: 'border-gold-400/40 bg-gold-400/12 text-gold-300',
  Completed: 'border-teal-400/35 bg-teal-400/10 text-teal-300',
  Preprint: 'border-cosmos-400/40 bg-cosmos-500/15 text-cosmos-300',
  Codebase: 'border-white/20 bg-white/[0.06] text-starlight/90',
};

export function ProjectsSection() {
  const { data, isEditing, updateData } = usePortfolio();

  // Stay completely hidden for public visitors until at least one project is added
  if (data.projects.length === 0 && !isEditing) {
    return null;
  }

  const updateProject = (id: string, patch: Partial<ProjectItem>) => {
    updateData((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const deleteProject = (id: string) => {
    updateData((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
  };

  return (
    <section id="projects" className="relative py-20 sm:py-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="w-full lg:w-[58%]">
          <SectionHeading
            eyebrow={
              <EditableText
                value={data.headings.projectsEyebrow}
                onSave={(v) =>
                  updateData((p) => ({ ...p, headings: { ...p.headings, projectsEyebrow: v } }))
                }
              />
            }
            title={
              <EditableText
                value={data.headings.projectsTitle}
                onSave={(v) =>
                  updateData((p) => ({ ...p, headings: { ...p.headings, projectsTitle: v } }))
                }
              />
            }
            italicAccent={
              <EditableText
                value={data.headings.projectsAccent}
                onSave={(v) =>
                  updateData((p) => ({ ...p, headings: { ...p.headings, projectsAccent: v } }))
                }
              />
            }
            description={
              <EditableText
                value={data.headings.projectsDesc}
                multiline
                onSave={(v) =>
                  updateData((p) => ({ ...p, headings: { ...p.headings, projectsDesc: v } }))
                }
              />
            }
          />

          {data.projects.length === 0 ? (
            <div className="cosmic-panel rounded-2xl p-8 border border-dashed border-gold-400/35 text-center">
              <FolderGit2 className="w-7 h-7 text-gold-300/80 mx-auto mb-2.5" />
              <p className="font-serif text-2xl text-starlight">No projects added yet</p>
              <p className="text-xs sm:text-sm text-nebula mt-1.5">
                Click <strong className="text-gold-300">+ Add → New Project</strong> in the bottom-right toolbar to showcase ongoing research, codebases, or collaborations. (This section stays hidden from public visitors while empty.)
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {data.projects.map((proj, idx) => (
                <motion.article
                  key={proj.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.05 }}
                  className="cosmic-panel cosmic-panel-hover rounded-2xl p-5 sm:p-6 reticle-corner"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-mono text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${STATUS_STYLE[proj.status]}`}
                      >
                        {proj.status}
                      </span>
                      <EditableText
                        value={proj.period}
                        onSave={(v) => updateProject(proj.id, { period: v })}
                        className="font-mono text-[11px] text-gold-300"
                      />
                    </div>
                    {isEditing && (
                      <button
                        type="button"
                        onClick={() => deleteProject(proj.id)}
                        className="p-1.5 rounded-lg border border-rose-400/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                        title="Delete project"
                        aria-label="Delete project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <EditableText
                    as="h3"
                    value={proj.title}
                    onSave={(v) => updateProject(proj.id, { title: v })}
                    className="font-serif text-2xl sm:text-[1.65rem] text-starlight leading-snug"
                  />

                  <EditableText
                    as="p"
                    value={proj.summary}
                    multiline
                    onSave={(v) => updateProject(proj.id, { summary: v })}
                    className="text-sm text-nebula leading-relaxed mt-2"
                    placeholder="Project summary..."
                  />

                  <div className="mt-4 pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {isEditing ? (
                        <EditableText
                          value={proj.tags.join(', ')}
                          onSave={(v) =>
                            updateProject(proj.id, {
                              tags: v
                                .split(',')
                                .map((t) => t.trim())
                                .filter(Boolean),
                            })
                          }
                          className="font-mono text-[10.5px] text-cosmos-300"
                          placeholder="tag1, tag2"
                        />
                      ) : (
                        proj.tags.map((t) => (
                          <span
                            key={t}
                            className="font-mono text-[10px] px-2.5 py-0.5 rounded-full border border-cosmos-400/25 bg-cosmos-500/10 text-cosmos-300"
                          >
                            {t}
                          </span>
                        ))
                      )}
                    </div>

                    {isEditing ? (
                      <EditableText
                        value={proj.link ?? ''}
                        onSave={(v) => updateProject(proj.id, { link: v || undefined })}
                        className="font-mono text-[10.5px] text-gold-300"
                        placeholder="https://..."
                      />
                    ) : (
                      proj.link && (
                        <a
                          href={proj.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[11px] px-3 py-1 rounded-full border border-gold-400/35 bg-gold-400/10 text-gold-300 hover:bg-gold-400/20"
                        >
                          View Link <ExternalLink className="w-3 h-3" />
                        </a>
                      )
                    )}
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
