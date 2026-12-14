import React, { useState } from 'react';
import { Lock, Eye, EyeOff, ArrowRight, ShieldAlert, Code2 } from 'lucide-react';
import { WebsiteSettings } from '../types';

interface PortfolioLockProps {
  mode?: 'section' | 'site';
  settings: WebsiteSettings;
  onUnlocked: (token: string) => void;
}

export const PortfolioLock: React.FC<PortfolioLockProps> = ({
  mode = 'section',
  settings,
  onUnlocked,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const passwordConfigured = settings.portfolioPasswordConfigured === 'true';

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/public/unlock-portfolio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (data.success && data.token) {
        setPassword('');
        onUnlocked(data.token);
      } else {
        setError(data.error || 'Incorrect password. Please try again.');
      }
    } catch {
      setError('Unable to verify password right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const card = (
    <div className="bg-slate-950 border border-slate-800 rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-6 mx-auto">
      <div className="text-center space-y-3">
        {mode === 'site' && (
          <div className="flex items-center justify-center space-x-2.5 pb-2">
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={settings.logoText || settings.siteName || 'Logo'}
                className="w-9 h-9 rounded-xl object-cover border border-slate-700"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-400 p-0.5">
                <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                  <Code2 className="w-4 h-4 text-cyan-400" />
                </div>
              </div>
            )}
            <span className="text-lg font-bold text-white">{settings.logoText || settings.siteName || 'Portfolio'}</span>
          </div>
        )}

        <div className="w-14 h-14 rounded-2xl bg-blue-600/10 border border-blue-500/30 text-cyan-400 flex items-center justify-center mx-auto shadow-inner">
          <Lock className="w-7 h-7" />
        </div>
        <h3 className="text-2xl font-bold text-white">
          {mode === 'site' ? 'Private Portfolio Access' : 'Password Protected Portfolio'}
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          {mode === 'site'
            ? 'Enter the access password provided by the owner to view this website and portfolio.'
            : 'Enter the access password to unlock and browse the portfolio projects.'}
        </p>
      </div>

      {!passwordConfigured && (
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start space-x-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <span>
            Portfolio lock is active, but the viewing password has not been set by the owner yet (configure it in Admin &amp; SEO).
          </span>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs text-center">
          {error}
        </div>
      )}

      <form onSubmit={handleUnlock} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Access Password</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter portfolio password"
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-11 pr-10 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || !passwordConfigured}
          className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-semibold py-3.5 rounded-xl flex items-center justify-center space-x-2 shadow-lg shadow-blue-600/25 transition-all duration-300 disabled:opacity-50"
        >
          <span>{loading ? 'Verifying...' : mode === 'site' ? 'Unlock Website' : 'Unlock Portfolio'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>
    </div>
  );

  if (mode === 'site') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        {card}
      </div>
    );
  }

  return card;
};
