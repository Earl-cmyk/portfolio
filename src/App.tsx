import { useCallback, useEffect, useState } from 'react';
import { fetchPublicPortfolio, getAdminToken } from './lib/api.ts';
import type { InquiryType, PublicPage, PublicPortfolioPayload } from './types.ts';
import { Sidebar } from './components/Sidebar.tsx';
import { OverviewView } from './components/OverviewView.tsx';
import { ExpertiseView } from './components/ExpertiseView.tsx';
import { CreativeWorksView } from './components/CreativeWorksView.tsx';
import { ServicesView } from './components/ServicesView.tsx';
import { CalendarView } from './components/CalendarView.tsx';
import { AboutView } from './components/AboutView.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import { InquiryModal } from './components/InquiryModal.tsx';
import { AdminConsole } from './components/AdminConsole.tsx';
import { ImageWithFallback } from './components/ImageWithFallback.tsx';
import { Compass, Heart, Code2 } from 'lucide-react';

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('jalfris-theme');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [data, setData] = useState<PublicPortfolioPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [activePage, setActivePage] = useState<PublicPage>('overview');
  const [adminMode, setAdminMode] = useState(false);
  const [adminSessionLabel, setAdminSessionLabel] = useState('');

  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryType, setInquiryType] = useState<InquiryType>('commission');
  const [inquiryCategory, setInquiryCategory] = useState('');

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('jalfris-theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const loadPortfolio = useCallback(async () => {
    try {
      setLoadError('');
      const payload = await fetchPublicPortfolio();
      setData(payload);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load portfolio.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio]);

  const handleNavigate = (page: PublicPage, anchor?: string) => {
    setAdminMode(false);
    setActivePage(page);
    if (anchor) {
      setTimeout(() => {
        document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenInquiry = (type: InquiryType, category = '') => {
    setInquiryType(type);
    setInquiryCategory(category);
    setInquiryOpen(true);
  };

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const isAdminAuthenticated = Boolean(getAdminToken() && adminSessionLabel);

  if (adminMode && isAdminAuthenticated) {
    return (
      <AdminConsole
        theme={theme}
        onToggleTheme={toggleTheme}
        adminLabel={adminSessionLabel}
        onExitToPublic={() => {
          setAdminMode(false);
          loadPortfolio();
        }}
        onLoggedOut={() => {
          setAdminSessionLabel('');
          setAdminMode(false);
          loadPortfolio();
        }}
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F5F2] dark:bg-[#111215] text-zinc-500 text-sm">
        Loading portfolio...
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#F5F5F2] dark:bg-[#111215] p-6 text-center">
        <h1 className="font-display text-2xl font-medium">JALFRIS</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md">
          {loadError || 'Unable to load portfolio data right now.'}
        </p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            loadPortfolio();
          }}
          className="px-4 py-2 rounded-md text-xs font-medium bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="site-shell min-h-screen bg-[#F5F5F2] dark:bg-[#111215] text-[#18191D] dark:text-[#F0EFEA] transition-colors duration-200">
      <header className="main-navbar">
        <button className="navbar-brand" onClick={() => handleNavigate('overview')} aria-label="JALFRIS home">
          <ImageWithFallback src={data.profile.avatarUrl} alt={data.profile.fullName || 'Profile'} />
        </button>
        <nav className="primary-nav" aria-label="Main navigation">
          <button className={activePage === 'overview' ? 'active' : ''} onClick={() => handleNavigate('overview')}><Compass size={16}/> Overview</button>
          <button className={activePage === 'creative' ? 'active' : ''} onClick={() => handleNavigate('creative')}><Heart size={16}/> Passion</button>
          <button className={activePage === 'expertise' ? 'active' : ''} onClick={() => handleNavigate('expertise')}><Code2 size={16}/> Technical</button>
        </nav>
        <span className="navbar-wordmark">JALFRIS</span>
      </header>
      <Sidebar
        profile={data.profile}
        activePage={activePage}
        onNavigate={handleNavigate}
        onOpenInquiry={(type, cat) => handleOpenInquiry(type, cat)}
        theme={theme}
        onToggleTheme={toggleTheme}
        isAdminAuthenticated={isAdminAuthenticated}
        onOpenAdmin={() => setAdminMode(true)}
      />

      <main className="page-content min-w-0 px-5 sm:px-8 lg:px-12 xl:px-16 py-8 lg:py-12 w-full">
        {activePage === 'overview' && (
          <OverviewView
            profile={data.profile}
            projects={data.projects}
            expertise={data.expertise}
            calendarEvents={data.calendarEvents}
            recentUpdates={data.recentUpdates}
            onNavigate={handleNavigate}
            onOpenInquiry={(type, cat) => handleOpenInquiry(type, cat)}
          />
        )}
        {activePage === 'expertise' && (
          <ExpertiseView expertise={data.expertise} projects={data.projects} profile={data.profile} />
        )}
        {activePage === 'creative' && <CreativeWorksView works={data.creativeWorks} profile={data.profile} />}
        {activePage === 'services' && (
          <ServicesView
            services={data.services}
            components={data.components}
            onOpenInquiry={(type, cat) => handleOpenInquiry(type, cat)}
          />
        )}
        {activePage === 'calendar' && (
          <CalendarView
            events={data.calendarEvents}
            onOpenInquiry={(type, cat) => handleOpenInquiry(type, cat)}
          />
        )}
        {activePage === 'about' && (
          <AboutView
            profile={data.profile}
            references={data.references}
            onOpenInquiry={(type) => handleOpenInquiry(type)}
          />
        )}
        {activePage === 'settings' && (
          <SettingsView
            theme={theme}
            onToggleTheme={toggleTheme}
            isAdminAuthenticated={isAdminAuthenticated}
            onAuthenticated={(label) => {
              setAdminSessionLabel(label);
              setAdminMode(true);
            }}
            onOpenAdmin={() => setAdminMode(true)}
          />
        )}
      </main>

      <InquiryModal
        open={inquiryOpen}
        initialType={inquiryType}
        initialCategory={inquiryCategory}
        services={data.services}
        onClose={() => setInquiryOpen(false)}
      />
    </div>
  );
}
