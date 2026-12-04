import React, { useState } from 'react';
import { Code2, MessageSquare, ShieldCheck, Menu, X, ArrowRight } from 'lucide-react';
import { WebsiteSettings } from '../types';

interface NavbarProps {
  settings: WebsiteSettings;
  onOpenAdmin: () => void;
  whatsappNumber: string;
  hasVideos?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ settings, onOpenAdmin, whatsappNumber, hasVideos }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleWhatsAppClick = () => {
    const cleanNum = whatsappNumber.replace(/[^0-9]/g, '');
    window.open(`https://wa.me/${cleanNum}?text=Hello,%20I%20would%20like%20to%20discuss%20a%20website%20project.`, '_blank');
  };

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-slate-950/80 border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Logo */}
        <a href="#" className="flex items-center space-x-3 group">
          {settings.logoUrl ? (
            <img
              src={settings.logoUrl}
              alt={settings.logoText || settings.siteName || 'Logo'}
              className="w-10 h-10 rounded-xl object-cover border border-slate-700 shadow-lg group-hover:scale-105 transition-transform"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-400 p-0.5 shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Code2 className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
          )}
          <div>
            <span className="text-xl font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              {settings.logoText || 'Alex.Dev'}
            </span>
            <span className="block text-[10px] font-medium tracking-widest text-cyan-400 uppercase">
              Web Architect
            </span>
          </div>
        </a>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center space-x-8">
          {settings.sectionPortfolio !== 'false' && (
            <a href="#portfolio" className="text-sm font-medium text-slate-300 hover:text-cyan-400 transition-colors">
              Portfolio
            </a>
          )}
          {hasVideos && settings.sectionVideos !== 'false' && (
            <a href="#videos" className="text-sm font-medium text-slate-300 hover:text-cyan-400 transition-colors">
              Videos
            </a>
          )}
          {settings.sectionServices !== 'false' && (
            <a href="#services" className="text-sm font-medium text-slate-300 hover:text-cyan-400 transition-colors">
              Services
            </a>
          )}
          {settings.sectionAbout !== 'false' && (
            <a href="#about" className="text-sm font-medium text-slate-300 hover:text-cyan-400 transition-colors">
              About
            </a>
          )}
          {settings.sectionSkills !== 'false' && (
            <a href="#skills" className="text-sm font-medium text-slate-300 hover:text-cyan-400 transition-colors">
              Skills
            </a>
          )}
          {settings.sectionTestimonials !== 'false' && (
            <a href="#testimonials" className="text-sm font-medium text-slate-300 hover:text-cyan-400 transition-colors">
              Testimonials
            </a>
          )}
          {settings.sectionContact !== 'false' && (
            <a href="#contact" className="text-sm font-medium text-slate-300 hover:text-cyan-400 transition-colors">
              Contact
            </a>
          )}
        </nav>

        {/* Actions */}
        <div className="hidden lg:flex items-center space-x-4">
          <button
            onClick={handleWhatsAppClick}
            className="flex items-center space-x-2 bg-emerald-600/10 hover:bg-emerald-600/25 border border-emerald-500/30 text-emerald-400 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300"
          >
            <MessageSquare className="w-4 h-4 text-emerald-400" />
            <span>WhatsApp</span>
          </button>

          <button
            onClick={onOpenAdmin}
            className="flex items-center space-x-2 bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-200 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 shadow-sm"
          >
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            <span>Admin Dashboard</span>
          </button>
        </div>

        {/* Mobile menu button */}
        <div className="flex md:hidden items-center space-x-3">
          <button
            onClick={onOpenAdmin}
            className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200"
            title="Admin Dashboard"
          >
            <ShieldCheck className="w-5 h-5 text-cyan-400" />
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-slate-950 border-b border-slate-800 px-4 py-6 space-y-4">
          <a
            href="#portfolio"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-base font-medium text-slate-300 hover:text-cyan-400"
          >
            Portfolio
          </a>
          {hasVideos && settings.sectionVideos !== 'false' && (
            <a
              href="#videos"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-base font-medium text-slate-300 hover:text-cyan-400"
            >
              Videos
            </a>
          )}
          <a
            href="#services"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-base font-medium text-slate-300 hover:text-cyan-400"
          >
            Services
          </a>
          <a
            href="#about"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-base font-medium text-slate-300 hover:text-cyan-400"
          >
            About
          </a>
          <a
            href="#skills"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-base font-medium text-slate-300 hover:text-cyan-400"
          >
            Skills
          </a>
          <a
            href="#testimonials"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-base font-medium text-slate-300 hover:text-cyan-400"
          >
            Testimonials
          </a>
          <a
            href="#contact"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-base font-medium text-slate-300 hover:text-cyan-400"
          >
            Contact
          </a>
          <div className="pt-4 border-t border-slate-800 flex flex-col space-y-3">
            <button
              onClick={handleWhatsAppClick}
              className="flex items-center justify-center space-x-2 bg-emerald-600 text-white w-full py-3 rounded-xl font-medium"
            >
              <MessageSquare className="w-5 h-5" />
              <span>WhatsApp Me</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
