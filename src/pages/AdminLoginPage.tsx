import React, { useState } from 'react';
import { PageId } from '../types';
import { KaiPrakritiEmblem } from '../components/KaiPrakritiEmblem';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { adminLoginV15 } from '../services/v15Api';
import { Lock, User, ArrowRight, Eye, EyeOff } from 'lucide-react';

interface AdminLoginPageProps {
  theme?: string;
  mode?: string;
  onLoginSuccess: () => void;
  onNavigate: (page: PageId) => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({
  onLoginSuccess,
  onNavigate,
}) => {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLogin = login.trim().toLowerCase();
    if (!/^[a-z0-9_-]{3,48}$/.test(cleanLogin)) {
      setError('Enter a valid operator handle (3–48 lowercase letters, digits, _ or -).');
      return;
    }
    if (password.length < 15 || password.length > 128) {
      setError('Password must be 15–128 characters.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await adminLoginV15(cleanLogin, password);
      setPassword('');
      onLoginSuccess();
    } catch (err) {
      setPassword('');
      setError(err instanceof Error ? err.message : 'Sign-in failed. Check your credentials.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-10 sm:py-16 px-3.5 sm:px-6 bg-[#FAF8F5]">
      <div className="w-full max-w-md p-5 sm:p-10 rounded-2xl sm:rounded-3xl border border-[#E7E3DC] bg-white shadow-sm space-y-5 sm:space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <KaiPrakritiEmblem size={56} theme="relax" circularBorder={true} />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-bold tracking-tight text-[#264143]">
              Executive Admin Portal
            </h1>
            <p className="text-xs text-[#264143]/70 mt-1">
              Encrypted PostgreSQL Leads, Firebase CRM &amp; Outbox Monitor
            </p>
          </div>
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs text-center font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4 text-xs">
          <div className="space-y-1.5">
            <label htmlFor="v15-admin-login" className="font-semibold text-[#264143]">
              Operator Handle
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="v15-admin-login"
                type="text"
                required
                autoComplete="username"
                placeholder="operator-handle"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF8F5] border border-[#E7E3DC] rounded-xl text-[#264143] placeholder-slate-400 focus:outline-none focus:border-[#D96846] focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="v15-admin-password" className="font-semibold text-[#264143]">
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-[11px] text-[#264143]/60 hover:text-[#264143] flex items-center gap-1"
              >
                {showPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                <span>{showPassword ? 'Hide' : 'Show'}</span>
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="v15-admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                minLength={15}
                maxLength={128}
                placeholder="•••••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF8F5] border border-[#E7E3DC] rounded-xl text-[#264143] placeholder-slate-400 focus:outline-none focus:border-[#D96846] focus:bg-white transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl text-xs font-semibold transition-all bg-[#D96846] hover:bg-[#C45737] text-white shadow-xs flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <span>{loading ? 'Signing in…' : 'Enter Management Portal'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="relative flex items-center justify-center py-2">
          <div className="border-t border-[#E7E3DC] w-full" />
          <span className="bg-white px-3 text-[11px] uppercase tracking-wider text-[#264143]/50 font-semibold absolute">
            Or
          </span>
        </div>

        <div className="space-y-2">
          <GoogleSignInButton
            onClick={async () => {
              setError('');
              setLoading(true);
              try {
                const { linkGoogleAccount } = await import('../services/googleAuth');
                await linkGoogleAccount();
                localStorage.setItem('kai_prakriti_admin_auth', 'true');
                onLoginSuccess();
              } catch (err: any) {
                let msg = err.message || 'Google Sign-in failed. Please try again.';
                if (msg.includes('internal-error')) {
                  msg = 'Google authorization popup was blocked by browser security. Please allow popups or sign in with your operator handle.';
                }
                setError(msg);
                setLoading(false);
              }
            }}
            isLoading={loading}
            label="Sign in with Google Workspace"
            className="w-full"
          />
        </div>

        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-xs text-[#264143]/60 hover:text-[#264143] font-medium"
          >
            ← Back to public website
          </button>
        </div>
      </div>
    </div>
  );
};
