import React, { useState, useEffect } from 'react';
import { Save, CheckCircle2, Globe, FileText, Share2, Sparkles, Upload, Trash2 } from 'lucide-react';
import { WebsiteSettings } from '../../types';
import { adminFetch } from '../../utils/adminAuth';

export const ContentTab: React.FC = () => {
  const [settings, setSettings] = useState<WebsiteSettings>({} as WebsiteSettings);
  const [socials, setSocials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<'logoUrl' | 'ownerPhotoUrl' | null>(null);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetchContent();
  }, []);

  const fetchContent = async () => {
    try {
      const [resSettings, resSocials] = await Promise.all([
        adminFetch('/api/admin/settings').then(r => r.json()),
        adminFetch('/api/admin/social_links').then(r => r.json())
      ]);

      if (resSettings.success) setSettings(resSettings.settings);
      if (resSocials.success) setSocials(resSocials.socialLinks);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, fieldName: 'logoUrl' | 'ownerPhotoUrl') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingField(fieldName);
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
          setSettings(prev => ({ ...prev, [fieldName]: data.url }));
        } else {
          setErrorMsg(data.error || 'Failed to upload photo.');
        }
      } catch (err) {
        setErrorMsg('Error uploading photo.');
      } finally {
        setUploadingField(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    setErrorMsg('');

    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });
      const data = await res.json();
      if (data.success) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        setErrorMsg(data.error || 'Failed to save settings.');
      }
    } catch (err) {
      setErrorMsg('Error saving settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSocialUpdate = async (id: number, field: string, value: any) => {
    const updated = socials.map(s => s.id === id ? { ...s, [field]: value } : s);
    setSocials(updated);

    const target = updated.find(s => s.id === id);
    if (target) {
      try {
        await adminFetch(`/api/admin/social_links/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(target)
        });
      } catch (err) {
        console.error(err);
      }
    }
  };

  if (loading) return <div className="text-center py-20 text-slate-400">Loading website content...</div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-white">Website Content & Settings Management</h3>
          <p className="text-xs text-slate-400">Edit website logo, portfolio holder photo, homepage text, contact details, and social links.</p>
        </div>
        {success && (
          <div className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            <span>Changes Saved Successfully!</span>
          </div>
        )}
        {errorMsg && (
          <div className="px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold">
            {errorMsg}
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        {/* Branding & Hero Section */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-6 shadow-xl">
          <div className="flex items-center space-x-3 border-b border-slate-800 pb-4">
            <Globe className="w-6 h-6 text-blue-400" />
            <h4 className="text-lg font-bold text-white">Branding, Logo & Hero Homepage Content</h4>
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Website Name</label>
              <input
                type="text"
                value={settings.siteName || ''}
                onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Logo Text</label>
              <input
                type="text"
                value={settings.logoText || ''}
                onChange={(e) => setSettings({ ...settings, logoText: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Website Logo Photo Upload */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">Website Logo Photo</label>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              {settings.logoUrl && (
                <img
                  src={settings.logoUrl}
                  alt="Website Logo"
                  className="w-14 h-14 rounded-xl object-cover border border-slate-700 shrink-0"
                />
              )}
              <div className="flex-1 w-full flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={settings.logoUrl || ''}
                  onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })}
                  placeholder="Paste logo image URL or upload photo..."
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                />
                <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 shrink-0">
                  <Upload className="w-4 h-4 text-cyan-400" />
                  <span>{uploadingField === 'logoUrl' ? 'Uploading...' : 'Upload Logo'}</span>
                  <input type="file" accept="image/*" onChange={(e) => handlePhotoUpload(e, 'logoUrl')} className="hidden" />
                </label>
                {settings.logoUrl && (
                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, logoUrl: '' })}
                    className="bg-red-500/10 hover:bg-red-500/20 text-red-400 px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1 shrink-0"
                    title="Reset to default icon"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Homepage Main Heading</label>
            <input
              type="text"
              value={settings.heroHeading || ''}
              onChange={(e) => setSettings({ ...settings, heroHeading: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Homepage Subtitle / Introduction</label>
            <textarea
              rows={3}
              value={settings.heroSub || ''}
              onChange={(e) => setSettings({ ...settings, heroSub: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500 resize-none"
            ></textarea>
          </div>
        </div>

        {/* About Section & Portfolio Holder Photo */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-6 shadow-xl">
          <div className="flex items-center space-x-3 border-b border-slate-800 pb-4">
            <FileText className="w-6 h-6 text-cyan-400" />
            <h4 className="text-lg font-bold text-white">About Section & Portfolio Holder Photo</h4>
          </div>

          {/* Portfolio Holder Photo Upload */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
              Portfolio Holder / Developer Photo (Displayed in About Section)
            </label>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              {settings.ownerPhotoUrl && (
                <img
                  src={settings.ownerPhotoUrl}
                  alt="Portfolio Holder"
                  className="w-16 h-20 rounded-xl object-cover border border-slate-700 shrink-0"
                />
              )}
              <div className="flex-1 w-full flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={settings.ownerPhotoUrl || ''}
                  onChange={(e) => setSettings({ ...settings, ownerPhotoUrl: e.target.value })}
                  placeholder="Paste photo URL or upload photo..."
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                />
                <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 shrink-0">
                  <Upload className="w-4 h-4 text-cyan-400" />
                  <span>{uploadingField === 'ownerPhotoUrl' ? 'Uploading...' : 'Upload Photo'}</span>
                  <input type="file" accept="image/*" onChange={(e) => handlePhotoUpload(e, 'ownerPhotoUrl')} className="hidden" />
                </label>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">About Title</label>
            <input
              type="text"
              value={settings.aboutTitle || ''}
              onChange={(e) => setSettings({ ...settings, aboutTitle: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">About Description / Bio</label>
            <textarea
              rows={4}
              value={settings.aboutText || ''}
              onChange={(e) => setSettings({ ...settings, aboutText: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500 resize-none"
            ></textarea>
          </div>
        </div>

        {/* Contact & WhatsApp Configuration */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-6 shadow-xl">
          <div className="flex items-center space-x-3 border-b border-slate-800 pb-4">
            <Sparkles className="w-6 h-6 text-emerald-400" />
            <h4 className="text-lg font-bold text-white">Contact & WhatsApp Integration Settings</h4>
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Official Email Address</label>
              <input
                type="email"
                value={settings.emailAddress || ''}
                onChange={(e) => setSettings({ ...settings, emailAddress: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Mobile / WhatsApp Number</label>
              <input
                type="text"
                value={settings.whatsappNumber || ''}
                onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                placeholder="+15550192834"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">WhatsApp Support Welcome Message</label>
            <input
              type="text"
              value={settings.whatsappWelcome || ''}
              onChange={(e) => setSettings({ ...settings, whatsappWelcome: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        {/* Social Media Links */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-6 shadow-xl">
          <div className="flex items-center space-x-3 border-b border-slate-800 pb-4">
            <Share2 className="w-6 h-6 text-purple-400" />
            <h4 className="text-lg font-bold text-white">Social Media Links Management</h4>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {socials.map((s) => (
              <div key={s.id} className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-sm">{s.platform}</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={s.enabled === 1}
                      onChange={(e) => handleSocialUpdate(s.id, 'enabled', e.target.checked ? 1 : 0)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
                <input
                  type="text"
                  value={s.url}
                  onChange={(e) => handleSocialUpdate(s.id, 'url', e.target.value)}
                  placeholder="https://..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || uploadingField !== null}
            className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-semibold px-8 py-4 rounded-2xl shadow-xl shadow-blue-600/25 transition-all text-sm disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Changes...' : 'Save All Content Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
