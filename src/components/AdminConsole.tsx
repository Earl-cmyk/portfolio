import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  Sun,
  Moon,
} from 'lucide-react';
import {
  adminDelete,
  adminPatch,
  adminPost,
  adminPut,
  changeAdminPin,
  fetchAdminBootstrap,
  logoutAdmin,
  type AdminBootstrapPayload,
} from '../lib/api.ts';
import { logOutFirebase } from '../lib/firebase.ts';
import type {
  AdminTab,
  CalendarEventItem,
  CalendarStatus,
  ComponentCatalogItem,
  CreativeCategory,
  CreativeWorkItem,
  ExpertiseCategory,
  ExpertiseItem,
  MonthlyChecklistItem,
  ProfileSettings,
  ProjectItem,
  ReferenceItem,
  ServiceItem,
} from '../types.ts';
import {
  formatBytes,
  formatDisplayDate,
  formatPhpUnitPrice,
  sanitizeExternalUrl,
  statusDisplayLabel,
} from '../utils/portfolioLogic.ts';
import { Field, UploadButton, inputCls } from './admin/AdminForms.tsx';

interface AdminConsoleProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  adminLabel: string;
  onExitToPublic: () => void;
  onLoggedOut: () => void;
}

const ADMIN_TABS: Array<{ id: AdminTab; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'profile', label: 'Profile' },
  { id: 'projects', label: 'Projects' },
  { id: 'creative', label: 'Creative Works' },
  { id: 'expertise', label: 'Expertise' },
  { id: 'services', label: 'Services' },
  { id: 'components', label: 'Components' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'inquiries', label: 'Inquiries' },
  { id: 'references', label: 'References' },
  { id: 'monthly', label: 'Monthly Review' },
  { id: 'files', label: 'Files' },
];

const DEFAULT_CHECKLIST: MonthlyChecklistItem[] = [
  { id: 'projects', label: 'Review active projects, statuses, screenshots, and live/repo links', done: false },
  { id: 'creative', label: 'Publish new creative works, research PDFs, or manuscript drafts', done: false },
  { id: 'services', label: 'Update service availability, starting rates, and electronic component stock', done: false },
  { id: 'calendar', label: 'Block academic schedule, deadlines, and open consultation windows for next month', done: false },
  { id: 'inquiries', label: 'Review and reply to pending hire, commission, and parts inquiries', done: false },
  { id: 'profile', label: 'Confirm bio, PUP status, contact links, and authorized references', done: false },
];

export function AdminConsole({
  theme,
  onToggleTheme,
  adminLabel,
  onExitToPublic,
  onLoggedOut,
}: AdminConsoleProps) {
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [data, setData] = useState<AdminBootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const showNotice = useCallback((kind: 'ok' | 'err', text: string) => {
    setNotice({ kind, text });
    setTimeout(() => setNotice((curr) => (curr?.text === text ? null : curr)), 4000);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const payload = await fetchAdminBootstrap();
      setData(payload);
    } catch (err) {
      const status = (err as Error & { status?: number }).status;
      if (status === 401 || status === 403) {
        await logoutAdmin();
        onLoggedOut();
        return;
      }
      showNotice('err', err instanceof Error ? err.message : 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [onLoggedOut, showNotice]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleLogout = async () => {
    await logoutAdmin();
    await logOutFirebase().catch(() => {});
    onLoggedOut();
  };

  return (
    <div className="min-h-screen bg-[#F5F5F2] dark:bg-[#111215] text-[#18191D] dark:text-[#F0EFEA] flex flex-col">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 flex items-center justify-between gap-4 bg-white dark:bg-[#15171B] border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-4 min-w-0">
          <span className="font-display text-lg font-medium tracking-tight whitespace-nowrap">
            JALFRIS CONTROL
          </span>
          <span className="hidden sm:inline text-xs text-zinc-500 truncate">{adminLabel}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            className="w-9 h-9 flex items-center justify-center rounded-md text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onExitToPublic}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Preview Public</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log out</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Admin Navigation */}
        <nav
          aria-label="Admin sections"
          className="lg:w-56 shrink-0 border-b lg:border-b-0 lg:border-r border-zinc-200 dark:border-zinc-800 bg-[#ECECE7]/60 dark:bg-[#14161A] p-3 flex lg:flex-col gap-1 overflow-x-auto"
        >
          {ADMIN_TABS.map((t) => {
            const openInq = t.id === 'inquiries' ? data?.summary.openInquiries ?? 0 : 0;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-2 rounded-md text-xs font-medium text-left flex items-center justify-between gap-2 whitespace-nowrap cursor-pointer transition-colors ${
                  tab === t.id
                    ? 'bg-zinc-900 text-white dark:bg-[#F0EFEA]/12 dark:text-white'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800/60'
                }`}
              >
                <span>{t.label}</span>
                {openInq > 0 && (
                  <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300">
                    {openInq}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Main Panel */}
        <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {notice && (
            <div
              role="status"
              className={`px-4 py-2.5 rounded-lg text-xs font-medium border ${
                notice.kind === 'ok'
                  ? 'bg-blue-600/10 border-blue-500/30 text-blue-800 dark:text-blue-300'
                  : 'bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300'
              }`}
            >
              {notice.text}
            </div>
          )}

          {loading || !data ? (
            <div className="py-20 text-center text-sm text-zinc-500">
              Loading JALFRIS CONTROL...
            </div>
          ) : (
            <>
              {tab === 'dashboard' && (
                <DashboardPanel data={data} onSelectTab={setTab} onNotice={showNotice} />
              )}
              {tab === 'profile' && (
                <ProfileEditor
                  profile={data.profile}
                  onSaved={refresh}
                  onNotice={showNotice}
                />
              )}
              {tab === 'projects' && (
                <ProjectsManager
                  items={data.projects}
                  onRefresh={refresh}
                  onNotice={showNotice}
                />
              )}
              {tab === 'creative' && (
                <CreativeManager
                  items={data.creativeWorks}
                  onRefresh={refresh}
                  onNotice={showNotice}
                />
              )}
              {tab === 'expertise' && (
                <ExpertiseManager
                  items={data.expertise}
                  projects={data.projects}
                  onRefresh={refresh}
                  onNotice={showNotice}
                />
              )}
              {tab === 'services' && (
                <ServicesManager
                  items={data.services}
                  onRefresh={refresh}
                  onNotice={showNotice}
                />
              )}
              {tab === 'components' && (
                <ComponentsManager
                  items={data.components}
                  onRefresh={refresh}
                  onNotice={showNotice}
                />
              )}
              {tab === 'calendar' && (
                <CalendarManager
                  items={data.calendarEvents}
                  onRefresh={refresh}
                  onNotice={showNotice}
                />
              )}
              {tab === 'inquiries' && (
                <InquiriesManager
                  items={data.inquiries}
                  onRefresh={refresh}
                  onNotice={showNotice}
                />
              )}
              {tab === 'references' && (
                <ReferencesManager
                  items={data.references}
                  onRefresh={refresh}
                  onNotice={showNotice}
                />
              )}
              {tab === 'monthly' && (
                <MonthlyReviewManager
                  reviews={data.monthlyReviews}
                  onRefresh={refresh}
                  onNotice={showNotice}
                />
              )}
              {tab === 'files' && (
                <FilesManager
                  items={data.files}
                  onRefresh={refresh}
                  onNotice={showNotice}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

/* ================= DASHBOARD ================= */
function DashboardPanel({
  data,
  onSelectTab,
  onNotice,
}: {
  data: AdminBootstrapPayload;
  onSelectTab: (t: AdminTab) => void;
  onNotice: (k: 'ok' | 'err', t: string) => void;
}) {
  const [newPin, setNewPin] = useState('');
  const [pinBusy, setPinBusy] = useState(false);

  const metrics = [
    { label: 'Total Portfolio Items', value: data.summary.totalPortfolioItems },
    { label: 'Total Projects', value: data.summary.totalProjects },
    { label: 'Published Content', value: data.summary.publishedContent },
    { label: 'Draft Content', value: data.summary.draftContent },
    { label: 'Upcoming Calendar Events', value: data.summary.upcomingCalendarCount },
    { label: 'New Inquiries', value: data.summary.openInquiries },
  ];

  const handleUpdatePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.trim().length < 6) {
      onNotice('err', 'Passcode must be at least 6 characters.');
      return;
    }
    setPinBusy(true);
    try {
      await changeAdminPin(newPin.trim());
      setNewPin('');
      onNotice('ok', 'Administrator passcode updated securely.');
    } catch (err) {
      onNotice('err', err instanceof Error ? err.message : 'Failed to update passcode.');
    } finally {
      setPinBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-medium tracking-tight">Dashboard</h1>
        <p className="text-xs text-zinc-500 mt-1">
          Latest database update:{' '}
          <span className="font-mono-num">
            {data.summary.latestUpdate ? formatDisplayDate(data.summary.latestUpdate) : '—'}
          </span>
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="p-5 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800"
          >
            <p className="text-xs text-zinc-500">{m.label}</p>
            <p className="font-mono-num text-3xl font-medium mt-2">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-4">
          <h2 className="font-display text-xl font-medium">Quick Actions</h2>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['projects', 'Manage Projects'],
                ['creative', 'Upload Creative Work'],
                ['calendar', 'Update Calendar'],
                ['inquiries', 'View Inquiries'],
                ['monthly', 'Monthly Review'],
              ] as Array<[AdminTab, string]>
            ).map(([t, label]) => (
              <button
                key={t}
                type="button"
                onClick={() => onSelectTab(t)}
                className="px-3.5 py-2 text-xs font-medium rounded-md border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={handleUpdatePin}
          className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-3"
        >
          <h2 className="font-display text-xl font-medium">Security Passcode</h2>
          <p className="text-xs text-zinc-500">
            Update the server-stored scrypt passcode hash (minimum 6 characters).
          </p>
          <div className="flex gap-2">
            <input
              type="password"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              placeholder="New passcode"
              className={inputCls}
            />
            <button
              type="submit"
              disabled={pinBusy}
              className="px-4 py-2 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] whitespace-nowrap cursor-pointer"
            >
              Update
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ================= PROFILE ================= */
function ProfileEditor({
  profile,
  onSaved,
  onNotice,
}: {
  profile: ProfileSettings;
  onSaved: () => Promise<void>;
  onNotice: (k: 'ok' | 'err', t: string) => void;
}) {
  const [form, setForm] = useState<ProfileSettings>(profile);
  const [rolesText, setRolesText] = useState(profile.roles.join('\n'));
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminPut('/api/admin/profile', {
        brandName: form.brandName,
        fullName: form.fullName,
        headline: form.headline,
        subheadline: form.subheadline,
        statusText: form.statusText,
        availabilityLabel: form.availabilityLabel,
        availabilityState: form.availabilityState === 'busy' || form.availabilityState === 'limited' ? form.availabilityState : 'available',
        roles: rolesText.split('\n').map((s) => s.trim()).filter(Boolean),
        bio: form.bio,
        educationInstitution: form.educationInstitution,
        educationProgram: form.educationProgram,
        educationNote: form.educationNote,
        technicalBackground: form.technicalBackground,
        ojtOrganization: form.ojtOrganization,
        ojtRole: form.ojtRole,
        ojtSummary: form.ojtSummary,
        ojtMediaUrl: form.ojtMediaUrl,
        avatarUrl: form.avatarUrl,
        email: form.email,
        phonePublic: form.phonePublic,
        socialLinks: form.socialLinks,
      });
      await onSaved();
      onNotice('ok', 'Profile saved.');
    } catch (err) {
      onNotice('err', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-medium tracking-tight">Profile & Identity</h1>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </div>

      <div className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Brand Name">
            <input className={inputCls} value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })} />
          </Field>
          <Field label="Full Name">
            <input className={inputCls} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </Field>
          <Field label="Current Status">
            <input className={inputCls} value={form.statusText} onChange={(e) => setForm({ ...form, statusText: e.target.value })} />
          </Field>
          <Field label="Availability Label">
            <input className={inputCls} value={form.availabilityLabel} onChange={(e) => setForm({ ...form, availabilityLabel: e.target.value })} />
          </Field>
          <Field label="Availability State">
            <select className={inputCls} value={form.availabilityState} onChange={(e) => setForm({ ...form, availabilityState: e.target.value })}>
              <option value="available">Available</option>
              <option value="limited">Limited</option>
              <option value="busy">Busy</option>
            </select>
          </Field>
          <Field label="Public Email (optional)">
            <input className={inputCls} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Public Phone (optional)">
            <input className={inputCls} value={form.phonePublic} onChange={(e) => setForm({ ...form, phonePublic: e.target.value })} />
          </Field>
          <Field label="Profile Portrait URL">
            <div className="flex gap-2 items-center">
              <input className={inputCls} value={form.avatarUrl} onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })} />
              <UploadButton label="Upload" category="profile" accept=".png,.jpg,.jpeg,.webp" onUploaded={(url) => setForm({ ...form, avatarUrl: url })} />
            </div>
          </Field>
        </div>

        <Field label="Overview Headline">
          <input className={inputCls} value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} />
        </Field>
        <Field label="Overview Subheadline">
          <textarea className={inputCls} rows={3} value={form.subheadline} onChange={(e) => setForm({ ...form, subheadline: e.target.value })} />
        </Field>
        <Field label="Professional Positioning Roles (one per line)">
          <textarea className={inputCls} rows={4} value={rolesText} onChange={(e) => setRolesText(e.target.value)} />
        </Field>
        <Field label="Biography">
          <textarea className={inputCls} rows={4} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
        </Field>
        <Field label="Technical Background">
          <textarea className={inputCls} rows={3} value={form.technicalBackground} onChange={(e) => setForm({ ...form, technicalBackground: e.target.value })} />
        </Field>

        <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
          <Field label="Education Institution">
            <input className={inputCls} value={form.educationInstitution} onChange={(e) => setForm({ ...form, educationInstitution: e.target.value })} />
          </Field>
          <Field label="Degree / Program">
            <input className={inputCls} value={form.educationProgram} onChange={(e) => setForm({ ...form, educationProgram: e.target.value })} />
          </Field>
          <Field label="OJT Organization">
            <input className={inputCls} value={form.ojtOrganization} onChange={(e) => setForm({ ...form, ojtOrganization: e.target.value })} />
          </Field>
          <Field label="OJT Role">
            <input className={inputCls} value={form.ojtRole} onChange={(e) => setForm({ ...form, ojtRole: e.target.value })} />
          </Field>
        </div>
        <Field label="OJT Experience Summary">
          <textarea className={inputCls} rows={3} value={form.ojtSummary} onChange={(e) => setForm({ ...form, ojtSummary: e.target.value })} />
        </Field>

        {/* Social Links */}
        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Social Media Links</span>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  socialLinks: [...form.socialLinks, { label: '', platform: '', url: '' }],
                })
              }
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              + Add link
            </button>
          </div>
          {form.socialLinks.map((link, idx) => (
            <div key={idx} className="grid sm:grid-cols-12 gap-2 items-center">
              <input
                placeholder="Label"
                value={link.label}
                onChange={(e) => {
                  const next = [...form.socialLinks];
                  next[idx] = { ...next[idx], label: e.target.value };
                  setForm({ ...form, socialLinks: next });
                }}
                className={`${inputCls} sm:col-span-3`}
              />
              <input
                placeholder="Platform"
                value={link.platform}
                onChange={(e) => {
                  const next = [...form.socialLinks];
                  next[idx] = { ...next[idx], platform: e.target.value };
                  setForm({ ...form, socialLinks: next });
                }}
                className={`${inputCls} sm:col-span-3`}
              />
              <input
                placeholder="https://..."
                value={link.url}
                onChange={(e) => {
                  const next = [...form.socialLinks];
                  next[idx] = { ...next[idx], url: e.target.value };
                  setForm({ ...form, socialLinks: next });
                }}
                className={`${inputCls} sm:col-span-5`}
              />
              <button
                type="button"
                aria-label="Remove social link"
                onClick={() =>
                  setForm({
                    ...form,
                    socialLinks: form.socialLinks.filter((_, i) => i !== idx),
                  })
                }
                className="sm:col-span-1 h-9 flex items-center justify-center text-zinc-500 hover:text-red-500 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}

/* ================= PROJECTS ================= */
function ProjectsManager({
  items,
  onRefresh,
  onNotice,
}: {
  items: ProjectItem[];
  onRefresh: () => Promise<void>;
  onNotice: (k: 'ok' | 'err', t: string) => void;
}) {
  const empty = {
    title: '',
    summary: '',
    description: '',
    category: 'Software & Web',
    technologies: '',
    imageUrl: '',
    liveUrl: '',
    repoUrl: '',
    devStatus: 'In Development',
    roleNotes: '',
    isFeatured: true,
    isPublished: true,
    sortOrder: 0,
  };
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(empty);

  const openNew = () => {
    setEditingId(null);
    setForm({ ...empty, sortOrder: items.length + 1 });
    setFormOpen(true);
  };

  const openEdit = (p: ProjectItem) => {
    setEditingId(p.id);
    setForm({
      title: p.title,
      summary: p.summary,
      description: p.description,
      category: p.category,
      technologies: p.technologies.join(', '),
      imageUrl: p.imageUrl,
      liveUrl: p.liveUrl,
      repoUrl: p.repoUrl,
      devStatus: p.devStatus,
      roleNotes: p.roleNotes,
      isFeatured: p.isFeatured,
      isPublished: p.isPublished,
      sortOrder: p.sortOrder,
    });
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      technologies: form.technologies.split(',').map((t) => t.trim()).filter(Boolean),
    };
    try {
      if (editingId) {
        await adminPut(`/api/admin/projects/${editingId}`, payload);
        onNotice('ok', 'Project updated.');
      } else {
        await adminPost('/api/admin/projects', payload);
        onNotice('ok', 'Project created.');
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      onNotice('err', err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await adminDelete(`/api/admin/projects/${id}`);
      onNotice('ok', 'Project deleted.');
      await onRefresh();
    } catch (err) {
      onNotice('err', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-medium tracking-tight">Projects</h1>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Project</span>
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Title *"><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Category"><input className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></Field>
            <Field label="Development Status"><input className={inputCls} value={form.devStatus} onChange={(e) => setForm({ ...form, devStatus: e.target.value })} /></Field>
            <Field label="Sort Order"><input type="number" className={inputCls} value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })} /></Field>
          </div>
          <Field label="Summary"><input className={inputCls} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></Field>
          <Field label="Full Description"><textarea rows={4} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <Field label="Technologies (comma-separated)"><input className={inputCls} value={form.technologies} onChange={(e) => setForm({ ...form, technologies: e.target.value })} /></Field>
          <Field label="Role & Contributions"><input className={inputCls} value={form.roleNotes} onChange={(e) => setForm({ ...form, roleNotes: e.target.value })} /></Field>
          <div className="grid sm:grid-cols-3 gap-4">
            <Field label="Screenshot URL">
              <div className="flex gap-2">
                <input className={inputCls} value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
                <UploadButton label="Upload" category="projects" accept=".png,.jpg,.jpeg,.webp" onUploaded={(url) => setForm({ ...form, imageUrl: url })} />
              </div>
            </Field>
            <Field label="Live Website URL"><input className={inputCls} value={form.liveUrl} onChange={(e) => setForm({ ...form, liveUrl: e.target.value })} placeholder="https://..." /></Field>
            <Field label="GitHub Repo URL"><input className={inputCls} value={form.repoUrl} onChange={(e) => setForm({ ...form, repoUrl: e.target.value })} placeholder="https://..." /></Field>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />
              Featured on Overview
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} />
              Published
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 text-xs text-zinc-500 cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer">Save Project</button>
          </div>
        </form>
      )}

      <div className="rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800">
        {items.map((p) => (
          <div key={p.id} className="p-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">
                {p.title}{' '}
                <span className="text-xs font-normal text-zinc-500">
                  · {p.isPublished ? 'Published' : 'Draft'}
                  {p.isFeatured ? ' · Featured' : ''}
                </span>
              </p>
              <p className="text-xs text-zinc-500 truncate">{p.category} · {p.devStatus}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => openEdit(p)} aria-label={`Edit ${p.title}`} className="p-2 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"><Edit3 className="w-4 h-4" /></button>
              <button type="button" onClick={() => handleDelete(p.id)} aria-label={`Delete ${p.title}`} className="p-2 rounded hover:bg-red-500/10 text-zinc-500 hover:text-red-500 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================= CREATIVE WORKS ================= */
function CreativeManager({
  items,
  onRefresh,
  onNotice,
}: {
  items: CreativeWorkItem[];
  onRefresh: () => Promise<void>;
  onNotice: (k: 'ok' | 'err', t: string) => void;
}) {
  const empty = {
    category: 'content' as CreativeCategory,
    title: '',
    description: '',
    thumbnailUrl: '',
    externalUrl: '',
    fileUrl: '',
    fileName: '',
    workDate: new Date().toISOString().slice(0, 10),
    publicationStatus: 'Draft',
    audienceNote: '',
    isPublished: false,
    sortOrder: 0,
  };
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(empty);

  const openEdit = (w: CreativeWorkItem) => {
    setEditingId(w.id);
    setForm({
      category: w.category,
      title: w.title,
      description: w.description,
      thumbnailUrl: w.thumbnailUrl,
      externalUrl: w.externalUrl,
      fileUrl: w.fileUrl,
      fileName: w.fileName,
      workDate: w.workDate,
      publicationStatus: w.publicationStatus,
      audienceNote: w.audienceNote,
      isPublished: w.isPublished,
      sortOrder: w.sortOrder,
    });
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await adminPut(`/api/admin/creative/${editingId}`, form);
        onNotice('ok', 'Creative work updated.');
      } else {
        await adminPost('/api/admin/creative', form);
        onNotice('ok', 'Creative work created.');
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      onNotice('err', err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-medium tracking-tight">Creative Works</h1>
        <button
          type="button"
          onClick={() => { setEditingId(null); setForm(empty); setFormOpen(true); }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Entry</span>
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <Field label="Category">
              <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as CreativeCategory })}>
                <option value="content">Content Creation</option>
                <option value="literary">Literary Works</option>
                <option value="research">Research</option>
                <option value="design">Design and Media</option>
              </select>
            </Field>
            <Field label="Date"><input type="date" className={inputCls} value={form.workDate} onChange={(e) => setForm({ ...form, workDate: e.target.value })} /></Field>
            <Field label="Status"><input className={inputCls} value={form.publicationStatus} onChange={(e) => setForm({ ...form, publicationStatus: e.target.value })} placeholder="Draft / Published" /></Field>
          </div>
          <Field label="Title *"><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Description"><textarea rows={3} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Thumbnail URL">
              <div className="flex gap-2">
                <input className={inputCls} value={form.thumbnailUrl} onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })} />
                <UploadButton label="Upload" category="creative" accept=".png,.jpg,.jpeg,.webp" onUploaded={(url) => setForm({ ...form, thumbnailUrl: url })} />
              </div>
            </Field>
            <Field label="Uploaded Document / Manuscript / PDF">
              <div className="flex gap-2">
                <input className={inputCls} value={form.fileUrl} onChange={(e) => setForm({ ...form, fileUrl: e.target.value })} />
                <UploadButton label="Upload" category="documents" onUploaded={(url, name) => setForm({ ...form, fileUrl: url, fileName: name })} />
              </div>
            </Field>
            <Field label="External Video / Channel / Link"><input className={inputCls} value={form.externalUrl} onChange={(e) => setForm({ ...form, externalUrl: e.target.value })} placeholder="https://..." /></Field>
            <Field label="Audience / Publication Note"><input className={inputCls} value={form.audienceNote} onChange={(e) => setForm({ ...form, audienceNote: e.target.value })} /></Field>
          </div>
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} />
            Published (visible in Public Viewer Mode)
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 text-xs text-zinc-500 cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer">Save Entry</button>
          </div>
        </form>
      )}

      <div className="rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800">
        {items.map((w) => (
          <div key={w.id} className="p-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">
                {w.title}{' '}
                <span className="text-xs font-normal text-zinc-500">· {w.isPublished ? 'Published' : 'Draft'}</span>
              </p>
              <p className="text-xs text-zinc-500">{w.category} · {w.publicationStatus}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => openEdit(w)} className="p-2 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"><Edit3 className="w-4 h-4" /></button>
              <button type="button" onClick={async () => { await adminDelete(`/api/admin/creative/${w.id}`); onNotice('ok', 'Deleted.'); await onRefresh(); }} className="p-2 rounded hover:bg-red-500/10 text-zinc-500 hover:text-red-500 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================= EXPERTISE ================= */
function ExpertiseManager({
  items,
  projects,
  onRefresh,
  onNotice,
}: {
  items: ExpertiseItem[];
  projects: ProjectItem[];
  onRefresh: () => Promise<void>;
  onNotice: (k: 'ok' | 'err', t: string) => void;
}) {
  const empty = {
    category: 'software' as ExpertiseCategory,
    title: '',
    description: '',
    levelLabel: '',
    evidenceText: '',
    relatedProjectId: null as number | null,
    isPublished: true,
    sortOrder: 0,
  };
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(empty);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await adminPut(`/api/admin/expertise/${editingId}`, form);
      } else {
        await adminPost('/api/admin/expertise', form);
      }
      setFormOpen(false);
      onNotice('ok', 'Expertise item saved.');
      await onRefresh();
    } catch (err) {
      onNotice('err', err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-medium tracking-tight">Expertise</h1>
        <button type="button" onClick={() => { setEditingId(null); setForm(empty); setFormOpen(true); }} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer">
          <Plus className="w-3.5 h-3.5" /><span>Add Skill</span>
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Category">
              <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ExpertiseCategory })}>
                <option value="software">Software & Web</option>
                <option value="it_ops">IT Operations</option>
                <option value="electronics">Electronics</option>
                <option value="admin">Administrative</option>
              </select>
            </Field>
            <Field label="Skill Title *"><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Qualitative Level (optional)"><input className={inputCls} value={form.levelLabel} onChange={(e) => setForm({ ...form, levelLabel: e.target.value })} placeholder="e.g., Coursework / Hands-on" /></Field>
            <Field label="Related Project">
              <select className={inputCls} value={form.relatedProjectId ?? ''} onChange={(e) => setForm({ ...form, relatedProjectId: e.target.value ? Number(e.target.value) : null })}>
                <option value="">None</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Description"><textarea rows={2} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <Field label="Supporting Evidence"><input className={inputCls} value={form.evidenceText} onChange={(e) => setForm({ ...form, evidenceText: e.target.value })} /></Field>
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} /> Published
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 text-xs text-zinc-500 cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer">Save</button>
          </div>
        </form>
      )}

      <div className="rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800">
        {items.map((item) => (
          <div key={item.id} className="p-3.5 px-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium">{item.title} <span className="text-xs font-normal text-zinc-500">· {item.category}</span></p>
              <p className="text-xs text-zinc-500 truncate">{item.description}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => { setEditingId(item.id); setForm({ category: item.category, title: item.title, description: item.description, levelLabel: item.levelLabel, evidenceText: item.evidenceText, relatedProjectId: item.relatedProjectId, isPublished: item.isPublished, sortOrder: item.sortOrder }); setFormOpen(true); }} className="p-2 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"><Edit3 className="w-4 h-4" /></button>
              <button type="button" onClick={async () => { await adminDelete(`/api/admin/expertise/${item.id}`); onNotice('ok', 'Deleted.'); await onRefresh(); }} className="p-2 rounded hover:bg-red-500/10 text-zinc-500 hover:text-red-500 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================= SERVICES ================= */
function ServicesManager({
  items,
  onRefresh,
  onNotice,
}: {
  items: ServiceItem[];
  onRefresh: () => Promise<void>;
  onNotice: (k: 'ok' | 'err', t: string) => void;
}) {
  const empty = { title: '', category: 'Software & Web', description: '', startingPrice: '', availability: 'Open for inquiry', requirements: '', isPublished: true, sortOrder: 0 };
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(empty);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) await adminPut(`/api/admin/services/${editingId}`, form);
      else await adminPost('/api/admin/services', form);
      setFormOpen(false);
      onNotice('ok', 'Service saved.');
      await onRefresh();
    } catch (err) {
      onNotice('err', err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-medium tracking-tight">Services</h1>
        <button type="button" onClick={() => { setEditingId(null); setForm(empty); setFormOpen(true); }} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer">
          <Plus className="w-3.5 h-3.5" /><span>Add Service</span>
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Service Title *"><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Category *"><input required className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></Field>
            <Field label="Starting Price (optional)"><input className={inputCls} value={form.startingPrice} onChange={(e) => setForm({ ...form, startingPrice: e.target.value })} placeholder="e.g., ₱3,500" /></Field>
            <Field label="Availability"><input className={inputCls} value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} /></Field>
          </div>
          <Field label="Description"><textarea rows={3} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <Field label="Requirements"><input className={inputCls} value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} /></Field>
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} /> Published</label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 text-xs text-zinc-500 cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer">Save</button>
          </div>
        </form>
      )}

      <div className="rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800">
        {items.map((s) => (
          <div key={s.id} className="p-3.5 px-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium">{s.title} <span className="text-xs font-normal text-zinc-500">· {s.availability}</span></p>
              <p className="text-xs text-zinc-500">{s.category} · {s.startingPrice || 'By inquiry'}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => { setEditingId(s.id); setForm({ title: s.title, category: s.category, description: s.description, startingPrice: s.startingPrice, availability: s.availability, requirements: s.requirements, isPublished: s.isPublished, sortOrder: s.sortOrder }); setFormOpen(true); }} className="p-2 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"><Edit3 className="w-4 h-4" /></button>
              <button type="button" onClick={async () => { await adminDelete(`/api/admin/services/${s.id}`); onNotice('ok', 'Deleted.'); await onRefresh(); }} className="p-2 rounded hover:bg-red-500/10 text-zinc-500 hover:text-red-500 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================= COMPONENTS CATALOG ================= */
function ComponentsManager({
  items,
  onRefresh,
  onNotice,
}: {
  items: ComponentCatalogItem[];
  onRefresh: () => Promise<void>;
  onNotice: (k: 'ok' | 'err', t: string) => void;
}) {
  const empty = { name: '', category: 'Passives', specification: '', unitPrice: '', currency: 'PHP', stockStatus: 'In stock', stockQty: '', notes: '', isPublished: true, sortOrder: 0 };
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(empty);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      category: form.category,
      specification: form.specification,
      unitPrice: form.unitPrice.trim() ? form.unitPrice.trim() : null,
      currency: form.currency,
      stockStatus: form.stockStatus,
      stockQty: form.stockQty.trim() ? Number(form.stockQty) : null,
      notes: form.notes,
      isPublished: form.isPublished,
      sortOrder: form.sortOrder,
    };
    try {
      if (editingId) await adminPut(`/api/admin/components/${editingId}`, payload);
      else await adminPost('/api/admin/components', payload);
      setFormOpen(false);
      onNotice('ok', 'Component saved.');
      await onRefresh();
    } catch (err) {
      onNotice('err', err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-medium tracking-tight">Electronic Components</h1>
        <button type="button" onClick={() => { setEditingId(null); setForm(empty); setFormOpen(true); }} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer">
          <Plus className="w-3.5 h-3.5" /><span>Add Component</span>
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Component Name *"><input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Category *"><input required className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></Field>
            <Field label="Unit Price (PHP)"><input type="number" step="0.01" className={inputCls} value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} /></Field>
            <Field label="Stock Status"><input className={inputCls} value={form.stockStatus} onChange={(e) => setForm({ ...form, stockStatus: e.target.value })} /></Field>
            <Field label="Stock Quantity (optional)"><input type="number" className={inputCls} value={form.stockQty} onChange={(e) => setForm({ ...form, stockQty: e.target.value })} /></Field>
            <Field label="Specification"><input className={inputCls} value={form.specification} onChange={(e) => setForm({ ...form, specification: e.target.value })} /></Field>
          </div>
          <Field label="Notes"><input className={inputCls} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 text-xs text-zinc-500 cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer">Save</button>
          </div>
        </form>
      )}

      <div className="rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800">
        {items.map((c) => (
          <div key={c.id} className="p-3.5 px-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium">{c.name}</p>
              <p className="text-xs text-zinc-500 font-mono-num">
                {formatPhpUnitPrice(c.unitPrice, c.currency)} · {c.stockStatus}
                {c.stockQty !== null ? ` (${c.stockQty})` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => { setEditingId(c.id); setForm({ name: c.name, category: c.category, specification: c.specification, unitPrice: c.unitPrice ?? '', currency: c.currency, stockStatus: c.stockStatus, stockQty: c.stockQty !== null ? String(c.stockQty) : '', notes: c.notes, isPublished: c.isPublished, sortOrder: c.sortOrder }); setFormOpen(true); }} className="p-2 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"><Edit3 className="w-4 h-4" /></button>
              <button type="button" onClick={async () => { await adminDelete(`/api/admin/components/${c.id}`); onNotice('ok', 'Deleted.'); await onRefresh(); }} className="p-2 rounded hover:bg-red-500/10 text-zinc-500 hover:text-red-500 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================= CALENDAR ================= */
function CalendarManager({
  items,
  onRefresh,
  onNotice,
}: {
  items: CalendarEventItem[];
  onRefresh: () => Promise<void>;
  onNotice: (k: 'ok' | 'err', t: string) => void;
}) {
  const empty = {
    title: '',
    eventDate: new Date().toISOString().slice(0, 10),
    endDate: '',
    status: 'available' as CalendarStatus,
    publicSummary: '',
    privateNotes: '',
    isPublic: true,
  };
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(empty);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) await adminPut(`/api/admin/calendar/${editingId}`, form);
      else await adminPost('/api/admin/calendar', form);
      setFormOpen(false);
      onNotice('ok', 'Calendar entry saved.');
      await onRefresh();
    } catch (err) {
      onNotice('err', err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-medium tracking-tight">Calendar</h1>
        <button type="button" onClick={() => { setEditingId(null); setForm(empty); setFormOpen(true); }} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer">
          <Plus className="w-3.5 h-3.5" /><span>Add Date Block</span>
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Title *"><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Status">
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as CalendarStatus })}>
                <option value="available">Available</option>
                <option value="consultation">Consultation Open</option>
                <option value="scheduled">Scheduled</option>
                <option value="deadline">Deadline</option>
                <option value="busy">Busy</option>
              </select>
            </Field>
            <Field label="Start Date *"><input type="date" required className={inputCls} value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} /></Field>
            <Field label="End Date (optional)"><input type="date" className={inputCls} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></Field>
          </div>
          <Field label="Public Summary"><input className={inputCls} value={form.publicSummary} onChange={(e) => setForm({ ...form, publicSummary: e.target.value })} /></Field>
          <Field label="Private Notes (Admin-only, never shown publicly)"><textarea rows={2} className={inputCls} value={form.privateNotes} onChange={(e) => setForm({ ...form, privateNotes: e.target.value })} /></Field>
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" checked={form.isPublic} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} /> Show title and summary on public calendar</label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 text-xs text-zinc-500 cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer">Save</button>
          </div>
        </form>
      )}

      <div className="rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800">
        {items.map((ev) => (
          <div key={ev.id} className="p-4 flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-medium">{ev.title} <span className="text-xs font-normal text-zinc-500">· {statusDisplayLabel(ev.status)} · {ev.isPublic ? 'Public' : 'Private'}</span></p>
              <p className="font-mono-num text-xs text-zinc-500">{formatDisplayDate(ev.eventDate)}{ev.endDate ? ` – ${formatDisplayDate(ev.endDate)}` : ''}</p>
              {ev.privateNotes && <p className="text-xs text-amber-700 dark:text-amber-400">Private note: {ev.privateNotes}</p>}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => { setEditingId(ev.id); setForm({ title: ev.title, eventDate: ev.eventDate, endDate: ev.endDate, status: ev.status, publicSummary: ev.publicSummary, privateNotes: ev.privateNotes ?? '', isPublic: ev.isPublic }); setFormOpen(true); }} className="p-2 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"><Edit3 className="w-4 h-4" /></button>
              <button type="button" onClick={async () => { await adminDelete(`/api/admin/calendar/${ev.id}`); onNotice('ok', 'Deleted.'); await onRefresh(); }} className="p-2 rounded hover:bg-red-500/10 text-zinc-500 hover:text-red-500 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================= INQUIRIES ================= */
function InquiriesManager({
  items,
  onRefresh,
  onNotice,
}: {
  items: AdminBootstrapPayload['inquiries'];
  onRefresh: () => Promise<void>;
  onNotice: (k: 'ok' | 'err', t: string) => void;
}) {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-medium tracking-tight">Inquiries Inbox</h1>
      {items.length === 0 ? (
        <div className="p-12 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 text-center text-sm text-zinc-500">
          No client or hiring inquiries received yet.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((inq) => (
            <div key={inq.id} className="p-5 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono-num text-[11px] text-zinc-500">{inq.referenceCode} · {inq.inquiryType.toUpperCase()} · {formatDisplayDate(inq.createdAt)}</p>
                  <h2 className="text-base font-semibold mt-0.5">{inq.clientName}</h2>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">{inq.clientEmail} · {inq.serviceCategory}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={inq.status}
                    onChange={async (e) => {
                      await adminPatch(`/api/admin/inquiries/${inq.id}`, { status: e.target.value });
                      onNotice('ok', 'Status updated.');
                      await onRefresh();
                    }}
                    className="px-2.5 py-1.5 text-xs rounded-md bg-zinc-50 dark:bg-[#111215] border border-zinc-300 dark:border-zinc-700"
                  >
                    <option value="new">New</option>
                    <option value="reviewed">Reviewed</option>
                    <option value="replied">Replied</option>
                    <option value="archived">Archived</option>
                  </select>
                  <button type="button" onClick={async () => { await adminDelete(`/api/admin/inquiries/${inq.id}`); onNotice('ok', 'Inquiry deleted.'); await onRefresh(); }} className="p-2 rounded hover:bg-red-500/10 text-zinc-500 hover:text-red-500 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">{inq.projectDescription}</p>
              {(inq.budgetRange || inq.desiredDeadline || inq.referenceLinks) && (
                <p className="text-xs text-zinc-500 font-mono-num">
                  {inq.budgetRange ? `Budget: ${inq.budgetRange} · ` : ''}
                  {inq.desiredDeadline ? `Target: ${inq.desiredDeadline} · ` : ''}
                  {inq.referenceLinks ? `Links: ${inq.referenceLinks}` : ''}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ================= REFERENCES ================= */
function ReferencesManager({
  items,
  onRefresh,
  onNotice,
}: {
  items: ReferenceItem[];
  onRefresh: () => Promise<void>;
  onNotice: (k: 'ok' | 'err', t: string) => void;
}) {
  const empty = { name: '', designation: '', organization: '', contactDetails: '', contactPermitted: false, relationshipContext: '', letterUrl: '', isPublished: false, sortOrder: 0 };
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(empty);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) await adminPut(`/api/admin/references/${editingId}`, form);
      else await adminPost('/api/admin/references', form);
      setFormOpen(false);
      onNotice('ok', 'Reference saved.');
      await onRefresh();
    } catch (err) {
      onNotice('err', err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-medium tracking-tight">References</h1>
        <button type="button" onClick={() => { setEditingId(null); setForm(empty); setFormOpen(true); }} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer">
          <Plus className="w-3.5 h-3.5" /><span>Add Reference</span>
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSubmit} className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Name *"><input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Designation *"><input required className={inputCls} value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} /></Field>
            <Field label="Organization *"><input required className={inputCls} value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} /></Field>
            <Field label="Contact Details"><input className={inputCls} value={form.contactDetails} onChange={(e) => setForm({ ...form, contactDetails: e.target.value })} /></Field>
          </div>
          <Field label="Relationship / Context"><input className={inputCls} value={form.relationshipContext} onChange={(e) => setForm({ ...form, relationshipContext: e.target.value })} /></Field>
          <Field label="Reference Letter URL / PDF">
            <div className="flex gap-2">
              <input className={inputCls} value={form.letterUrl} onChange={(e) => setForm({ ...form, letterUrl: e.target.value })} />
              <UploadButton label="Upload PDF" category="references" accept=".pdf,.png,.jpg,.jpeg" onUploaded={(url) => setForm({ ...form, letterUrl: url })} />
            </div>
          </Field>
          <div className="flex gap-6 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.contactPermitted} onChange={(e) => setForm({ ...form, contactPermitted: e.target.checked })} /> Contact display permitted</label>
            <label className="inline-flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} /> Published</label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 text-xs text-zinc-500 cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer">Save</button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <div className="p-10 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 text-center text-sm text-zinc-500">
          No references added yet. Only add authorized references.
        </div>
      ) : (
        <div className="rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800">
          {items.map((r) => (
            <div key={r.id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium">{r.name} <span className="text-xs font-normal text-zinc-500">· {r.isPublished ? 'Published' : 'Hidden'}</span></p>
                <p className="text-xs text-zinc-500">{r.designation} · {r.organization}</p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => { setEditingId(r.id); setForm({ name: r.name, designation: r.designation, organization: r.organization, contactDetails: r.contactDetails, contactPermitted: r.contactPermitted, relationshipContext: r.relationshipContext, letterUrl: r.letterUrl, isPublished: r.isPublished, sortOrder: r.sortOrder }); setFormOpen(true); }} className="p-2 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"><Edit3 className="w-4 h-4" /></button>
                <button type="button" onClick={async () => { await adminDelete(`/api/admin/references/${r.id}`); onNotice('ok', 'Deleted.'); await onRefresh(); }} className="p-2 rounded hover:bg-red-500/10 text-zinc-500 hover:text-red-500 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ================= MONTHLY REVIEW ================= */
function MonthlyReviewManager({
  reviews,
  onRefresh,
  onNotice,
}: {
  reviews: AdminBootstrapPayload['monthlyReviews'];
  onRefresh: () => Promise<void>;
  onNotice: (k: 'ok' | 'err', t: string) => void;
}) {
  const currentMonth = new Date().toISOString().slice(0, 7);
  const existing = reviews.find((r) => r.reviewMonth === currentMonth);
  const [month, setMonth] = useState(currentMonth);
  const [checklist, setChecklist] = useState<MonthlyChecklistItem[]>(
    existing?.checklist?.length ? existing.checklist : DEFAULT_CHECKLIST,
  );
  const [notes, setNotes] = useState(existing?.notes ?? '');

  const save = async (markComplete: boolean) => {
    try {
      await adminPost('/api/admin/monthly-reviews', { reviewMonth: month, checklist, notes, markComplete });
      onNotice('ok', markComplete ? 'Monthly review marked complete.' : 'Monthly review draft saved.');
      await onRefresh();
    } catch (err) {
      onNotice('err', err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="font-display text-3xl font-medium tracking-tight">Monthly Update Workflow</h1>
      <div className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-5">
        <Field label="Review Month">
          <input type="month" className={inputCls} value={month} onChange={(e) => {
            const m = e.target.value;
            setMonth(m);
            const match = reviews.find((r) => r.reviewMonth === m);
            setChecklist(match?.checklist?.length ? match.checklist : DEFAULT_CHECKLIST);
            setNotes(match?.notes ?? '');
          }} />
        </Field>
        <div className="space-y-2.5">
          {checklist.map((item, idx) => (
            <label key={item.id} className="flex items-start gap-3 text-sm cursor-pointer">
              <input
                type="checkbox"
                className="mt-1"
                checked={item.done}
                onChange={(e) => {
                  const next = [...checklist];
                  next[idx] = { ...next[idx], done: e.target.checked };
                  setChecklist(next);
                }}
              />
              <span className={item.done ? 'line-through text-zinc-500' : ''}>{item.label}</span>
            </label>
          ))}
        </div>
        <Field label="Monthly Notes">
          <textarea rows={3} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Summary of updates published this month..." />
        </Field>
        <div className="flex gap-3">
          <button type="button" onClick={() => save(false)} className="px-4 py-2 text-xs font-medium rounded-md border border-zinc-300 dark:border-zinc-700 cursor-pointer">Save Progress</button>
          <button type="button" onClick={() => save(true)} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer">
            <Check className="w-3.5 h-3.5" /><span>Mark Month Complete</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ================= FILES ================= */
function FilesManager({
  items,
  onRefresh,
  onNotice,
}: {
  items: AdminBootstrapPayload['files'];
  onRefresh: () => Promise<void>;
  onNotice: (k: 'ok' | 'err', t: string) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-medium tracking-tight">File Library</h1>
        <UploadButton
          label="Upload File"
          category="library"
          onUploaded={async () => {
            onNotice('ok', 'File uploaded.');
            await onRefresh();
          }}
        />
      </div>

      {items.length === 0 ? (
        <div className="p-10 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 text-center text-sm text-zinc-500">
          No uploaded files yet. Allowed: PNG, JPG, WEBP, PDF, DOC, DOCX, TXT, MD (up to 10 MB).
        </div>
      ) : (
        <div className="rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800">
          {items.map((f) => (
            <div key={f.id} className="p-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{f.originalName}</p>
                <p className="font-mono-num text-xs text-zinc-500">{formatBytes(f.sizeBytes)} · {f.publicUrl}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {sanitizeExternalUrl(f.publicUrl) && (
                  <a href={sanitizeExternalUrl(f.publicUrl)} target="_blank" rel="noopener noreferrer" className="p-2 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800"><ExternalLink className="w-4 h-4" /></a>
                )}
                <button type="button" onClick={async () => { await adminDelete(`/api/admin/files/${f.id}`); onNotice('ok', 'File deleted.'); await onRefresh(); }} className="p-2 rounded hover:bg-red-500/10 text-zinc-500 hover:text-red-500 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
