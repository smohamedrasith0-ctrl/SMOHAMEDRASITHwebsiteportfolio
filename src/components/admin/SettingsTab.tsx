import React, { useState, useEffect } from 'react';
import { ShieldCheck, Save, CheckCircle2, Globe, Upload, Eye, EyeOff, Lock, Trash2 } from 'lucide-react';
import { WebsiteSettings } from '../../types';
import { adminFetch } from '../../utils/adminAuth';

interface SettingsTabProps {
  onProfileUpdated?: (admin: any) => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({ onProfileUpdated }) => {
  const [settings, setSettings] = useState<WebsiteSettings>({} as WebsiteSettings);
  const [profile, setProfile] = useState({
    username: 'admin',
    password: '',
    confirmPassword: '',
    fullName: 'Alex Morgan',
    email: 'contact@alexdev.pro',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400'
  });
  const [portfolioPassword, setPortfolioPassword] = useState('');
  const [confirmPortfolioPassword, setConfirmPortfolioPassword] = useState('');
  const [showPortfolioPassword, setShowPortfolioPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [resSettings, resProfile] = await Promise.all([
        adminFetch('/api/admin/settings').then(r => r.json()),
        adminFetch('/api/admin/profile').then(r => r.json())
      ]);
      if (resSettings.success) {
        setSettings(resSettings.settings);
      }
      if (resProfile.success && resProfile.admin) {
        setProfile(prev => ({
          ...prev,
          username: resProfile.admin.username || 'admin',
          fullName: resProfile.admin.fullName || '',
          email: resProfile.admin.email || '',
          avatarUrl: resProfile.admin.avatarUrl || prev.avatarUrl
        }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAvatar(true);
    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await adminFetch('/api/admin/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileData: reader.result, filename: file.name })
        });
        const data = await res.json();
        if (data.success) {
          setProfile(prev => ({ ...prev, avatarUrl: data.url }));
        } else {
          setErrorMsg(data.error || 'Failed to upload profile photo.');
        }
      } catch (err) {
        setErrorMsg('Error uploading profile photo.');
      } finally {
        setUploadingAvatar(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccess(false);

    if (profile.password && profile.password !== profile.confirmPassword) {
      setErrorMsg('Admin passwords do not match. Please re-enter carefully.');
      return;
    }

    if (portfolioPassword && portfolioPassword !== confirmPortfolioPassword) {
      setErrorMsg('Portfolio viewing passwords do not match. Please re-enter carefully.');
      return;
    }

    if (portfolioPassword && portfolioPassword.length < 4) {
      setErrorMsg('Portfolio viewing password must be at least 4 characters.');
      return;
    }

    setSaving(true);

    try {
      const settingsPayload: Record<string, unknown> = { ...settings };
      if (portfolioPassword) {
        settingsPayload.newPortfolioPassword = portfolioPassword;
      }

      const [resSettings, resProfile] = await Promise.all([
        adminFetch('/api/admin/settings', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(settingsPayload)
        }).then(r => r.json()),
        adminFetch('/api/admin/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: profile.username,
            password: profile.password,
            fullName: profile.fullName,
            email: profile.email,
            avatarUrl: profile.avatarUrl
          })
        }).then(r => r.json())
      ]);

      if (!resSettings.success || !resProfile.success) {
        setErrorMsg(resProfile.error || resSettings.error || 'Failed to update settings.');
        return;
      }

      if (resSettings.settings) {
        setSettings(resSettings.settings);
      }
      if (resProfile.admin) {
        onProfileUpdated?.(resProfile.admin);
      }

      setProfile(prev => ({ ...prev, password: '', confirmPassword: '' }));
      setPortfolioPassword('');
      setConfirmPortfolioPassword('');
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setErrorMsg('Error saving settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleClearPortfolioPassword = async () => {
    setErrorMsg('');
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clearPortfolioPassword: true, portfolioPasswordEnabled: 'false' })
      }).then(r => r.json());
      if (res.success && res.settings) {
        setSettings(res.settings);
        setPortfolioPassword('');
        setConfirmPortfolioPassword('');
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      }
    } catch {
      setErrorMsg('Failed to remove portfolio password.');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-white">Admin Security & SEO Settings</h3>
          <p className="text-xs text-slate-400">Create or update your admin login password, upload your profile photo, and configure SEO settings.</p>
        </div>
        {success && (
          <div className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            <span>Security & Settings Saved!</span>
          </div>
        )}
        {errorMsg && (
          <div className="px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold">
            {errorMsg}
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        {/* Admin Account Credentials */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-6 shadow-xl">
          <div className="flex items-center space-x-3 border-b border-slate-800 pb-4">
            <ShieldCheck className="w-6 h-6 text-blue-400" />
            <h4 className="text-lg font-bold text-white">Administrator Password & Profile</h4>
          </div>

          {/* Admin Profile Photo Upload */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">Admin Profile Photo</label>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              {profile.avatarUrl && (
                <img
                  src={profile.avatarUrl}
                  alt="Admin Profile"
                  className="w-16 h-16 rounded-full object-cover border border-slate-700 shrink-0"
                />
              )}
              <div className="flex-1 w-full flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={profile.avatarUrl}
                  onChange={(e) => setProfile({ ...profile, avatarUrl: e.target.value })}
                  placeholder="Paste profile photo URL or upload..."
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                />
                <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 shrink-0">
                  <Upload className="w-4 h-4 text-cyan-400" />
                  <span>{uploadingAvatar ? 'Uploading...' : 'Upload Photo'}</span>
                  <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                </label>
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Admin Username</label>
              <input
                type="text"
                required
                value={profile.username}
                onChange={(e) => setProfile({ ...profile, username: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">New Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={profile.password}
                  onChange={(e) => setProfile({ ...profile, password: e.target.value })}
                  placeholder="Create or change password"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-4 pr-10 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Confirm New Password</label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={profile.confirmPassword}
                onChange={(e) => setProfile({ ...profile, confirmPassword: e.target.value })}
                placeholder="Re-enter password"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Full Name</label>
              <input
                type="text"
                value={profile.fullName}
                onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Admin Email</label>
              <input
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>
        </div>

        {/* Portfolio Visitor Password Lock */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-6 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="flex items-center space-x-3">
              <Lock className="w-6 h-6 text-emerald-400" />
              <div>
                <h4 className="text-lg font-bold text-white">Portfolio Viewing Password</h4>
                <p className="text-xs text-slate-400">Require visitors to enter a password before seeing your portfolio.</p>
              </div>
            </div>

            <label className="inline-flex items-center cursor-pointer space-x-3">
              <span className="text-xs font-semibold text-slate-300">
                {settings.portfolioPasswordEnabled === 'true' ? 'Password Lock Enabled' : 'Public (Unlocked)'}
              </span>
              <span className="relative inline-flex items-center">
                <input
                  type="checkbox"
                  checked={settings.portfolioPasswordEnabled === 'true'}
                  onChange={(e) => setSettings({ ...settings, portfolioPasswordEnabled: e.target.checked ? 'true' : 'false' })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 border border-slate-800 rounded-2xl px-4 py-3 text-xs">
            <span className="text-slate-300">
              Password Status:{' '}
              {settings.portfolioPasswordConfigured === 'true' ? (
                <span className="text-emerald-400 font-semibold">Password Configured</span>
              ) : (
                <span className="text-amber-400 font-semibold">Not Set Yet — Enter a password below and save</span>
              )}
            </span>
            {settings.portfolioPasswordConfigured === 'true' && (
              <button
                type="button"
                onClick={handleClearPortfolioPassword}
                className="inline-flex items-center space-x-1.5 text-red-400 hover:text-red-300 font-semibold"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Password</span>
              </button>
            )}
          </div>

          <div className="grid sm:grid-cols-3 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Lock Scope</label>
              <select
                value={settings.portfolioLockScope || 'portfolio'}
                onChange={(e) => setSettings({ ...settings, portfolioLockScope: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                <option value="portfolio">Portfolio Projects Only</option>
                <option value="site">Entire Public Website</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                {settings.portfolioPasswordConfigured === 'true' ? 'New Portfolio Password' : 'Set Portfolio Password'}
              </label>
              <div className="relative">
                <input
                  type={showPortfolioPassword ? 'text' : 'password'}
                  value={portfolioPassword}
                  onChange={(e) => setPortfolioPassword(e.target.value)}
                  placeholder={settings.portfolioPasswordConfigured === 'true' ? 'Leave blank to keep current' : 'Enter visitor password'}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-4 pr-10 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPortfolioPassword(!showPortfolioPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showPortfolioPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Confirm Portfolio Password</label>
              <input
                type={showPortfolioPassword ? 'text' : 'password'}
                value={confirmPortfolioPassword}
                onChange={(e) => setConfirmPortfolioPassword(e.target.value)}
                placeholder="Re-enter portfolio password"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>
        </div>

        {/* SEO Settings */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-6 shadow-xl">
          <div className="flex items-center space-x-3 border-b border-slate-800 pb-4">
            <Globe className="w-6 h-6 text-cyan-400" />
            <div>
              <h4 className="text-lg font-bold text-white">Website SEO Settings</h4>
              <p className="text-xs text-slate-400">Control how your portfolio appears in Google search results and social previews.</p>
            </div>
          </div>

          {/* Live Google Search Snippet Preview */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-1.5">
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Google Search Preview</span>
            <div className="text-xs text-emerald-400 truncate">
              {settings.seoCanonicalUrl || 'https://smohamedrasithwebsiteportfolio.smohamedrasith0.workers.dev/'}
            </div>
            <div className="text-base sm:text-lg font-semibold text-blue-400 truncate">
              {settings.seoTitle || 'Mohamed Rasith – Full-Stack & Custom Website Developer'}
            </div>
            <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
              {settings.seoDescription || 'Hire Mohamed Rasith, a freelance full-stack & custom website developer in Chennai serving all of India.'}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">SEO Meta Title</label>
              <span className="text-[11px] text-slate-400">{(settings.seoTitle || '').length} / 60 chars</span>
            </div>
            <input
              type="text"
              value={settings.seoTitle || ''}
              onChange={(e) => setSettings({ ...settings, seoTitle: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">SEO Meta Description</label>
              <span className="text-[11px] text-slate-400">{(settings.seoDescription || '').length} / 160 chars</span>
            </div>
            <textarea
              rows={3}
              value={settings.seoDescription || ''}
              onChange={(e) => setSettings({ ...settings, seoDescription: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500 resize-none"
            ></textarea>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Target SEO Keywords (comma-separated)</label>
            <input
              type="text"
              value={settings.seoKeywords || ''}
              onChange={(e) => setSettings({ ...settings, seoKeywords: e.target.value })}
              placeholder="full stack developer, website developer, custom website developer"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Canonical Website URL</label>
              <input
                type="url"
                value={settings.seoCanonicalUrl || ''}
                onChange={(e) => setSettings({ ...settings, seoCanonicalUrl: e.target.value })}
                placeholder="https://yourdomain.com/"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Service Location / City</label>
              <input
                type="text"
                value={settings.seoLocation || ''}
                onChange={(e) => setSettings({ ...settings, seoLocation: e.target.value })}
                placeholder="Chennai, India"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || uploadingAvatar}
            className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-semibold px-8 py-4 rounded-2xl shadow-xl shadow-blue-600/25 transition-all text-sm disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Updating Settings...' : 'Save Security & SEO Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
