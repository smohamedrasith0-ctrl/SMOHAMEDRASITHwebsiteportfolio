import React from 'react';
import { Code2, Heart, ShieldCheck } from 'lucide-react';
import { WebsiteSettings, SocialLink } from '../types';
import { getSafeHref } from '../utils/safeUrl';

interface FooterProps {
  settings: WebsiteSettings;
  socialLinks: SocialLink[];
  onOpenAdmin: () => void;
}

export const Footer: React.FC<FooterProps> = ({ settings, socialLinks, onOpenAdmin }) => {
  return (
    <footer className="bg-slate-950 border-t border-slate-900 text-slate-400 py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              {settings.logoUrl ? (
                <img
                  src={settings.logoUrl}
                  alt={settings.logoText || settings.siteName || 'Logo'}
                  className="w-10 h-10 rounded-xl object-cover border border-slate-700 shadow-lg"
                />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-400 p-0.5 shadow-lg">
                  <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                    <Code2 className="w-5 h-5 text-cyan-400" />
                  </div>
                </div>
              )}
              <span className="text-xl font-bold text-white">{settings.logoText || 'Alex.Dev'}</span>
            </div>
            <p className="text-sm leading-relaxed">
              {settings.heroSub || 'Building high-performance websites and web applications that grow businesses worldwide.'}
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="font-bold text-white text-sm uppercase tracking-wider">Quick Navigation</h4>
            <ul className="space-y-2 text-sm">
              {settings.sectionPortfolio !== 'false' && (
                <li><a href="#portfolio" className="hover:text-cyan-400 transition-colors">Portfolio Showcase</a></li>
              )}
              {settings.sectionServices !== 'false' && (
                <li><a href="#services" className="hover:text-cyan-400 transition-colors">Services Offered</a></li>
              )}
              {settings.sectionAbout !== 'false' && (
                <li><a href="#about" className="hover:text-cyan-400 transition-colors">About Developer</a></li>
              )}
              {settings.sectionContact !== 'false' && (
                <li><a href="#contact" className="hover:text-cyan-400 transition-colors">Contact & Enquiries</a></li>
              )}
            </ul>
          </div>

          {/* Social Links */}
          <div className="space-y-4">
            <h4 className="font-bold text-white text-sm uppercase tracking-wider">Connect Online</h4>
            <div className="flex flex-wrap gap-3">
              {socialLinks.map((s) => {
                const safeUrl = getSafeHref(s.url);
                if (!safeUrl) return null;
                return (
                  <a
                    key={s.id}
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-cyan-400 hover:border-cyan-500/50 text-xs font-medium transition-all"
                  >
                    {s.platform}
                  </a>
                );
              })}
            </div>
          </div>

          {/* Admin Access */}
          <div className="space-y-4">
            <h4 className="font-bold text-white text-sm uppercase tracking-wider">Secure Portal</h4>
            <p className="text-xs text-slate-500">
              Authorized administrator access to manage projects, enquiries, and site settings.
            </p>
            <button
              onClick={onOpenAdmin}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <span>Admin Login</span>
            </button>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {settings.siteName || 'DevPort Pro'}. All rights reserved.</p>
          <p className="mt-4 sm:mt-0 flex items-center space-x-1">
            <span>Designed & Engineered with</span>
            <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" />
            <span>for Maximum Impact</span>
          </p>
        </div>
      </div>
    </footer>
  );
};
