import { useEffect, useState } from 'react';
import { Lock, Sun, Moon, ShieldCheck } from 'lucide-react';
import type { AdminAuthStatus } from '../types.ts';
import {
  claimAdminPin,
  fetchAdminAuthStatus,
  loginAdminGoogle,
  loginAdminPin,
} from '../lib/api.ts';
import { signInWithGoogle } from '../lib/firebase.ts';

interface SettingsViewProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  isAdminAuthenticated: boolean;
  onAuthenticated: (label: string, authMethod: string) => void;
  onOpenAdmin: () => void;
}

export function SettingsView({
  theme,
  onToggleTheme,
  isAdminAuthenticated,
  onAuthenticated,
  onOpenAdmin,
}: SettingsViewProps) {
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchAdminAuthStatus()
      .then((s) => setAuthStatus(s))
      .catch(() => setError('Unable to check administrator login status.'))
      .finally(() => setLoadingStatus(false));
  }, []);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (pin.trim().length < 6) {
      setError('Choose a passcode of at least 6 characters.');
      return;
    }
    if (pin !== confirmPin) {
      setError('Passcodes do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await claimAdminPin(pin);
      setPin('');
      setConfirmPin('');
      onAuthenticated(res.session.label, res.session.authMethod);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save passcode.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePinLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!pin) {
      setError('Enter your administrator passcode.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await loginAdminPin(pin);
      setPin('');
      onAuthenticated(res.session.label, res.session.authMethod);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      const cred = await signInWithGoogle();
      const idToken = await cred.user.getIdToken();
      const res = await loginAdminGoogle(idToken);
      onAuthenticated(res.session.label, res.session.authMethod);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in was cancelled or denied.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-10 max-w-2xl">
      <header className="pb-6 border-b border-zinc-200 dark:border-zinc-800/80">
        <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-zinc-900 dark:text-[#F0EFEA]">
          Settings
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2">
          Appearance preferences, privacy notice, and private administrator access.
        </p>
      </header>

      {/* Theme Preference */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-[#F0EFEA]">Appearance</h2>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
            Switch between dark graphite and neutral light themes.
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          <span>{theme === 'dark' ? 'Use Light Theme' : 'Use Dark Theme'}</span>
        </button>
      </section>

      {/* Administrator Login */}
      <section className="p-6 sm:p-8 rounded-xl bg-white dark:bg-[#181A1F] border border-zinc-200 dark:border-zinc-800 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
          </div>
          <div>
            <h2 className="font-display text-xl font-medium tracking-tight">
              Administrator Login
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
              Private access to JALFRIS CONTROL for updating projects, creative archives,
              services, components, calendar notes, and inquiries.
            </p>
          </div>
        </div>

        {isAdminAuthenticated ? (
          <div className="p-4 rounded-lg bg-blue-600/10 border border-blue-500/20 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-medium text-blue-800 dark:text-blue-300">
              <ShieldCheck className="w-4 h-4" />
              <span>Authenticated session active</span>
            </div>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="px-4 py-2 rounded-md text-xs font-medium bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] cursor-pointer"
            >
              Open JALFRIS CONTROL
            </button>
          </div>
        ) : loadingStatus ? (
          <p className="text-xs text-zinc-500">Checking security configuration...</p>
        ) : authStatus?.needsFirstRunClaim ? (
          <form onSubmit={handleClaim} className="space-y-4">
            <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
              No administrator passcode has been configured yet. Create your private passcode below
              to claim JALFRIS CONTROL. Once saved, it is stored hashed on the server and this setup
              form locks permanently.
            </div>
            <div>
              <label htmlFor="claim-pin" className="block text-xs font-medium mb-1.5">
                New Administrator Passcode
              </label>
              <input
                id="claim-pin"
                type="password"
                autoComplete="new-password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-3 py-2 text-sm rounded-md bg-zinc-50 dark:bg-[#111215] border border-zinc-300 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            </div>
            <div>
              <label htmlFor="claim-pin-confirm" className="block text-xs font-medium mb-1.5">
                Confirm Passcode
              </label>
              <input
                id="claim-pin-confirm"
                type="password"
                autoComplete="new-password"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value)}
                placeholder="Repeat passcode"
                className="w-full px-3 py-2 text-sm rounded-md bg-zinc-50 dark:bg-[#111215] border border-zinc-300 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            </div>
            {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-md text-xs font-medium bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Configuring...' : 'Set Passcode & Enter'}
            </button>
          </form>
        ) : (
          <form onSubmit={handlePinLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-pin-input" className="block text-xs font-medium mb-1.5">
                Administrator Passcode / PIN
              </label>
              <input
                id="admin-pin-input"
                type="password"
                autoComplete="current-password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter passcode"
                className="w-full px-3 py-2 text-sm rounded-md bg-zinc-50 dark:bg-[#111215] border border-zinc-300 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            </div>
            {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-md text-xs font-medium bg-zinc-900 text-white dark:bg-[#F0EFEA] dark:text-[#111215] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Verifying...' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={submitting}
                className="px-4 py-2.5 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-60 cursor-pointer"
              >
                Sign in with Google
              </button>
            </div>
          </form>
        )}

        {authStatus?.needsFirstRunClaim && (
          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={submitting}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Or sign in with authorized Google account
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
