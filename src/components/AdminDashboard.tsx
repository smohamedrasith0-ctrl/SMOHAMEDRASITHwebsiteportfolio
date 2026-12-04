import React, { useState } from 'react';
import { LayoutDashboard, Layers, FileText, MessageSquare, Settings as SettingsIcon, LogOut, X, ExternalLink, ShieldCheck, Menu, Video } from 'lucide-react';
import { OverviewTab } from './admin/OverviewTab';
import { PortfolioTab } from './admin/PortfolioTab';
import { VideosTab } from './admin/VideosTab';
import { ContentTab } from './admin/ContentTab';
import { EnquiriesTab } from './admin/EnquiriesTab';
import { SettingsTab } from './admin/SettingsTab';

interface AdminDashboardProps {
  onLogout: () => void;
  onClose: () => void;
  adminUser: any;
  onProfileUpdated?: (admin: any) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onLogout, onClose, adminUser, onProfileUpdated }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'portfolio' | 'videos' | 'content' | 'enquiries' | 'settings'>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'portfolio', label: 'Portfolio Projects', icon: Layers },
    { id: 'videos', label: 'Videos & Ads', icon: Video },
    { id: 'content', label: 'Website Content', icon: FileText },
    { id: 'enquiries', label: 'Contact Enquiries', icon: MessageSquare },
    { id: 'settings', label: 'Admin & SEO', icon: SettingsIcon }
  ];

  return (
    <div className="fixed inset-0 z-50 flex flex-col md:flex-row bg-slate-950 text-slate-100 overflow-hidden animate-in fade-in duration-200">
      {/* Mobile Top Bar */}
      <div className="md:hidden bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-6 h-6 text-cyan-400" />
          <span className="font-bold text-white text-sm">Admin Control Board</span>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl bg-slate-800 text-slate-200"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-cyan-400"
            title="Exit"
          >
            <ExternalLink className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-slate-900 border-b border-slate-800 p-4 space-y-2 z-30">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id as any); setMobileMenuOpen(false); }}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium ${
                  activeTab === tab.id ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-red-500/10 text-red-400 text-xs font-semibold mt-4"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="w-72 bg-slate-900 border-r border-slate-800 flex-col justify-between hidden md:flex shrink-0">
        <div className="p-6 space-y-8">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-400 p-0.5 shadow-lg">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
            <div>
              <span className="text-lg font-bold text-white block">Admin Dashboard</span>
              <span className="text-[10px] text-cyan-400 font-mono">Secure Control Board</span>
            </div>
          </div>

          <nav className="space-y-1.5">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all ${
                    activeTab === tab.id
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-6 border-t border-slate-800 space-y-4">
          <div className="flex items-center space-x-3">
            <img
              src={adminUser?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'}
              alt="Admin"
              className="w-10 h-10 rounded-full object-cover border border-slate-700"
            />
            <div className="truncate">
              <div className="font-bold text-white text-sm truncate">{adminUser?.fullName || 'Alex Morgan'}</div>
              <div className="text-xs text-slate-400 truncate">{adminUser?.email || 'admin@devport.pro'}</div>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Desktop Top Header */}
        <header className="hidden md:flex h-20 bg-slate-900 border-b border-slate-800 px-8 items-center justify-between shrink-0">
          <div className="flex items-center space-x-4">
            <h2 className="text-xl font-bold text-white capitalize">
              {tabs.find(t => t.id === activeTab)?.label || activeTab}
            </h2>
          </div>

          <div className="flex items-center space-x-4">
            <button
              onClick={onClose}
              className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-xl text-xs font-semibold transition-colors"
            >
              <ExternalLink className="w-4 h-4 text-cyan-400" />
              <span>Return to Public Website</span>
            </button>
          </div>
        </header>

        {/* Scrollable Body */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-950">
          <div className="max-w-6xl mx-auto">
            {activeTab === 'overview' && <OverviewTab onNavigateTab={(t: any) => setActiveTab(t)} />}
            {activeTab === 'portfolio' && <PortfolioTab />}
            {activeTab === 'videos' && <VideosTab />}
            {activeTab === 'content' && <ContentTab />}
            {activeTab === 'enquiries' && <EnquiriesTab />}
            {activeTab === 'settings' && <SettingsTab onProfileUpdated={onProfileUpdated} />}
          </div>
        </main>
      </div>
    </div>
  );
};
