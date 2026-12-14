import React from 'react';
import { ArrowRight, MessageSquare, Sparkles, CheckCircle2, Star, Code, Globe, Zap } from 'lucide-react';
import { WebsiteSettings } from '../types';

interface HeroProps {
  settings: WebsiteSettings;
  whatsappNumber: string;
}

export const Hero: React.FC<HeroProps> = ({ settings, whatsappNumber }) => {
  const handleWhatsApp = () => {
    const cleanNum = whatsappNumber.replace(/[^0-9]/g, '');
    window.open(`https://wa.me/${cleanNum}?text=Hello,%20I%20would%20like%20to%20discuss%20a%20website%20project.`, '_blank');
  };

  return (
    <section className="relative overflow-hidden pt-20 pb-32 bg-slate-950 text-slate-100">
      {/* Background glow and grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-600/15 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/3 left-1/4 w-[400px] h-[400px] bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          {/* Left Text */}
          <div className="lg:col-span-7 space-y-8 text-center lg:text-left">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold tracking-wide uppercase">
              <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />
              <span>Available for New Projects & Contracts</span>
            </div>

            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.1]">
              {settings.heroHeading || 'Building Digital Experiences That Grow Businesses.'}
            </h1>

            <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto lg:mx-0 font-normal leading-relaxed">
              {settings.heroSub || 'Senior Full-Stack Website Developer crafting high-performance, conversion-optimized business websites, e-commerce stores, and custom web applications.'}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
              <a
                href="#portfolio"
                className="group flex items-center space-x-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-semibold px-8 py-4 rounded-2xl shadow-xl shadow-blue-600/25 transition-all duration-300 hover:scale-105 active:scale-95"
              >
                <span>View My Portfolio</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </a>

              <a
                href="#contact"
                className="flex items-center space-x-3 bg-slate-900 hover:bg-slate-800 text-slate-100 font-semibold px-8 py-4 rounded-2xl border border-slate-700/80 transition-all duration-300 hover:scale-105 active:scale-95 shadow-sm"
              >
                <span>Contact Me</span>
              </a>

              <button
                onClick={handleWhatsApp}
                className="flex items-center space-x-3 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 font-semibold px-8 py-4 rounded-2xl transition-all duration-300 hover:scale-105 active:scale-95"
              >
                <MessageSquare className="w-5 h-5 text-emerald-400" />
                <span>WhatsApp Me</span>
              </button>
            </div>

            {/* Trust badges */}
            <div className="pt-6 border-t border-slate-800/80 grid grid-cols-3 gap-6 text-left">
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white">120+</div>
                <div className="text-xs text-slate-400 mt-1">Completed Projects</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white">99.8%</div>
                <div className="text-xs text-slate-400 mt-1">Client Satisfaction</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white">8+ Yrs</div>
                <div className="text-xs text-slate-400 mt-1">Industry Experience</div>
              </div>
            </div>
          </div>

          {/* Right Visual Card */}
          <div className="lg:col-span-5">
            <div className="relative">
              <div className="absolute -inset-1.5 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-3xl blur-xl opacity-30 animate-pulse"></div>
              <div className="relative bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full bg-red-500"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                    <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                  </div>
                  <span className="text-xs text-slate-400 font-mono">
                    {(() => {
                      try {
                        return settings.seoCanonicalUrl ? new URL(settings.seoCanonicalUrl).hostname : settings.logoText || 'portfolio';
                      } catch {
                        return settings.logoText || 'portfolio';
                      }
                    })()}
                  </span>
                </div>

                <div className="space-y-4">
                  <div className="relative rounded-2xl overflow-hidden aspect-video border border-slate-800 group shadow-lg">
                    <img
                      src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800"
                      alt="Portfolio Preview"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end p-4">
                      <div>
                        <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">Featured Web App</span>
                        <h3 className="text-white font-bold text-lg">Fintech Nexus Enterprise Hub</h3>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center space-x-3">
                      <div className="p-2.5 rounded-lg bg-blue-600/10 text-blue-400">
                        <Zap className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">PageSpeed</div>
                        <div className="text-sm font-bold text-white">99/100 Score</div>
                      </div>
                    </div>

                    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center space-x-3">
                      <div className="p-2.5 rounded-lg bg-emerald-600/10 text-emerald-400">
                        <Globe className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">Uptime</div>
                        <div className="text-sm font-bold text-white">99.9% Reliable</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  </div>
                  <span className="text-xs text-slate-400 font-medium">Trusted by 100+ Global Founders</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
