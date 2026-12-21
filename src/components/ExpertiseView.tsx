import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { ExpertiseCategory, ExpertiseItem, ProfileSettings, ProjectItem } from '../types.ts';
import { ImageWithFallback } from './ImageWithFallback.tsx';
import { sanitizeExternalUrl } from '../utils/portfolioLogic.ts';

interface ExpertiseViewProps {
  expertise: ExpertiseItem[];
  projects: ProjectItem[];
  profile: ProfileSettings;
}

const TECH_PLATFORMS = [
  { name: 'GitHub', match: 'github' },
  { name: 'Supabase', match: 'supabase' },
  { name: 'Vercel', match: 'vercel' },
  { name: 'Render', match: 'render' },
  { name: 'n8n', match: 'n8n' },
];

const CATEGORIES: Array<{ id: 'all' | ExpertiseCategory; label: string; subtitle: string }> = [
  { id: 'all', label: 'All Disciplines', subtitle: '' },
  {
    id: 'software',
    label: 'Software & Web',
    subtitle: 'Full-stack languages, relational databases, and web frameworks.',
  },
  {
    id: 'it_ops',
    label: 'IT Operations',
    subtitle: 'Workstation maintenance, networking, cabling, and hands-on technical support.',
  },
  {
    id: 'electronics',
    label: 'Electronics',
    subtitle: 'Microcontroller prototyping, PCB layout, and hardware debugging.',
  },
  {
    id: 'admin',
    label: 'Administrative',
    subtitle: 'Documentation, research, scheduling, and structured project coordination.',
  },
];

export function ExpertiseView({ expertise, projects, profile }: ExpertiseViewProps) {
  const [filter, setFilter] = useState<'all' | ExpertiseCategory>('all');
  const projectMap = new Map(projects.map((p) => [p.id, p.title]));
  const hardwareProjects = projects.filter((project) =>
    /arduino|pcb|electronics|microcontroller|embedded|circuit|sketch/.test(
      `${project.title} ${project.category} ${project.technologies.join(' ')}`.toLowerCase(),
    ),
  );

  const groups = CATEGORIES.filter((c) => c.id !== 'all' && (filter === 'all' || filter === c.id));

  return (
    <div className="space-y-10">
      <header className="pb-6 border-b border-zinc-200 dark:border-zinc-800/80">
        <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-[#F0EFEA]">
          Technical
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 max-w-2xl leading-relaxed">
          Documented technical and operational disciplines across software development, IT support,
          electronics, and administrative assistance. Skill descriptions and supporting notes are
          maintained honestly without fabricated ratings or years.
        </p>

        <div className="flex flex-wrap gap-1.5 mt-6 p-1 rounded-lg bg-zinc-200/70 dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 w-fit">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilter(cat.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filter === cat.id
                  ? 'bg-white dark:bg-[#262932] text-zinc-900 dark:text-white shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </header>

      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-medium tracking-tight">Developer profiles & tools</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Verified platform links appear here when published.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-3">
          {TECH_PLATFORMS.map((platform) => {
            const match = profile.socialLinks.find((link) =>
              `${link.label} ${link.platform} ${link.url}`.toLowerCase().includes(platform.match),
            );
            const safeUrl = match ? sanitizeExternalUrl(match.url) : null;
            return safeUrl ? (
              <a key={platform.name} href={safeUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 p-4 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600">
                <span className="text-sm font-semibold">{platform.name}</span>
                <ArrowUpRight className="w-4 h-4 text-zinc-500" />
              </a>
            ) : (
              <div key={platform.name} className="p-4 rounded-xl bg-white/60 dark:bg-[#181A1F]/60 border border-zinc-200 dark:border-zinc-800">
                <span className="block text-sm font-semibold">{platform.name}</span>
                <span className="block text-[11px] text-zinc-500 mt-1">Link not published</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-medium tracking-tight">Code, builds & projects</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
              Project cards include available screenshots, repositories, and live demos.
            </p>
          </div>
          <span className="font-mono-num text-xs text-zinc-500">{projects.length} projects</span>
        </div>
        {projects.length === 0 ? (
          <div className="p-8 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 text-sm text-zinc-500">
            No technical projects have been published yet.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {projects.map((project) => {
              const liveUrl = sanitizeExternalUrl(project.liveUrl);
              const repoUrl = sanitizeExternalUrl(project.repoUrl);
              return (
                <article key={project.id} className="overflow-hidden rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800">
                  <div className="aspect-[16/9] bg-zinc-200 dark:bg-zinc-900">
                    <ImageWithFallback src={project.imageUrl} alt={`${project.title} project preview`} className="w-full h-full object-cover" fallbackLabel={project.title} />
                  </div>
                  <div className="p-5">
                    <p className="text-xs text-zinc-500">{project.category} · {project.devStatus}</p>
                    <h3 className="font-display text-xl font-medium mt-1">{project.title}</h3>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">{project.summary}</p>
                    <p className="text-[11px] text-zinc-500 mt-3">{project.technologies.join(' · ')}</p>
                    <div className="flex gap-4 mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                      {repoUrl && <a href={repoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-zinc-700 dark:text-zinc-300 hover:underline">Repository <ArrowUpRight size={13} /></a>}
                      {liveUrl && <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-blue-700 dark:text-blue-400 hover:underline">Live website <ArrowUpRight size={13} /></a>}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="grid md:grid-cols-2 gap-5">
        <article className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800">
          <h2 className="font-display text-xl font-medium">Arduino & PCB work</h2>
          {hardwareProjects.length === 0 ? (
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
              No Arduino sketches or PCB project previews have been published yet. Hardware capabilities are listed under Electronics below.
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4 mt-4">
              {hardwareProjects.map((project) => (
                <article key={project.id} className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-700">
                  <div className="aspect-[16/10] bg-zinc-200 dark:bg-zinc-900">
                    <ImageWithFallback src={project.imageUrl} alt={`${project.title} hardware preview`} className="w-full h-full object-cover" fallbackLabel={project.title} />
                  </div>
                  <div className="p-3">
                    <h3 className="text-sm font-semibold">{project.title}</h3>
                    <p className="text-xs text-zinc-500 mt-1">{project.summary}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </article>
        <article className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800">
          <h2 className="font-display text-xl font-medium">Market journal</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
            Live trades and past investments are not currently published. Any future entries should be treated as personal records, not financial advice.
          </p>
        </article>
      </section>

      <div className="space-y-12">
        {groups.map((group, gIdx) => {
          const items = expertise.filter((item) => item.category === group.id);
          return (
            <section key={group.id} className="space-y-5">
              <div className="flex items-baseline justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800/80 pb-3">
                <div>
                  <h2 className="font-display text-xl font-medium tracking-tight text-zinc-900 dark:text-[#F0EFEA]">
                    0{gIdx + 1}. {group.label}
                  </h2>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">{group.subtitle}</p>
                </div>
                <span className="font-mono-num text-xs text-zinc-500 shrink-0">
                  {items.length} items
                </span>
              </div>

              {items.length === 0 ? (
                <p className="text-sm text-zinc-500 py-4">
                  No published items in this category yet.
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {items.map((item) => {
                    const relatedTitle = item.relatedProjectId
                      ? projectMap.get(item.relatedProjectId)
                      : null;
                    return (
                      <div
                        key={item.id}
                        className="p-5 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="text-sm font-semibold text-zinc-900 dark:text-[#F0EFEA]">
                              {item.title}
                            </h3>
                            {item.levelLabel && (
                              <span className="text-[11px] text-blue-700 dark:text-blue-400 shrink-0">
                                {item.levelLabel}
                              </span>
                            )}
                          </div>
                          {item.description && (
                            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
                              {item.description}
                            </p>
                          )}
                        </div>
                        {(item.evidenceText || relatedTitle) && (
                          <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 text-[11px] text-zinc-500 dark:text-zinc-400 space-y-1">
                            {item.evidenceText && <p>{item.evidenceText}</p>}
                            {relatedTitle && (
                              <p className="text-zinc-700 dark:text-zinc-300">
                                Related project: {relatedTitle}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
