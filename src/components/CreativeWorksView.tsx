import { useState } from 'react';
import { ArrowUpRight, FileText, X } from 'lucide-react';
import type { CreativeCategory, CreativeWorkItem, ProfileSettings } from '../types.ts';
import { ImageWithFallback } from './ImageWithFallback.tsx';
import { formatDisplayDate, sanitizeExternalUrl } from '../utils/portfolioLogic.ts';

interface CreativeWorksViewProps {
  works: CreativeWorkItem[];
  profile: ProfileSettings;
}

const CREATIVE_TABS: Array<{ id: CreativeCategory; label: string; desc: string; emptyTitle: string; emptyDesc: string }> = [
  {
    id: 'content',
    label: 'Videos & content',
    desc: 'Video editing samples, social media accounts, embedded links, and published media.',
    emptyTitle: 'No published content samples yet',
    emptyDesc: 'Upload video thumbnails, external video links, social channels, and audience notes through JALFRIS CONTROL.',
  },
  {
    id: 'literary',
    label: 'Writing',
    desc: 'Books, novels, short stories, writing samples, covers, and publication statuses.',
    emptyTitle: 'No published literary works yet',
    emptyDesc: 'Add manuscripts, story descriptions, cover artwork, and publication details through JALFRIS CONTROL.',
  },
  {
    id: 'research',
    label: 'Research',
    desc: 'Academic research papers, technical documentation, PDF uploads, and summaries.',
    emptyTitle: 'No published research papers yet',
    emptyDesc: 'Upload PDF research files and executive summaries through JALFRIS CONTROL.',
  },
  {
    id: 'design',
    label: 'Photos & design',
    desc: 'Graphics, visual assets, layout samples, and digital artwork.',
    emptyTitle: 'No published design samples yet',
    emptyDesc: 'Upload graphics, thumbnails, and visual artwork directly through JALFRIS CONTROL.',
  },
];

export function CreativeWorksView({ works, profile }: CreativeWorksViewProps) {
  const [activeTab, setActiveTab] = useState<CreativeCategory>('content');
  const [lightboxItem, setLightboxItem] = useState<CreativeWorkItem | null>(null);

  const tabMeta = CREATIVE_TABS.find((t) => t.id === activeTab)!;
  const filtered = works.filter((w) => w.category === activeTab);

  return (
    <div className="space-y-10">
      <header className="pb-6 border-b border-zinc-200 dark:border-zinc-800/80">
        <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-[#F0EFEA]">
          Passion & media
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 max-w-2xl leading-relaxed">
          {tabMeta.desc}
        </p>

        <div
          role="tablist"
          aria-label="Creative works categories"
          className="flex flex-wrap gap-1.5 mt-6 p-1 rounded-lg bg-zinc-200/70 dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 w-fit"
        >
          {CREATIVE_TABS.map((tab) => {
            const count = works.filter((w) => w.category === tab.id).length;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#262932] text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                {tab.label}
                {count > 0 && (
                  <span className="font-mono-num ml-1.5 opacity-60">{count}</span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-medium tracking-tight">Social profiles</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Follow my public channels and browse the work shared there.
          </p>
        </div>
        {profile.socialLinks.filter((link) => sanitizeExternalUrl(link.url)).length === 0 ? (
          <div className="p-5 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 text-sm text-zinc-500">
            Social account links will appear here once they are added to the portfolio.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {profile.socialLinks.map((link, index) => {
              const safeUrl = sanitizeExternalUrl(link.url);
              if (!safeUrl) return null;
              return (
                <a
                  key={`${link.label}-${index}`}
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-4 p-4 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600"
                >
                  <span>
                    <strong className="block text-sm font-medium">{link.label}</strong>
                    {link.platform && <span className="text-xs text-zinc-500 mt-1 block">{link.platform}</span>}
                  </span>
                  <ArrowUpRight className="w-4 h-4 shrink-0 text-zinc-500" />
                </a>
              );
            })}
          </div>
        )}
      </section>

      {filtered.length === 0 ? (
        <div className="py-16 px-6 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 bg-white/40 dark:bg-[#15171B] text-center max-w-2xl">
          <h2 className="font-display text-xl font-medium text-zinc-900 dark:text-[#F0EFEA]">
            {tabMeta.emptyTitle}
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed max-w-md mx-auto">
            {tabMeta.emptyDesc}
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => {
            const extUrl = sanitizeExternalUrl(item.externalUrl);
            const fileUrl = sanitizeExternalUrl(item.fileUrl);
            return (
              <article
                key={item.id}
                className="flex flex-col rounded-xl overflow-hidden bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setLightboxItem(item)}
                  className="aspect-[4/3] w-full overflow-hidden bg-zinc-200 dark:bg-zinc-900 text-left cursor-pointer"
                  aria-label={`Preview ${item.title}`}
                >
                  <ImageWithFallback
                    src={item.thumbnailUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                    fallbackLabel={item.title}
                  />
                </button>
                <div className="p-5 flex flex-col flex-1">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">
                    {item.publicationStatus}
                    {item.workDate ? ` · ${formatDisplayDate(item.workDate)}` : ''}
                  </p>
                  <h2 className="font-display text-lg font-medium tracking-tight text-zinc-900 dark:text-[#F0EFEA]">
                    {item.title}
                  </h2>
                  {item.description && (
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed flex-1">
                      {item.description}
                    </p>
                  )}
                  {item.audienceNote && (
                    <p className="font-mono-num text-[11px] text-zinc-500 mt-3">{item.audienceNote}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-4 pt-4 mt-4 border-t border-zinc-100 dark:border-zinc-800/80 text-xs">
                    {extUrl && (
                      <a
                        href={extUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        <span>Open link</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {fileUrl && (
                      <a
                        href={fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-zinc-700 dark:text-zinc-300 hover:underline"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>{item.fileName || 'Download file'}</span>
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/10] bg-zinc-200 dark:bg-zinc-900">
              <ImageWithFallback
                src={lightboxItem.thumbnailUrl}
                alt={lightboxItem.title}
                className="w-full h-full object-contain"
                fallbackLabel={lightboxItem.title}
              />
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setLightboxItem(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              <p className="text-xs text-zinc-500">
                {tabMeta.label} · {lightboxItem.publicationStatus}
                {lightboxItem.workDate ? ` · ${formatDisplayDate(lightboxItem.workDate)}` : ''}
              </p>
              <h2 className="font-display text-2xl font-medium">{lightboxItem.title}</h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                {lightboxItem.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
