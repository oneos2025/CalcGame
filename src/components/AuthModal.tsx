import { FormEvent, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { Eye, EyeOff, Lock, Mail, User as UserIcon, X } from 'lucide-react';
import {
  formatAuthError,
  sendPasswordReset,
  signInWithEmailPassword,
  signInWithGoogleAccount,
  signUpWithEmailPassword,
} from '../utils/cloudSync';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (user: User) => Promise<void> | void;
}

type AuthMode = 'signin' | 'signup';

export function AuthModal({ open, onClose, onAuthenticated }: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [operatorName, setOperatorName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setInfoMsg(null);
  }, [open, mode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onClose]);

  if (!open) return null;

  const handleGoogleClick = async () => {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const user = await signInWithGoogleAccount();
      if (user) {
        await onAuthenticated(user);
      }
      onClose();
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    if (mode === 'signup' && password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const user =
        mode === 'signup'
          ? await signUpWithEmailPassword(email, password, operatorName)
          : await signInWithEmailPassword(email, password);
      await onAuthenticated(user);
      setPassword('');
      onClose();
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setErrorMsg('Enter your email address above first so we can send a reset link.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await sendPasswordReset(email);
      setInfoMsg(`Password reset email sent to ${email.trim()}.`);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-[60] bg-[#07090E]/75 dark:bg-[#07090E]/85 flex items-center justify-center p-4 sm:p-6"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 dark:bg-[#151A23] dark:border-white/15 rounded-2xl p-5 sm:p-6 shadow-2xl text-slate-900 dark:text-slate-100">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 id="auth-modal-title" className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {mode === 'signin' ? 'Sign in to Sync Progress' : 'Create Studio Account'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Sync progress across all 24 modules, view benchmarks, and open shared Rooms &amp; Pair sessions.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            aria-label="Close sign in dialog"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-[#1E2532] dark:hover:bg-[#2A3346] text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Google One-Tap Button */}
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleGoogleClick()}
          className="w-full py-2.5 px-4 bg-[#F8FAFC] hover:bg-[#EEF2F6] border border-slate-200 dark:border-transparent dark:bg-white dark:hover:bg-slate-100 disabled:opacity-50 text-[#11151D] text-xs font-bold rounded-lg inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.5c-.2 1.2-1.5 3.6-5.5 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.1 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12Z"
            />
            <path
              fill="#34A853"
              d="M3.3 7.5 6.5 9.8c.9-2.2 3-3.7 5.5-3.7 1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.1 14.6 2.2 12 2.2 8.2 2.2 4.9 4.4 3.3 7.5Z"
            />
            <path
              fill="#FBBC05"
              d="M12 21.8c2.6 0 4.8-.9 6.4-2.4l-3-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.4c1.6 3.3 4.9 5.5 8.8 5.5Z"
            />
            <path
              fill="#4285F4"
              d="M21.4 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.3-1 2.4-2.1 3.1l3 2.4c1.8-1.6 3-4.1 3-7.8Z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="flex items-center gap-3 my-4">
          <div className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
          <span className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">or use email</span>
          <div className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 border border-slate-200 dark:bg-[#0E1219] dark:border-white/10 rounded-lg mb-4">
          <button
            type="button"
            onClick={() => setMode('signin')}
            className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'signin'
                ? 'bg-amber-500 text-[#0A0D13]'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              mode === 'signup'
                ? 'bg-amber-500 text-[#0A0D13]'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-3 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-400/30 text-xs dark:text-red-300"
          >
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div
            role="status"
            className="mb-3 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-400/30 text-xs dark:text-emerald-300"
          >
            {infoMsg}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-operator-name" className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                Display Name
              </label>
              <div className="relative">
                <UserIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="auth-operator-name"
                  type="text"
                  value={operatorName}
                  onChange={(e) => setOperatorName(e.target.value)}
                  maxLength={40}
                  autoComplete="nickname"
                  placeholder="Studio display name"
                  className="w-full pl-9 pr-3 py-2 bg-[#F8FAFC] border border-slate-300 text-slate-900 placeholder:text-slate-400 dark:bg-[#0E1219] dark:border-white/15 rounded-lg text-xs dark:text-white dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-500 dark:focus:border-amber-400"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
              Email
            </label>
            <div className="relative">
              <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="you@example.com"
                className="w-full pl-9 pr-3 py-2 bg-[#F8FAFC] border border-slate-300 text-slate-900 placeholder:text-slate-400 dark:bg-[#0E1219] dark:border-white/15 rounded-lg text-xs dark:text-white dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-500 dark:focus:border-amber-400"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="auth-password" className="block text-[11px] font-medium text-slate-700 dark:text-slate-300">
                Password
              </label>
              {mode === 'signin' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleForgotPassword()}
                  className="text-[11px] text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300 cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter password'}
                className="w-full pl-9 pr-9 py-2 bg-[#F8FAFC] border border-slate-300 text-slate-900 placeholder:text-slate-400 dark:bg-[#0E1219] dark:border-white/15 rounded-lg text-xs dark:text-white dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-500 dark:focus:border-amber-400"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="mt-1 w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#0A0D13] text-xs font-bold rounded-lg transition-colors cursor-pointer"
          >
            {busy
              ? 'Please wait...'
              : mode === 'signin'
              ? 'Sign In with Email'
              : 'Create Account & Sync'}
          </button>
        </form>
      </div>
    </div>
  );
}
