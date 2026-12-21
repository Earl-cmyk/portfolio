import { ArrowUpRight, Mail, Phone, FileText } from 'lucide-react';
import type { ProfileSettings, ReferenceItem } from '../types.ts';
import { ImageWithFallback } from './ImageWithFallback.tsx';
import { sanitizeExternalUrl } from '../utils/portfolioLogic.ts';

interface AboutViewProps {
  profile: ProfileSettings;
  references: ReferenceItem[];
  onOpenInquiry: (type: 'hire' | 'commission') => void;
}

export function AboutView({ profile, references, onOpenInquiry }: AboutViewProps) {
  return (
    <div className="space-y-14">
      <header className="pb-6 border-b border-zinc-200 dark:border-zinc-800/80">
        <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-[#F0EFEA]">
          About
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 max-w-2xl leading-relaxed">
          {profile.fullName} · {profile.statusText}
        </p>
      </header>

      {/* Biography & Education */}
      <section className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div>
            <h2 className="font-display text-2xl font-medium tracking-tight mb-3">Biography</h2>
            <p className="text-sm sm:text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-line">
              {profile.bio}
            </p>
          </div>
          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800/80">
            <h2 className="font-display text-2xl font-medium tracking-tight mb-3">
              Technical Background
            </h2>
            <p className="text-sm sm:text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-line">
              {profile.technicalBackground}
            </p>
          </div>
        </div>

        <aside className="lg:col-span-5 p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-4">
          <h2 className="font-display text-xl font-medium tracking-tight">Education</h2>
          <div>
            <p className="text-sm font-semibold text-zinc-900 dark:text-[#F0EFEA]">
              {profile.educationInstitution}
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
              {profile.educationProgram}
            </p>
            {profile.educationNote && (
              <p className="text-xs text-zinc-500 mt-2 leading-relaxed">{profile.educationNote}</p>
            )}
          </div>
        </aside>
      </section>

      {/* Featured OJT Experience */}
      <section className="p-6 sm:p-8 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 grid md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-7 space-y-3">
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            On-the-Job Training Exposure
          </p>
          <h2 className="font-display text-2xl font-medium tracking-tight text-zinc-900 dark:text-[#F0EFEA]">
            {profile.ojtOrganization}
          </h2>
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{profile.ojtRole}</p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {profile.ojtSummary}
          </p>
        </div>
        <div className="md:col-span-5 aspect-[4/3] rounded-lg overflow-hidden bg-zinc-200 dark:bg-zinc-900">
          <ImageWithFallback
            src={profile.ojtMediaUrl}
            alt="Technical support and documentation workspace"
            className="w-full h-full object-cover"
            fallbackLabel="IT & Technical Support"
          />
        </div>
      </section>

      {/* References */}
      <section id="references" className="pt-4 border-t border-zinc-200 dark:border-zinc-800/80 space-y-5 scroll-mt-10">
        <div>
          <h2 className="font-display text-2xl font-medium tracking-tight">References</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Contact details are shown only when explicitly authorized.
          </p>
        </div>

        {references.length === 0 ? (
          <div className="py-10 px-6 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 text-center">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              No public references listed yet. Authorized references can be requested directly
              during hiring discussions or added via JALFRIS CONTROL.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-5">
            {references.map((ref) => (
              <div
                key={ref.id}
                className="p-5 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-2"
              >
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-[#F0EFEA]">
                  {ref.name}
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  {ref.designation} · {ref.organization}
                </p>
                {ref.relationshipContext && (
                  <p className="text-xs text-zinc-500 leading-relaxed">
                    {ref.relationshipContext}
                  </p>
                )}
                {ref.contactPermitted && ref.contactDetails && (
                  <p className="font-mono-num text-xs text-zinc-700 dark:text-zinc-300 pt-1">
                    {ref.contactDetails}
                  </p>
                )}
                {sanitizeExternalUrl(ref.letterUrl) && (
                  <a
                    href={sanitizeExternalUrl(ref.letterUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline pt-1"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>View reference letter</span>
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Contact & Social Media */}
      <section id="contact" className="grid md:grid-cols-2 gap-6 pt-4 border-t border-zinc-200 dark:border-zinc-800/80 scroll-mt-10">
        <div className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-4">
          <h2 className="font-display text-2xl font-medium tracking-tight">Contact</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            For project inquiries, technical assistance, or longer-term opportunities, use the
            inquiry form or any published contact channel below.
          </p>
          <div className="space-y-2 text-sm">
            {profile.email ? (
              <a
                href={`mailto:${profile.email}`}
                className="flex items-center gap-2 text-zinc-800 dark:text-zinc-200 hover:text-blue-600 dark:hover:text-blue-400"
              >
                <Mail className="w-4 h-4 text-zinc-500" />
                <span>{profile.email}</span>
              </a>
            ) : (
              <p className="text-xs text-zinc-500">
                Public email not yet published. Submit an inquiry directly below.
              </p>
            )}
            {profile.phonePublic && (
              <p className="flex items-center gap-2 text-zinc-800 dark:text-zinc-200 font-mono-num text-xs">
                <Phone className="w-4 h-4 text-zinc-500" />
                <span>{profile.phonePublic}</span>
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => onOpenInquiry('commission')}
              className="px-4 py-2 rounded-md text-xs font-medium bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer"
            >
              Commission
            </button>
            <button
              type="button"
              onClick={() => onOpenInquiry('hire')}
              className="px-4 py-2 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 cursor-pointer"
            >
              Hire Me
            </button>
          </div>
        </div>

        <div id="social" className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-4 scroll-mt-10">
          <h2 className="font-display text-2xl font-medium tracking-tight">Social Media</h2>
          {profile.socialLinks.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
              No external social media accounts linked yet. Add verified profiles in JALFRIS
              CONTROL.
            </p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {profile.socialLinks.map((link, idx) => {
                const safeUrl = sanitizeExternalUrl(link.url);
                if (!safeUrl) return null;
                return (
                  <li key={`${link.label}-${idx}`} className="py-3 first:pt-0 last:pb-0">
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 text-sm text-zinc-800 dark:text-zinc-200 hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      <span>
                        <strong className="font-medium">{link.label}</strong>
                        {link.platform && (
                          <span className="text-xs text-zinc-500 ml-2">{link.platform}</span>
                        )}
                      </span>
                      <ArrowUpRight className="w-4 h-4 shrink-0" />
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
