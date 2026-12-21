import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Calendar, X } from 'lucide-react';
import type {
  CalendarEventItem,
  ExpertiseItem,
  ProfileSettings,
  ProjectItem,
  PublicPage,
} from '../types.ts';
import { ImageWithFallback } from './ImageWithFallback.tsx';
import {
  formatDisplayDate,
  sanitizeExternalUrl,
  statusDisplayLabel,
} from '../utils/portfolioLogic.ts';

interface OverviewViewProps {
  profile: ProfileSettings;
  projects: ProjectItem[];
  expertise: ExpertiseItem[];
  calendarEvents: CalendarEventItem[];
  recentUpdates: Array<{ kind: string; title: string; date: string }>;
  onNavigate: (page: PublicPage) => void;
  onOpenInquiry: (type: 'hire' | 'commission', category?: string) => void;
}

const CAPABILITY_SUMMARY: Array<{ key: 'software' | 'it_ops' | 'electronics' | 'admin'; title: string; desc: string }> = [
  { key: 'software', title: 'Software & Web Development', desc: 'Python, SQL/PostgreSQL, JavaScript, React, Vue, and Java/Spring Boot.' },
  { key: 'it_ops', title: 'IT Operations & Support', desc: 'Server monitoring, OS deployment, networking, RJ45 termination, and troubleshooting.' },
  { key: 'electronics', title: 'Electronics & Prototyping', desc: 'Arduino builds, PCB design, circuit prototyping, and component diagnostics.' },
  { key: 'admin', title: 'Administrative & Research', desc: 'Scheduling, structured documentation, research synthesis, and coordination.' },
];

export function OverviewView({
  profile,
  projects,
  expertise,
  calendarEvents,
  recentUpdates,
  onNavigate,
  onOpenInquiry,
}: OverviewViewProps) {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  const featured = projects.filter((p) => p.isFeatured);
  const displayedProjects = featured.length > 0 ? featured : projects.slice(0, 4);

  const todayKey = new Date().toISOString().slice(0, 10);
  const upcomingEvents = calendarEvents.filter((ev) => (ev.endDate || ev.eventDate) >= todayKey).slice(0, 3);

  return (
    <div className="space-y-16">
      <section className="pt-2 pb-10 border-b border-zinc-200 dark:border-zinc-800/80">
        <div className="max-w-4xl">
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-3">
            {profile.educationProgram} · {profile.statusText}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-tight leading-[1.1] text-zinc-900 dark:text-[#F0EFEA]">
            {profile.headline}
          </h1>
          <p className="mt-5 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400 max-w-2xl">
            {profile.subheadline}
          </p>
          {profile.roles.length > 0 && (
            <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-500 leading-relaxed max-w-xl">
              {profile.roles.join(' · ')}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3 mt-8">
            <button
              type="button"
              onClick={() => onOpenInquiry('hire')}
              className="px-5 py-2.5 rounded-md text-sm font-medium bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-[#F0EFEA] dark:text-[#111215] dark:hover:bg-white transition-colors cursor-pointer"
            >
              Discuss an opportunity
            </button>
            <button
              type="button"
              onClick={() => onOpenInquiry('commission')}
              className="px-5 py-2.5 rounded-md text-sm font-medium border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Request a project
            </button>
          </div>
        </div>
      </section>

      <section className="grid lg:grid-cols-2 gap-6">
        <article className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800">
          <p className="text-[11px] font-semibold tracking-[.16em] text-zinc-500 uppercase">Experience</p>
          <h2 className="font-display text-xl font-medium mt-3">{profile.ojtOrganization || 'Professional experience'}</h2>
          <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mt-1">{profile.ojtRole || 'Technical support experience'}</p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-3 leading-relaxed">
            {profile.ojtSummary || 'Experience details will be added when available.'}
          </p>
        </article>
        <article className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800">
          <p className="text-[11px] font-semibold tracking-[.16em] text-zinc-500 uppercase">Education & learning</p>
          <h2 className="font-display text-xl font-medium mt-3">{profile.educationInstitution}</h2>
          <p className="text-sm font-medium mt-1">{profile.educationProgram}</p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-3 leading-relaxed">
            {profile.educationNote || profile.statusText}
          </p>
          <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-800/80">
            <p className="text-xs font-semibold">Seminars & certifications</p>
            <p className="text-xs text-zinc-500 mt-1">No seminars or certifications have been published yet.</p>
          </div>
        </article>
      </section>

      <section className="pt-1">
        <div className="mb-5">
          <h2 className="font-display text-2xl font-medium tracking-tight">Planning & workflow support</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 max-w-2xl">
            Practical help keeping recurring tasks, information, and personal projects organized.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            ['Calendar coordination', 'Appointment scheduling, reminders, and weekly planning.'],
            ['Budget & expense trackers', 'Clear spreadsheet templates for tracking spending and goals.'],
            ['Routine planning', 'Organizing workout or habit schedules into simple, reusable trackers.'],
            ['Research & documentation', 'Comparisons, organized notes, and concise reference documents.'],
          ].map(([title, description], index) => (
            <article key={title} className="p-5 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800">
              <p className="font-mono-num text-xs text-zinc-400">0{index + 1}</p>
              <h3 className="text-sm font-semibold mt-3">{title}</h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">{description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Featured Projects */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-zinc-900 dark:text-[#F0EFEA]">
              Featured Projects
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
              Editable showcase entries maintained through JALFRIS CONTROL.
            </p>
          </div>
          <span className="font-mono-num text-xs text-zinc-500 dark:text-zinc-500 shrink-0">
            {displayedProjects.length} {displayedProjects.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {displayedProjects.length === 0 ? (
          <div className="py-12 px-6 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 text-center">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              No featured projects published yet. Add projects from JALFRIS CONTROL.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {displayedProjects.map((project) => (
              <article
                key={project.id}
                className="group flex flex-col rounded-xl overflow-hidden bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 transition-colors hover:border-zinc-400 dark:hover:border-zinc-600"
              >
                <div className="aspect-[16/9] overflow-hidden bg-zinc-200 dark:bg-zinc-900">
                  <ImageWithFallback
                    src={project.imageUrl}
                    alt={project.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    fallbackLabel={project.title}
                  />
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-2">
                    {project.category} · {project.devStatus}
                  </p>
                  <h3 className="font-display text-xl font-medium tracking-tight text-zinc-900 dark:text-[#F0EFEA]">
                    {project.title}
                  </h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed flex-1">
                    {project.summary}
                  </p>
                  {project.technologies.length > 0 && (
                    <p className="font-mono-num text-[11px] text-zinc-500 dark:text-zinc-500 mt-4">
                      {project.technologies.join(' · ')}
                    </p>
                  )}
                  <div className="flex items-center justify-between gap-4 pt-5 mt-5 border-t border-zinc-100 dark:border-zinc-800/80">
                    <button
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-900 dark:text-[#F0EFEA] hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                    >
                      <span>View details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <div className="flex items-center gap-3">
                      {sanitizeExternalUrl(project.repoUrl) && (
                        <a
                          href={sanitizeExternalUrl(project.repoUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                        >
                          <span>Repository</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </a>
                      )}
                      {sanitizeExternalUrl(project.liveUrl) && (
                        <a
                          href={sanitizeExternalUrl(project.liveUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-blue-700 dark:text-blue-400 hover:underline"
                        >
                          <span>Live site</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Capabilities Snapshot */}
      <section className="pt-4 border-t border-zinc-200 dark:border-zinc-800/80">
        <div className="flex items-end justify-between gap-4 mb-6">
          <h2 className="font-display text-2xl font-medium tracking-tight text-zinc-900 dark:text-[#F0EFEA]">
            Technical Capabilities
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('expertise')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            <span>Explore Expertise</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CAPABILITY_SUMMARY.map((cap, idx) => {
            const count = expertise.filter((e) => e.category === cap.key).length;
            return (
              <div
                key={cap.key}
                className="p-5 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between"
              >
                <div>
                  <p className="font-mono-num text-xs text-zinc-400 dark:text-zinc-500 mb-3">
                    0{idx + 1}
                  </p>
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-[#F0EFEA]">
                    {cap.title}
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
                    {cap.desc}
                  </p>
                </div>
                <p className="font-mono-num text-[11px] text-zinc-500 mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
                  {count} documented {count === 1 ? 'skill' : 'skills'}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Calendar Preview & Recent Updates */}
      <section className="grid lg:grid-cols-2 gap-6 pt-4 border-t border-zinc-200 dark:border-zinc-800/80">
        {/* Availability Calendar Preview */}
        <div className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-zinc-500" />
              <h2 className="font-display text-xl font-medium tracking-tight">Availability Preview</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              Full calendar
            </button>
          </div>
          {upcomingEvents.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400 py-6">
              No upcoming schedule blocks posted. Submit an inquiry to check current availability.
            </p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80 flex-1">
              {upcomingEvents.map((ev) => (
                <li key={ev.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-[#F0EFEA] truncate">
                      {ev.title}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {ev.publicSummary || statusDisplayLabel(ev.status)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-num text-xs text-zinc-700 dark:text-zinc-300">
                      {formatDisplayDate(ev.eventDate)}
                    </p>
                    <p className="text-[11px] text-zinc-500">{statusDisplayLabel(ev.status)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent Portfolio Updates */}
        <div className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2 className="font-display text-xl font-medium tracking-tight">Recent Updates</h2>
            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              View services
            </button>
          </div>
          {recentUpdates.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400 py-6">
              Updates will appear here as entries are published through JALFRIS CONTROL.
            </p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80 flex-1">
              {recentUpdates.map((item, idx) => (
                <li key={`${item.kind}-${item.title}-${idx}`} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-[#F0EFEA] truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">{item.kind}</p>
                  </div>
                  <span className="font-mono-num text-xs text-zinc-500 shrink-0">
                    {formatDisplayDate(item.date)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Project Detail Modal */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-detail-title"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/9] bg-zinc-200 dark:bg-zinc-900">
              <ImageWithFallback
                src={selectedProject.imageUrl}
                alt={selectedProject.title}
                className="w-full h-full object-cover"
                fallbackLabel={selectedProject.title}
              />
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project details"
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 sm:p-8 space-y-5">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">
                  {selectedProject.category} · {selectedProject.devStatus}
                </p>
                <h2 id="project-detail-title" className="font-display text-2xl sm:text-3xl font-medium tracking-tight">
                  {selectedProject.title}
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                {selectedProject.description}
              </p>
              {selectedProject.roleNotes && (
                <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
                  <h3 className="text-xs font-semibold text-zinc-900 dark:text-[#F0EFEA] mb-1">
                    Role & Contributions
                  </h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">{selectedProject.roleNotes}</p>
                </div>
              )}
              {selectedProject.technologies.length > 0 && (
                <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
                  <h3 className="text-xs font-semibold text-zinc-900 dark:text-[#F0EFEA] mb-1.5">
                    Technologies Used
                  </h3>
                  <p className="font-mono-num text-xs text-zinc-600 dark:text-zinc-400">
                    {selectedProject.technologies.join(' · ')}
                  </p>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-4">
                  {sanitizeExternalUrl(selectedProject.liveUrl) ? (
                    <a
                      href={sanitizeExternalUrl(selectedProject.liveUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      <span>Visit live site</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  ) : null}
                  {sanitizeExternalUrl(selectedProject.repoUrl) ? (
                    <a
                      href={sanitizeExternalUrl(selectedProject.repoUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:underline"
                    >
                      <span>View repository</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProject(null);
                    onOpenInquiry('commission', 'Web Application Development');
                  }}
                  className="px-4 py-2 rounded-md text-xs font-medium bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer"
                >
                  Discuss a similar build
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
