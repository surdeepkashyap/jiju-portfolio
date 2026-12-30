import { motion } from 'framer-motion';
import { Award, BookOpen, Code2, FileText, GraduationCap, Plane, Trophy } from 'lucide-react';
import { AWARDS, PROFILE, SKILLS, TEACHING } from '../data/cvData';
import { ParallaxLayer, SectionHeading } from './ParallaxUI';

export function AwardsAndTeachingSection() {
  return (
    <>
      {/* ─── Achievements, Grants & Awards ───────────────────────────── */}
      <section id="awards" className="relative py-24 sm:py-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <SectionHeading
            eyebrow="06 · Recognition"
            title="Achievements, Grants"
            italicAccent="& Awards"
            description="National mathematical fellowships, competitive ranks, and international research travel sponsorships across Europe, Africa, and Asia."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {AWARDS.map((award, idx) => {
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
                    <span className="font-mono text-xs text-gold-300 border border-gold-400/25 px-2.5 py-1 rounded-full">
                      {award.year}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-base font-medium text-starlight leading-snug">
                      {award.title}
                    </h3>
                    {award.location && (
                      <p className="font-mono text-[10.5px] uppercase tracking-wider text-cosmos-300 mt-2">
                        Destination · {award.location}
                      </p>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── Teaching Experience, Skills & Master's Dissertation ─────── */}
      <section id="teaching" className="relative py-24 sm:py-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <SectionHeading
            eyebrow="07 · Pedagogy & Craft"
            title="Teaching Experience"
            italicAccent="& Technical Skills"
            description="Courses instructed across pure mathematics and machine learning, alongside computational tools used for cosmological inference and symbolic tensor algebra."
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Teaching & Dissertation */}
            <ParallaxLayer offset={18} className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {TEACHING.map((group) => (
                  <div
                    key={group.institution}
                    className="cosmic-panel cosmic-panel-hover rounded-2xl p-6 flex flex-col gap-4"
                  >
                    <div>
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-cosmos-300 mb-2">
                        <GraduationCap className="w-3.5 h-3.5" />
                        {group.role}
                      </span>
                      <h3 className="font-serif text-2xl text-starlight leading-tight">
                        {group.institution}
                      </h3>
                    </div>
                    <ul className="space-y-2.5 border-t border-white/[0.08] pt-3">
                      {group.courses.map((course) => (
                        <li key={course.name} className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2">
                            <BookOpen className="w-3.5 h-3.5 text-gold-400 mt-1 shrink-0" />
                            <span className="text-sm text-starlight/90 leading-snug">
                              {course.code !== 'Faculty' && (
                                <strong className="font-mono text-xs text-gold-300 mr-1.5">
                                  {course.code}
                                </strong>
                              )}
                              {course.name}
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
                <div>
                  <span className="telemetry-label">Master&apos;s Dissertation · OUTR (2014–2019)</span>
                  <p className="font-serif text-2xl text-starlight mt-1 leading-snug italic">
                    “{PROFILE.mastersDissertation}”
                  </p>
                </div>
              </div>
            </ParallaxLayer>

            {/* Technical Skills with exact CV 5-dot proficiency */}
            <ParallaxLayer offset={-18} className="lg:col-span-5">
              <div className="cosmic-panel rounded-2xl p-6 sm:p-7 reticle-corner">
                <div className="flex items-center gap-2.5 mb-5">
                  <Code2 className="w-4 h-4 text-gold-300" />
                  <span className="telemetry-label">Technical Proficiency (CV Scale)</span>
                </div>
                <div className="space-y-5">
                  {SKILLS.map((skill, idx) => (
                    <motion.div
                      key={skill.name}
                      initial={{ opacity: 0, x: 16 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={{ duration: 0.45, delay: idx * 0.06 }}
                      className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.06] last:border-b-0 last:pb-0"
                    >
                      <div>
                        <p className="text-base font-medium text-starlight">{skill.name}</p>
                        <p className="text-xs text-nebula">{skill.category}</p>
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
                              <span
                                key={dotIdx}
                                className={`w-3.5 h-3.5 rounded-full transition-transform ${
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
