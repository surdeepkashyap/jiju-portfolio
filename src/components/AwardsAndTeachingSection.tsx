import { motion } from 'framer-motion';
import {
  Award,
  BookOpen,
  Code2,
  FileText,
  GraduationCap,
  Plane,
  Trash2,
  Trophy,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { EditableText } from './Editable';
import { ParallaxLayer, SectionHeading } from './ParallaxUI';

export function AwardsAndTeachingSection() {
  const { data, isEditing, updateData } = usePortfolio();
  const { awards, teaching, skills, profile, headings } = data;

  return (
    <>
      {/* ─── Achievements, Grants & Awards (strictly left rail) ──────── */}
      <section id="awards" className="relative py-24 sm:py-28 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="w-full lg:w-[58%]">
            <SectionHeading
              eyebrow={
                <EditableText
                  value={headings.awardsEyebrow}
                  onSave={(v) =>
                    updateData((p) => ({ ...p, headings: { ...p.headings, awardsEyebrow: v } }))
                  }
                />
              }
              title={
                <EditableText
                  value={headings.awardsTitle}
                  onSave={(v) =>
                    updateData((p) => ({ ...p, headings: { ...p.headings, awardsTitle: v } }))
                  }
                />
              }
              italicAccent={
                <EditableText
                  value={headings.awardsAccent}
                  onSave={(v) =>
                    updateData((p) => ({ ...p, headings: { ...p.headings, awardsAccent: v } }))
                  }
                />
              }
              description={
                <EditableText
                  value={headings.awardsDesc}
                  multiline
                  onSave={(v) =>
                    updateData((p) => ({ ...p, headings: { ...p.headings, awardsDesc: v } }))
                  }
                />
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {awards.map((award, idx) => {
                const Icon =
                  award.category === 'fellowship'
                    ? Trophy
                    : award.category === 'exam'
                    ? Award
                    : Plane;
                return (
                  <motion.div
                    key={award.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.55, delay: idx * 0.06 }}
                    className="cosmic-panel cosmic-panel-hover rounded-2xl p-5 sm:p-6 reticle-corner flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="w-10 h-10 rounded-xl border border-gold-400/35 bg-gold-400/10 flex items-center justify-center text-gold-300 shrink-0">
                        <Icon className="w-5 h-5" />
                      </span>
                      <div className="flex items-center gap-2">
                        <EditableText
                          value={award.year}
                          onSave={(v) =>
                            updateData((p) => ({
                              ...p,
                              awards: p.awards.map((a) =>
                                a.id === award.id ? { ...a, year: v } : a
                              ),
                            }))
                          }
                          className="font-mono text-xs text-gold-300 border border-gold-400/25 px-2.5 py-1 rounded-full"
                        />
                        {isEditing && (
                          <button
                            type="button"
                            onClick={() =>
                              updateData((p) => ({
                                ...p,
                                awards: p.awards.filter((a) => a.id !== award.id),
                              }))
                            }
                            className="p-1.5 rounded-lg border border-rose-400/30 text-rose-300 hover:bg-rose-500/15"
                            title="Delete award"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div>
                      <EditableText
                        as="h3"
                        value={award.title}
                        multiline
                        onSave={(v) =>
                          updateData((p) => ({
                            ...p,
                            awards: p.awards.map((a) =>
                              a.id === award.id ? { ...a, title: v } : a
                            ),
                          }))
                        }
                        className="text-base font-medium text-starlight leading-snug block"
                      />
                      {(award.location || isEditing) && (
                        <p className="font-mono text-[10.5px] uppercase tracking-wider text-cosmos-300 mt-2">
                          Destination ·{' '}
                          <EditableText
                            value={award.location ?? ''}
                            onSave={(v) =>
                              updateData((p) => ({
                                ...p,
                                awards: p.awards.map((a) =>
                                  a.id === award.id ? { ...a, location: v || undefined } : a
                                ),
                              }))
                            }
                            placeholder="Optional location"
                          />
                        </p>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ─── Teaching Experience, Skills & Master's Dissertation (left) ─ */}
      <section id="teaching" className="relative py-24 sm:py-28 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="w-full lg:w-[58%] space-y-6">
            <SectionHeading
              eyebrow={
                <EditableText
                  value={headings.teachingEyebrow}
                  onSave={(v) =>
                    updateData((p) => ({ ...p, headings: { ...p.headings, teachingEyebrow: v } }))
                  }
                />
              }
              title={
                <EditableText
                  value={headings.teachingTitle}
                  onSave={(v) =>
                    updateData((p) => ({ ...p, headings: { ...p.headings, teachingTitle: v } }))
                  }
                />
              }
              italicAccent={
                <EditableText
                  value={headings.teachingAccent}
                  onSave={(v) =>
                    updateData((p) => ({ ...p, headings: { ...p.headings, teachingAccent: v } }))
                  }
                />
              }
              description={
                <EditableText
                  value={headings.teachingDesc}
                  multiline
                  onSave={(v) =>
                    updateData((p) => ({ ...p, headings: { ...p.headings, teachingDesc: v } }))
                  }
                />
              }
            />

            <ParallaxLayer offset={14} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {teaching.map((group) => (
                  <div
                    key={group.id}
                    className="cosmic-panel cosmic-panel-hover rounded-2xl p-6 flex flex-col gap-4"
                  >
                    <div>
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-cosmos-300 mb-2">
                        <GraduationCap className="w-3.5 h-3.5" />
                        <EditableText
                          value={group.role}
                          onSave={(v) =>
                            updateData((p) => ({
                              ...p,
                              teaching: p.teaching.map((g) =>
                                g.id === group.id ? { ...g, role: v } : g
                              ),
                            }))
                          }
                        />
                      </span>
                      <EditableText
                        as="h3"
                        value={group.institution}
                        onSave={(v) =>
                          updateData((p) => ({
                            ...p,
                            teaching: p.teaching.map((g) =>
                              g.id === group.id ? { ...g, institution: v } : g
                            ),
                          }))
                        }
                        className="font-serif text-2xl text-starlight leading-tight block"
                      />
                    </div>
                    <ul className="space-y-2.5 border-t border-white/[0.08] pt-3">
                      {group.courses.map((course, cIdx) => (
                        <li key={course.name + cIdx} className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 flex-1 min-w-0">
                            <BookOpen className="w-3.5 h-3.5 text-gold-400 mt-1 shrink-0" />
                            <span className="text-sm text-starlight/90 leading-snug">
                              {course.code !== 'Faculty' && (
                                <strong className="font-mono text-xs text-gold-300 mr-1.5">
                                  {course.code}
                                </strong>
                              )}
                              <EditableText
                                value={course.name}
                                onSave={(v) =>
                                  updateData((p) => ({
                                    ...p,
                                    teaching: p.teaching.map((g) =>
                                      g.id === group.id
                                        ? {
                                            ...g,
                                            courses: g.courses.map((c, idx) =>
                                              idx === cIdx ? { ...c, name: v } : c
                                            ),
                                          }
                                        : g
                                    ),
                                  }))
                                }
                              />
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-nebula shrink-0 mt-1">
                            {course.year}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {/* Master's Dissertation */}
              <div className="cosmic-panel rounded-2xl p-6 flex flex-col sm:flex-row gap-4 items-start">
                <span className="w-11 h-11 rounded-xl border border-cosmos-400/35 bg-cosmos-500/10 flex items-center justify-center text-cosmos-300 shrink-0">
                  <FileText className="w-5 h-5" />
                </span>
                <div className="flex-1 min-w-0">
                  <span className="telemetry-label">Master&apos;s Dissertation · OUTR (2014–2019)</span>
                  <p className="font-serif text-2xl text-starlight mt-1 leading-snug italic">
                    “
                    <EditableText
                      value={profile.mastersDissertation}
                      multiline
                      onSave={(v) =>
                        updateData((p) => ({
                          ...p,
                          profile: { ...p.profile, mastersDissertation: v },
                        }))
                      }
                    />
                    ”
                  </p>
                </div>
              </div>
            </ParallaxLayer>

            {/* Technical Skills with exact CV 5-dot proficiency */}
            <ParallaxLayer offset={-12}>
              <div className="cosmic-panel rounded-2xl p-6 sm:p-7 reticle-corner">
                <div className="flex items-center gap-2.5 mb-5">
                  <Code2 className="w-4 h-4 text-gold-300" />
                  <span className="telemetry-label">Technical Proficiency (CV Scale)</span>
                </div>
                <div className="space-y-5">
                  {skills.map((skill, idx) => (
                    <motion.div
                      key={skill.name + idx}
                      initial={{ opacity: 0, x: 16 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={{ duration: 0.45, delay: idx * 0.06 }}
                      className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.06] last:border-b-0 last:pb-0"
                    >
                      <div className="min-w-0 flex-1">
                        <EditableText
                          as="p"
                          value={skill.name}
                          onSave={(v) =>
                            updateData((p) => ({
                              ...p,
                              skills: p.skills.map((s, sIdx) =>
                                sIdx === idx ? { ...s, name: v } : s
                              ),
                            }))
                          }
                          className="text-base font-medium text-starlight block"
                        />
                        <EditableText
                          as="p"
                          value={skill.category}
                          onSave={(v) =>
                            updateData((p) => ({
                              ...p,
                              skills: p.skills.map((s, sIdx) =>
                                sIdx === idx ? { ...s, category: v } : s
                              ),
                            }))
                          }
                          className="text-xs text-nebula block"
                        />
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <div
                          className="flex items-center gap-1.5"
                          role="img"
                          aria-label={`${skill.name}: ${skill.level} out of ${skill.maxLevel}`}
                        >
                          {Array.from({ length: skill.maxLevel }).map((_, dotIdx) => {
                            const filled = dotIdx < skill.level;
                            return (
                              <button
                                key={dotIdx}
                                type="button"
                                disabled={!isEditing}
                                onClick={() =>
                                  updateData((p) => ({
                                    ...p,
                                    skills: p.skills.map((s, sIdx) =>
                                      sIdx === idx ? { ...s, level: dotIdx + 1 } : s
                                    ),
                                  }))
                                }
                                title={isEditing ? `Set level to ${dotIdx + 1}/${skill.maxLevel}` : undefined}
                                className={`w-3.5 h-3.5 rounded-full transition-transform ${
                                  isEditing ? 'cursor-pointer hover:scale-110' : 'cursor-default'
                                } ${
                                  filled
                                    ? 'bg-gradient-to-br from-gold-300 to-gold-500 shadow-[0_0_12px_rgba(240,200,120,0.65)]'
                                    : 'bg-white/[0.09] border border-white/15'
                                }`}
                              />
                            );
                          })}
                        </div>
                        <span className="font-mono text-[10px] text-nebula">
                          {skill.level} / {skill.maxLevel}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </ParallaxLayer>
          </div>
        </div>
      </section>
    </>
  );
}
