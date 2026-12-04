import React from 'react';
import { CheckCircle2, Award, Users, ShieldCheck } from 'lucide-react';
import { WebsiteSettings } from '../types';

interface AboutProps {
  settings: WebsiteSettings;
}

export const About: React.FC<AboutProps> = ({ settings }) => {
  return (
    <section id="about" className="py-24 bg-slate-900 text-slate-100 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          {/* Left Image / Badge */}
          <div className="lg:col-span-5 relative">
            <div className="absolute -inset-2 bg-gradient-to-tr from-blue-600 to-cyan-400 rounded-3xl blur-xl opacity-20"></div>
            <div className="relative bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden p-4 shadow-2xl">
              <img
                src={settings.ownerPhotoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800'}
                alt="Developer Profile"
                className="w-full aspect-[4/5] object-cover rounded-2xl"
              />
              <div className="absolute bottom-8 left-8 right-8 bg-slate-900/95 backdrop-blur-md border border-slate-800 p-4 rounded-2xl shadow-xl flex items-center space-x-4">
                <div className="p-3 rounded-xl bg-blue-600/10 text-blue-400">
                  <Award className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-bold text-white text-base">Certified Full-Stack Engineer</h4>
                  <p className="text-xs text-slate-400">React, Node.js & Cloud Architecture Expert</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Content */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold uppercase tracking-wider">
              <span>About Developer</span>
            </div>

            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
              {settings.aboutTitle || 'Passionate About Clean Code & Exceptional Design'}
            </h2>

            <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
              {settings.aboutText || 'With over 8 years of professional experience in modern web architecture, React, Node.js, and high-conversion e-commerce platforms, I turn complex business requirements into seamless, lightning-fast digital products.'}
            </p>

            <div className="grid sm:grid-cols-2 gap-4 pt-4">
              <div className="flex items-start space-x-3 bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-white text-sm">Performance Focused</h4>
                  <p className="text-xs text-slate-400 mt-1">Lightning fast load times and optimized Core Web Vitals.</p>
                </div>
              </div>

              <div className="flex items-start space-x-3 bg-slate-950 p-4 rounded-2xl border border-slate-800">
                <ShieldCheck className="w-6 h-6 text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-white text-sm">Secure & Scalable</h4>
                  <p className="text-xs text-slate-400 mt-1">Robust backend APIs, database encryption, and security best practices.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
